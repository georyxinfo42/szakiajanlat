import { betaActive } from "./beta";
import type { PlanId } from "./plans";

export const TRIAL_DAYS = 14;
/** Test payments (no Stripe key, development only) extend access by this many days. */
export const PERIOD_DAYS = 30;

export type SubscriptionStatus = "BETA" | "TRIAL" | "ACTIVE" | "EXPIRED";

export type SubscriptionState = {
  status: SubscriptionStatus;
  /** end of the current paid/trial period, null if never had one */
  endsAt: Date | null;
  /** whole days left (0 on the last day), 0 when expired */
  daysLeft: number;
  canCreateQuotes: boolean;
  /** plan in effect: the trial and the beta count as PRO; null when expired */
  plan: PlanId | null;
  /** public calculator and leads (PRO plan only) */
  canUseCalculator: boolean;
};

const DAY = 24 * 60 * 60 * 1000;

function withPlan(
  s: Omit<SubscriptionState, "plan" | "canUseCalculator">,
  plan: PlanId | null,
): SubscriptionState {
  return { ...s, plan, canUseCalculator: plan === "PRO" };
}

/**
 * Effective state derived from stored dates, so no cron job is needed to expire accounts.
 * A paid period is written by the payment webhook (User.subscriptionEndsAt + User.plan, see
 * lib/billing/sync.ts). During the free public beta (lib/beta.ts) everyone has full access.
 */
export function subscriptionState(
  u: {
    subscriptionStatus: string;
    trialEndsAt: Date;
    subscriptionEndsAt: Date | null;
    plan?: string;
  },
  now: Date = new Date(),
  beta: boolean = betaActive(),
): SubscriptionState {
  if (beta)
    return withPlan({ status: "BETA", endsAt: null, daysLeft: 0, canCreateQuotes: true }, "PRO");
  if (u.subscriptionEndsAt && u.subscriptionEndsAt > now) {
    return withPlan(
      {
        status: "ACTIVE",
        endsAt: u.subscriptionEndsAt,
        daysLeft: Math.floor((u.subscriptionEndsAt.getTime() - now.getTime()) / DAY),
        canCreateQuotes: true,
      },
      u.plan === "PRO" ? "PRO" : "BASIC",
    );
  }
  if (!u.subscriptionEndsAt && u.trialEndsAt > now) {
    return withPlan(
      {
        status: "TRIAL",
        endsAt: u.trialEndsAt,
        daysLeft: Math.floor((u.trialEndsAt.getTime() - now.getTime()) / DAY),
        canCreateQuotes: true,
      },
      "PRO",
    );
  }
  return withPlan(
    {
      status: "EXPIRED",
      endsAt: u.subscriptionEndsAt ?? u.trialEndsAt,
      daysLeft: 0,
      canCreateQuotes: false,
    },
    null,
  );
}

/** New period end when paying: extends from the current end if still active, else from now. */
export function extendSubscription(
  currentEnd: Date | null,
  now: Date = new Date(),
  days = PERIOD_DAYS,
): Date {
  const base = currentEnd && currentEnd > now ? currentEnd : now;
  return new Date(base.getTime() + days * DAY);
}

export const SUBSCRIPTION_LABELS: Record<SubscriptionStatus, string> = {
  BETA: "Ingyenes béta",
  TRIAL: "Próbaidőszak",
  ACTIVE: "Aktív előfizetés",
  EXPIRED: "Lejárt",
};
