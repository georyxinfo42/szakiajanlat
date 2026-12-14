// The public beta's promise ("Próbáld ki ingyen a béta alatt") must match what the app does.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { BETA } from "@/lib/beta";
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
    expect(landing).toContain("Próbáld ki ingyen a béta alatt");
    expect(landing).not.toMatch(/14 nap|TRIAL_DAYS|ingyenes próbát/);
  });

  it("app header and login/registration show the BÉTA label", () => {
    for (const f of ["src/app/app/layout.tsx", "src/app/(auth)/layout.tsx"]) {
      expect(fs.readFileSync(f, "utf8")).toContain("<BetaBadge />");
    }
  });

  it("checkout is switched off during the beta", () => {
    expect(
      fs.readFileSync("src/app/app/elofizetes/actions.ts", "utf8"),
    ).toMatch(/if \(BETA\) redirect\(/);
  });
});
