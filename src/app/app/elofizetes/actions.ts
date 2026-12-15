"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getPaymentProvider } from "@/lib/payments";
import { getBaseUrl } from "@/lib/url";
import { betaActive } from "@/lib/beta";
import { db } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { normalizeTaxNumber } from "@/lib/validation";
import { TERMS_VERSION } from "@/lib/legal";
import { isPlanId, PLAN_IDS } from "@/lib/plans";
import { LIVE_STATUSES } from "@/lib/billing/types";
import { testBilling } from "@/lib/billing/test-provider";

// Every action here starts with the beta check: while the beta is on there is nothing to buy.
// (betaActive() is BETA itself in production; DEV_BETA_OFF=1 only switches it off locally.)

const checkoutSchema = z.object({
  plan: z.enum(PLAN_IDS, "Válassz csomagot."),
  name: z.string().min(2, "Add meg a számlázási nevet.").max(150, "Legfeljebb 150 karakter."),
  postalCode: z.string().regex(/^\d{4}$/, "Négy számjegy."),
  city: z.string().min(2, "Add meg a települést.").max(80, "Legfeljebb 80 karakter."),
  address: z.string().min(3, "Add meg az utcát és a házszámot.").max(150, "Legfeljebb 150 karakter."),
  taxNumber: z.string().refine((v) => normalizeTaxNumber(v) !== null, "Az adószám formája: 12345678-1-42."),
  email: z.email("Érvénytelen e-mail cím.").max(200, "Túl hosszú e-mail cím."),
  accept: z.literal("on", "Fizetés előtt fogadd el az ÁSZF-et."),
});

async function liveSubscription(userId: string) {
  const row = await db.subscription.findUnique({ where: { userId } });
  return row?.stripeSubscriptionId && LIVE_STATUSES.has(row.status) ? row : null;
}

export async function startCheckout(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  if (betaActive()) redirect("/app/elofizetes"); // free during the beta: nothing to buy
  if (isDemoEmail(user.email)) return { message: "A demó fiókkal nem lehet fizetni." };
  const provider = getPaymentProvider();
  if (!provider) return { message: "Az online fizetés még nem érhető el." };
  const base = await getBaseUrl();

  // one live subscription per user: an existing one is managed in the portal
  if (await liveSubscription(user.id)) redirect(await provider.portalUrl({ userId: user.id, returnUrl: `${base}/app/elofizetes` }));

  const parsed = checkoutSchema.safeParse({
    plan: str(fd, "plan"),
    name: str(fd, "name"),
    postalCode: str(fd, "postalCode"),
    city: str(fd, "city"),
    address: str(fd, "address"),
    taxNumber: str(fd, "taxNumber"),
    email: str(fd, "email").toLowerCase(),
    accept: str(fd, "accept"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { plan, name, postalCode, city, address, email } = parsed.data;
  const billing = { name, postalCode, city, address, email, taxNumber: normalizeTaxNumber(parsed.data.taxNumber)! };

  await db.billingProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...billing }, update: billing });
  const terms = { termsVersion: TERMS_VERSION, termsAcceptedAt: new Date() };
  await db.subscription.upsert({ where: { userId: user.id }, create: { userId: user.id, ...terms }, update: terms });

  let url: string;
  try {
    url = await provider.checkoutUrl({
      userId: user.id,
      email: billing.email,
      plan,
      successUrl: `${base}/app/elofizetes?siker=1`,
      cancelUrl: `${base}/app/elofizetes`,
    });
  } catch (e) {
    console.error("[billing] checkout failed", e);
    return { message: "A fizetés most nem indult el. Próbáld újra később." };
  }
  revalidatePath("/app", "layout");
  redirect(url);
}

/** Card change, cancellation and invoices in the provider's portal. */
export async function openPortal() {
  const user = await requireUser();
  if (betaActive()) redirect("/app/elofizetes");
  const provider = getPaymentProvider();
  if (!provider || !(await liveSubscription(user.id))) redirect("/app/elofizetes");
  const base = await getBaseUrl();
  redirect(await provider.portalUrl({ userId: user.id, returnUrl: `${base}/app/elofizetes` }));
}

export async function changePlan(fd: FormData) {
  const user = await requireUser();
  if (betaActive()) redirect("/app/elofizetes");
  const plan = str(fd, "plan");
  const provider = getPaymentProvider();
  if (!isPlanId(plan) || !provider || !(await liveSubscription(user.id))) redirect("/app/elofizetes");
  await provider.changePlan({ userId: user.id, plan });
  revalidatePath("/app", "layout");
  redirect("/app/elofizetes");
}

const TEST_TOOLS = ["renew", "fail", "expire", "cancel", "resume"] as const;

/** Test portal and simulations: development with the test provider only. */
export async function testTool(fd: FormData) {
  const user = await requireUser();
  if (betaActive()) redirect("/app/elofizetes");
  const tool = str(fd, "tool");
  if (process.env.NODE_ENV === "production" || !getPaymentProvider()?.isTest) redirect("/app/elofizetes");
  if (!(TEST_TOOLS as readonly string[]).includes(tool) || !(await liveSubscription(user.id))) redirect("/app/elofizetes");
  if (tool === "renew") await testBilling.renew(user.id);
  if (tool === "fail") await testBilling.fail(user.id);
  if (tool === "expire") await testBilling.expire(user.id);
  if (tool === "cancel") await testBilling.setCancel(user.id, true);
  if (tool === "resume") await testBilling.setCancel(user.id, false);
  revalidatePath("/app", "layout");
  redirect("/app/elofizetes");
}
