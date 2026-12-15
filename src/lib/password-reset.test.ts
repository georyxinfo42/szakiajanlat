import { afterEach, describe, expect, it } from "vitest";
import { db } from "./db";
import { setTransport, type OutgoingMessage, ResendTransport, emailAvailable, emailConfigured } from "./messaging";
import { requestPasswordReset, resetPassword, resetTokenHash, resetTokenValid, RESET_TTL_MS } from "./password-reset";
import { verifyPassword } from "./password";

const sent: OutgoingMessage[] = [];
setTransport({ send: async (m) => (sent.push(m), { ok: true, id: "t" }) });
afterEach(() => (sent.length = 0));

const mkUser = (email = `pr${Date.now()}${Math.random()}@t.hu`) =>
  db.user.create({ data: { email, passwordHash: "x", name: "Teszt", trialEndsAt: new Date(Date.now() + 864e6) } });
const linkToken = (m: OutgoingMessage) => decodeURIComponent(/uj-jelszo\?t=([^\s]+)/.exec(m.text)![1]);

describe("forgot password", () => {
  it("sends a link only to real accounts, never to demo ones", async () => {
    const u = await mkUser();
    expect(await requestPasswordReset(u.email, "https://x")).toEqual({ sent: true });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ channel: "email", to: u.email });
    expect(await requestPasswordReset("nincs-ilyen@t.hu", "https://x")).toEqual({ sent: false });
    const demo = await mkUser(`x${Date.now()}@demo.szakiajanlat.hu`);
    expect(await requestPasswordReset(demo.email, "https://x")).toEqual({ sent: false });
    expect(sent).toHaveLength(1);
  });

  it("stores only a hash, works once, logs out every session", async () => {
    const u = await mkUser();
    await db.session.create({ data: { id: `s${Date.now()}`, userId: u.id, expiresAt: new Date(Date.now() + 864e5) } });
    await requestPasswordReset(u.email, "https://x");
    const token = linkToken(sent[0]);
    expect(await db.passwordResetToken.findUnique({ where: { id: token } })).toBeNull();
    expect(await db.passwordResetToken.findUnique({ where: { id: resetTokenHash(token) } })).not.toBeNull();
    expect(await resetTokenValid(token)).toBe(true);

    const [a, b] = await Promise.all([resetPassword(token, "uj-jelszo-1"), resetPassword(token, "uj-jelszo-2")]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    const user = await db.user.findUniqueOrThrow({ where: { id: u.id } });
    expect((await verifyPassword("uj-jelszo-1", user.passwordHash)) || (await verifyPassword("uj-jelszo-2", user.passwordHash))).toBe(true);
    expect(await db.session.count({ where: { userId: u.id } })).toBe(0);
    expect(await resetTokenValid(token)).toBe(false);
    expect((await resetPassword(token, "harmadik-1")).ok).toBe(false);
  });

  it("expires after one hour, and a new request voids the old link", async () => {
    const u = await mkUser();
    await requestPasswordReset(u.email, "https://x");
    const first = linkToken(sent[0]);
    expect((await resetPassword(first, "kesobb-jelszo", new Date(Date.now() + RESET_TTL_MS + 1000))).ok).toBe(false);
    await requestPasswordReset(u.email, "https://x");
    expect(await resetTokenValid(first)).toBe(false);
    expect(await resetTokenValid(linkToken(sent[1]))).toBe(true);
  });
});

describe("Resend transport (mocked API)", () => {
  it("posts the e-mail with the key and returns the id", async () => {
    let req: { url: string; init: RequestInit } | null = null;
    const fake = (async (url: string, init: RequestInit) => {
      req = { url, init };
      return new Response(JSON.stringify({ id: "re_123" }), { status: 200 });
    }) as unknown as typeof fetch;
    const t = new ResendTransport("re_key", "SzakiAjánlat <a@b.hu>", fake);
    expect(await t.send({ channel: "email", to: "x@y.hu", subject: "S", text: "T", idempotencyKey: "k1" })).toEqual({ ok: true, id: "re_123" });
    expect(req!.url).toBe("https://api.resend.com/emails");
    const h = req!.init.headers as Record<string, string>;
    expect(h.Authorization).toBe("Bearer re_key");
    expect(h["Idempotency-Key"]).toBe("k1");
    expect(JSON.parse(String(req!.init.body))).toEqual({ from: "SzakiAjánlat <a@b.hu>", to: ["x@y.hu"], subject: "S", text: "T" });
  });

  it("reports API errors and network failures instead of throwing", async () => {
    const bad = (async () => new Response(JSON.stringify({ name: "validation_error", message: "bad from" }), { status: 422 })) as unknown as typeof fetch;
    const r = await new ResendTransport("k", "f", bad).send({ channel: "email", to: "x@y.hu", subject: "S", text: "T" });
    expect(r.ok).toBe(false);
    expect(r.error).toContain("422");
    const down = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect((await new ResendTransport("k", "f", down).send({ channel: "email", to: "x", subject: "S", text: "T" })).ok).toBe(false);
  });

  it("offers e-mail features in production only with a key", () => {
    expect(emailConfigured({ RESEND_API_KEY: "k" })).toBe(false);
    expect(emailAvailable({ NODE_ENV: "production" })).toBe(false);
    expect(emailAvailable({ NODE_ENV: "production", RESEND_API_KEY: "k", EMAIL_FROM: "f" })).toBe(true);
    expect(emailAvailable({ NODE_ENV: "development" })).toBe(true);
  });
});
