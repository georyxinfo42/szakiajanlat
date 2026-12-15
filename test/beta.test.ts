// The public beta's promise ("A béta ingyenes.") must match what the app does.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { BETA, betaActive } from "@/lib/beta";
import { subscriptionState } from "@/lib/subscription";

const landing = fs.readFileSync("src/app/page.tsx", "utf8");

describe("public beta", () => {
  it("is on, and access does not expire by default", () => {
    expect(BETA).toBe(true);
    const longExpired = {
      subscriptionStatus: "TRIAL",
      trialEndsAt: new Date(0),
      subscriptionEndsAt: null,
    };
    expect(subscriptionState(longExpired).canCreateQuotes).toBe(true);
  });

  it("landing page: BÉTA label, beta CTA, no trial-length promise", () => {
    expect(landing).toContain("<BetaBadge />");
    expect(landing).toContain("A béta ingyenes.");
    expect(landing).not.toMatch(/14 nap|TRIAL_DAYS|ingyenes próbát/);
  });

  it("app header and login/registration show the BÉTA label", () => {
    for (const f of ["src/app/app/layout.tsx", "src/app/(auth)/layout.tsx"]) {
      expect(fs.readFileSync(f, "utf8")).toContain("<BetaBadge />");
    }
  });

  it("checkout is switched off during the beta", () => {
    const actions = fs.readFileSync("src/app/app/elofizetes/actions.ts", "utf8");
    // every action that can lead to a payment checks the beta first
    const exported = actions.match(/export async function \w+/g) ?? [];
    const guarded = actions.match(/if \((BETA|betaActive\(\))\) redirect\(/g) ?? [];
    expect(exported.length).toBeGreaterThan(0);
    expect(guarded.length).toBe(exported.length);
    // the developer switch cannot open payments in production
    expect(betaActive({ NODE_ENV: "production", DEV_BETA_OFF: "1" })).toBe(true);
  });
});
