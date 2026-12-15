import "server-only";
import { db } from "../db";
import { isDemoEmail } from "../demo";
import { sellerIsComplete } from "../seller";
import { isTradeId, type TradeId } from "../trades";
import { TEMPLATES, estimate, type Answers } from "./templates";
import { customerVatRate, loadCalculatorItems, priceMap, publicStatus, type PublicReason } from "./setup";

export type PublicCalculator = NonNullable<Awaited<ReturnType<typeof loadPublicCalculator>>>;

/** A calculator by its public slug, with its owner, current prices and public status. */
export async function loadPublicCalculator(slug: string) {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const calc = await db.calculator.findUnique({
    where: { slug },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          companyName: true,
          phone: true,
          logoKey: true,
          vatMode: true,
          vatRate: true,
          subscriptionStatus: true,
          trialEndsAt: true,
          subscriptionEndsAt: true,
          plan: true,
        },
      },
    },
  });
  if (!calc || !isTradeId(calc.trade)) return null;
  const trade: TradeId = calc.trade;
  const items = await loadCalculatorItems(calc.id, trade);
  const status: PublicReason = publicStatus(calc, items, calc.user);
  return { calc, trade, owner: calc.user, items, status, prices: priceMap(items), vatRate: customerVatRate(calc.user) };
}

export type LeadIntake = "OPEN" | "DEMO" | "NO_OPERATOR";

/**
 * May this calculator collect personal data (the callback form)?
 * - demo accounts (public password): never;
 * - production while the operator's name and e-mail (lib/seller.ts) are empty: no, the page then
 *   shows only the band and the tradesperson's phone number.
 */
export function leadIntake(ownerEmail: string, env: Record<string, string | undefined> = process.env): LeadIntake {
  if (isDemoEmail(ownerEmail)) return "DEMO";
  if (env.NODE_ENV === "production" && !sellerIsComplete()) return "NO_OPERATOR";
  return "OPEN";
}

/** The server's own band and draft for the answers: prices never come from the browser. */
export function serverEstimate(pc: Pick<PublicCalculator, "trade" | "items" | "prices" | "vatRate">, answers: Answers) {
  const t = TEMPLATES[pc.trade];
  const e = estimate(t, answers, (k) => pc.prices[k] ?? 0, pc.vatRate);
  const draft = e.draft.map((d) => {
    const item = pc.items.find((r) => r.key === d.key)?.item;
    return { key: d.key, name: item?.name ?? d.key, unit: item?.unit ?? "db", quantity: d.quantity };
  });
  return { min: e.min, max: e.max, draft };
}

/** The answers with their human-readable labels, as stored on the lead. */
export function answerLabels(trade: TradeId, answers: Answers): { question: string; answer: string }[] {
  const t = TEMPLATES[trade];
  return t.questions
    .filter((q) => !q.show || q.show(answers))
    .map((q) => ({
      question: q.label,
      answer: q.kind === "choice" ? (q.options.find(([id]) => id === answers[q.id])?.[1] ?? answers[q.id]) : `${answers[q.id]} ${q.unit}`,
    }));
}
