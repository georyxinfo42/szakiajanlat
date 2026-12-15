import { describe, expect, it, vi } from "vitest";
import { db } from "../db";
import { hitDbLimit } from "../db-rate-limit";
import { verifyTurnstile, turnstileSiteKey } from "../turnstile";
import { leadIntake, loadPublicCalculator, serverEstimate, answerLabels } from "./public";
import { ensureCalculator } from "./setup";
import { TEMPLATES, estimate } from "./templates";

const mkUser = (email: string) =>
  db.user.create({
    data: { email, passwordHash: "x", name: "Nagy Anna", trade: "festo", trialEndsAt: new Date(Date.now() + 864e6), vatMode: "AAM" },
  });

describe("public calculator", () => {
  it("demo accounts never collect personal data; production waits for the operator's data", () => {
    expect(leadIntake("burkolo@demo.szakiajanlat.hu", { NODE_ENV: "development" })).toBe("DEMO");
    expect(leadIntake("valaki@example.hu", { NODE_ENV: "development" })).toBe("OPEN");
    // lib/seller.ts is still empty
    expect(leadIntake("valaki@example.hu", { NODE_ENV: "production" })).toBe("NO_OPERATOR");
  });

  it("loads by slug only when well-formed, and recomputes the band on the server with its own prices", async () => {
    expect(await loadPublicCalculator("../x")).toBeNull();
    expect(await loadPublicCalculator("nincs-ilyen")).toBeNull();
    const u = await mkUser(`pub${Date.now()}@t.hu`);
    const { calc } = await ensureCalculator(u, "festo");
    const pc = (await loadPublicCalculator(calc.slug))!;
    expect(pc.status).toBe("UNCONFIRMED");
    expect(pc.vatRate).toBe(0); // AAM tradesperson: the gross band equals the net one

    const t = TEMPLATES.festo;
    const a = { ...t.defaults, m: "40" };
    const e = serverEstimate(pc, a);
    expect(e).toMatchObject(estimate(t, a, (k) => pc.prices[k], 0));
    expect(e.draft[0]).toMatchObject({ name: "Glettelés + festés (2 réteg)", unit: "m²" });
    expect(answerLabels("festo", a)[0]).toEqual({ question: t.questions[0].label, answer: "40 m²" });

    // a price change in the price list shows up immediately
    const item = pc.items.find((r) => r.key === "skim")!.item!;
    await db.catalogItem.update({ where: { id: item.id }, data: { laborPrice: item.laborPrice + 1000 } });
    const pc2 = (await loadPublicCalculator(calc.slug))!;
    expect(serverEstimate(pc2, a).max).toBeGreaterThan(e.max);
  });
});

describe("database rate limit", () => {
  it("allows `limit` hits per window, refused hits are not counted", async () => {
    const key = `t:${Math.random()}`;
    const t0 = new Date("2026-12-15T10:00:00Z");
    for (let i = 0; i < 5; i++) expect((await hitDbLimit(key, 5, 3600_000, t0)).ok).toBe(true);
    expect((await hitDbLimit(key, 5, 3600_000, t0)).ok).toBe(false);
    expect(await db.rateLimitEvent.count({ where: { key } })).toBe(5);
    // an hour later the window is free again
    expect((await hitDbLimit(key, 5, 3600_000, new Date(t0.getTime() + 3600_001))).ok).toBe(true);
  });
});

describe("Turnstile", () => {
  const env = { TURNSTILE_SITE_KEY: "site", TURNSTILE_SECRET_KEY: "secret" };
  it("is off without both keys (honeypot + rate limit protect then)", async () => {
    expect(turnstileSiteKey({})).toBeNull();
    expect(turnstileSiteKey({ TURNSTILE_SITE_KEY: "site" })).toBeNull();
    expect(await verifyTurnstile("", "1.2.3.4", {})).toBe(true);
  });
  it("verifies the token on the server (mocked siteverify)", async () => {
    const ok = vi.fn(async () => Response.json({ success: true }));
    expect(await verifyTurnstile("tok", "1.2.3.4", env, ok as unknown as typeof fetch)).toBe(true);
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(JSON.parse(String(init.body))).toEqual({ secret: "secret", response: "tok", remoteip: "1.2.3.4" });

    const bad = vi.fn(async () => Response.json({ success: false, "error-codes": ["invalid-input-response"] }));
    expect(await verifyTurnstile("tok", "1.2.3.4", env, bad as unknown as typeof fetch)).toBe(false);
    expect(await verifyTurnstile("", "1.2.3.4", env, ok as unknown as typeof fetch)).toBe(false);
    const down = vi.fn(async () => {
      throw new Error("network");
    });
    expect(await verifyTurnstile("tok", "1.2.3.4", env, down as unknown as typeof fetch)).toBe(false);
  });
});
