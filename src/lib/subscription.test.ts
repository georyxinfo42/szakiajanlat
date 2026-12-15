import { describe, it, expect } from "vitest";
import { extendSubscription, subscriptionState } from "./subscription";

const now = new Date(2026, 5, 15, 12);
const d = (days: number) => new Date(now.getTime() + days * 864e5);

describe("subscriptionState", () => {
  it("trial with days left", () => {
    const s = subscriptionState(
      {
        subscriptionStatus: "TRIAL",
        trialEndsAt: d(5.5),
        subscriptionEndsAt: null,
      },
      now,
      false,
    );
    expect(s).toMatchObject({
      status: "TRIAL",
      daysLeft: 5,
      canCreateQuotes: true,
    });
  });
  it("trial over -> expired, cannot create quotes", () => {
    const s = subscriptionState(
      {
        subscriptionStatus: "TRIAL",
        trialEndsAt: d(-1),
        subscriptionEndsAt: null,
      },
      now,
      false,
    );
    expect(s).toMatchObject({ status: "EXPIRED", canCreateQuotes: false });
  });
  it("paid period active even if stored status is stale", () => {
    const s = subscriptionState(
      {
        subscriptionStatus: "EXPIRED",
        trialEndsAt: d(-30),
        subscriptionEndsAt: d(10),
      },
      now,
      false,
    );
    expect(s).toMatchObject({ status: "ACTIVE", daysLeft: 10 });
  });
  it("paid period over -> expired (trial does not come back)", () => {
    const s = subscriptionState(
      {
        subscriptionStatus: "ACTIVE",
        trialEndsAt: d(5),
        subscriptionEndsAt: d(-1),
      },
      now,
      false,
    );
    expect(s.status).toBe("EXPIRED");
  });
});

describe("extendSubscription", () => {
  it("extends from now when nothing active", () => {
    expect(extendSubscription(null, now).getTime()).toBe(d(30).getTime());
    expect(extendSubscription(d(-3), now).getTime()).toBe(d(30).getTime());
  });
  it("adds to the remaining period when paying early", () => {
    expect(extendSubscription(d(10), now).getTime()).toBe(d(40).getTime());
  });

  it("gives everyone full access during the free beta, even with an expired trial", () => {
    const s = subscriptionState(
      {
        subscriptionStatus: "TRIAL",
        trialEndsAt: d(-100),
        subscriptionEndsAt: null,
      },
      now,
      true,
    );
    expect(s).toMatchObject({
      status: "BETA",
      canCreateQuotes: true,
      endsAt: null,
    });
  });
});

describe("plans and calculator access", () => {
  const base = { subscriptionStatus: "TRIAL", trialEndsAt: d(-40), subscriptionEndsAt: null };
  it("trial and beta count as PRO", () => {
    expect(subscriptionState({ ...base, trialEndsAt: d(3) }, now, false)).toMatchObject({ plan: "PRO", canUseCalculator: true });
    expect(subscriptionState(base, now, true)).toMatchObject({ plan: "PRO", canUseCalculator: true });
  });
  it("a paid BASIC period can make quotes but not use the calculator", () => {
    expect(subscriptionState({ ...base, subscriptionEndsAt: d(10), plan: "BASIC" }, now, false)).toMatchObject({
      status: "ACTIVE",
      plan: "BASIC",
      canCreateQuotes: true,
      canUseCalculator: false,
    });
    expect(subscriptionState({ ...base, subscriptionEndsAt: d(10), plan: "PRO" }, now, false).canUseCalculator).toBe(true);
  });
  it("expired: no plan, no quotes, calculator paused", () => {
    expect(subscriptionState({ ...base, subscriptionEndsAt: d(-1), plan: "PRO" }, now, false)).toMatchObject({
      status: "EXPIRED",
      plan: null,
      canCreateQuotes: false,
      canUseCalculator: false,
    });
  });
});

describe("developer beta switch", () => {
  it("DEV_BETA_OFF=1 turns the beta off only outside production", async () => {
    const { betaActive } = await import("./beta");
    expect(betaActive({ NODE_ENV: "development", DEV_BETA_OFF: "1" })).toBe(false);
    expect(betaActive({ NODE_ENV: "production", DEV_BETA_OFF: "1" })).toBe(true);
    expect(betaActive({ NODE_ENV: "development" })).toBe(true);
  });
});
