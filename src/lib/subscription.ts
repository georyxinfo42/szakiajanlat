import { BETA } from "./beta";

export const TRIAL_DAYS = 14;
export const MONTHLY_PRICE_HUF = 4990;
export const PERIOD_DAYS = 30;

export type SubscriptionStatus = "BETA" | "TRIAL" | "ACTIVE" | "EXPIRED";

export type SubscriptionState = {
  status: SubscriptionStatus;
  /** end of the current paid/trial period, null if never had one */
  endsAt: Date | null;
  /** whole days left (0 on the last day), 0 when expired */
  daysLeft: number;
  canCreateQuotes: boolean;
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * Effective state derived from stored dates, so no cron job is needed to expire accounts.
 * During the free public beta (lib/beta.ts) everyone has full access and nothing expires.
 */
export function subscriptionState(
  u: {
    subscriptionStatus: string;
    trialEndsAt: Date;
    subscriptionEndsAt: Date | null;
  },
  now: Date = new Date(),
  beta: boolean = BETA,
): SubscriptionState {
  if (beta)
    return { status: "BETA", endsAt: null, daysLeft: 0, canCreateQuotes: true };
  if (u.subscriptionEndsAt && u.subscriptionEndsAt > now) {
    return {
      status: "ACTIVE",
      endsAt: u.subscriptionEndsAt,
      daysLeft: Math.floor(
        (u.subscriptionEndsAt.getTime() - now.getTime()) / DAY,
      ),
      canCreateQuotes: true,
    };
  }
  if (!u.subscriptionEndsAt && u.trialEndsAt > now) {
    return {
      status: "TRIAL",
      endsAt: u.trialEndsAt,
      daysLeft: Math.floor((u.trialEndsAt.getTime() - now.getTime()) / DAY),
      canCreateQuotes: true,
    };
  }
  return {
    status: "EXPIRED",
    endsAt: u.subscriptionEndsAt ?? u.trialEndsAt,
    daysLeft: 0,
    canCreateQuotes: false,
  };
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
