"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getPaymentProvider, PRICE_HUF } from "@/lib/payments";
import { getBaseUrl } from "@/lib/url";
import { BETA } from "@/lib/beta";

export async function startCheckout() {
  const user = await requireUser();
  if (BETA) redirect("/app/elofizetes"); // free during the beta: nothing to buy
  const base = await getBaseUrl();
  const { redirectUrl } = await getPaymentProvider().createCheckout({
    userId: user.id,
    amountHuf: PRICE_HUF,
    returnUrl: `${base}/app/elofizetes?siker=1`,
  });
  revalidatePath("/app", "layout");
  redirect(redirectUrl);
}
