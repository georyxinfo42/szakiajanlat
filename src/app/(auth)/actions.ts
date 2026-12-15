"use server";

import { DEMO_ACCOUNTS } from "@/lib/demo";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  hashPassword,
  MAX_PASSWORD_LENGTH,
  verifyPasswordOrDummy,
} from "@/lib/password";
import { createRateLimiter, retryText } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request-info";
import { createSession, destroySession } from "@/lib/session";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { TERMS_VERSION } from "@/lib/legal";
import { TRADE_IDS } from "@/lib/trades";
import { seedCatalogForUser } from "@/lib/catalog";
import { TRIAL_DAYS } from "@/lib/subscription";
import { emailAvailable } from "@/lib/messaging";
import { RESET_LIMITS, requestPasswordReset, resetPassword } from "@/lib/password-reset";
import { verifyTurnstile } from "@/lib/turnstile";
import { hitDbLimit } from "@/lib/db-rate-limit";
import { ipHash } from "@/lib/ip-hash";
import { getBaseUrl } from "@/lib/url";

const registerSchema = z.object({
  name: z
    .string()
    .min(2, "Add meg a neved.")
    .max(100, "Legfeljebb 100 karakter."),
  email: z.email("Érvénytelen e-mail cím.").max(200, "Túl hosszú e-mail cím."),
  password: z
    .string()
    .min(8, "A jelszó legalább 8 karakter legyen.")
    .max(MAX_PASSWORD_LENGTH, `Legfeljebb ${MAX_PASSWORD_LENGTH} karakter.`),
  trade: z.enum(TRADE_IDS, "Válassz szakmát."),
  accept: z.literal(
    "on",
    "A regisztrációhoz el kell fogadnod az ÁSZF-et és az Adatkezelési tájékoztatót.",
  ),
});

// brute-force / abuse protection (per server process)
const loginByEmail = createRateLimiter(10, 15 * 60_000);
const loginByIp = createRateLimiter(50, 15 * 60_000);
const registerByIp = createRateLimiter(10, 60 * 60_000);

export async function register(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const limited = registerByIp.hit(await clientIp());
  if (!limited.ok)
    return {
      message: `Túl sok regisztráció innen. Próbáld újra ${retryText(limited.retryAfterMs)}.`,
    };
  const parsed = registerSchema.safeParse({
    name: str(fd, "name"),
    email: str(fd, "email").toLowerCase(),
    password:
      typeof fd.get("password") === "string"
        ? (fd.get("password") as string)
        : "",
    trade: str(fd, "trade"),
    accept: str(fd, "accept"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { name, email, password, trade } = parsed.data;
  const exists = await db.user.findUnique({ where: { email } });
  if (exists)
    return { errors: { email: "Ezzel az e-mail címmel már regisztráltak." } };

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      trade,
      termsAcceptedAt: new Date(),
      termsVersion: TERMS_VERSION,
      trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  await seedCatalogForUser(user.id, trade);
  await createSession(user.id);
  redirect("/app?udv=1");
}

const loginSchema = z.object({
  email: z.email("Érvénytelen e-mail cím.").max(200, "Túl hosszú e-mail cím."),
  password: z
    .string()
    .min(1, "Add meg a jelszót.")
    .max(MAX_PASSWORD_LENGTH, "Hibás e-mail cím vagy jelszó."),
});

export async function login(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: str(fd, "email").toLowerCase(),
    password:
      typeof fd.get("password") === "string"
        ? (fd.get("password") as string)
        : "",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { email, password } = parsed.data;
  const byEmail = loginByEmail.hit(email);
  const byIp = loginByIp.hit(await clientIp());
  if (!byEmail.ok || !byIp.ok) {
    const wait = Math.max(byEmail.retryAfterMs, byIp.retryAfterMs);
    return {
      message: `Túl sok sikertelen próbálkozás. Próbáld újra ${retryText(wait)}.`,
    };
  }

  const user = await db.user.findUnique({ where: { email } });
  const ok = await verifyPasswordOrDummy(password, user?.passwordHash);
  if (!user || !ok) return { message: "Hibás e-mail cím vagy jelszó." };

  loginByEmail.reset(email);
  await createSession(user.id);
  redirect("/app");
}

export async function logout() {
  await destroySession();
  redirect("/belepes");
}

/** One-tap login to a seeded demo account (only works if `npm run db:seed` created it). */
export async function demoLogin(fd: FormData) {
  const account = str(fd, "account");
  if (account !== "burkolo" && account !== "autoszerelo") redirect("/belepes");
  const user = await db.user.findUnique({
    where: { email: DEMO_ACCOUNTS[account] },
  });
  if (!user) redirect("/belepes?demo=nincs");
  await createSession(user.id);
  redirect("/app");
}

// ---- forgot password (src/lib/password-reset.ts) ----

export type ResetRequestState = { done?: boolean; message?: string; errors?: Record<string, string> } | undefined;

/** Always the same answer for known and unknown addresses. */
export async function requestReset(_prev: ResetRequestState, fd: FormData): Promise<ResetRequestState> {
  if (!emailAvailable()) redirect("/belepes");
  const parsed = z.email("Érvénytelen e-mail cím.").max(200, "Túl hosszú e-mail cím.").safeParse(str(fd, "email").toLowerCase());
  if (!parsed.success) return { errors: { email: parsed.error.issues[0]?.message ?? "Érvénytelen e-mail cím." } };
  const ip = await clientIp();
  if (!(await verifyTurnstile(str(fd, "cf-turnstile-response"), ip))) return { message: "A robotellenőrzés nem sikerült. Próbáld újra." };
  const { perEmail, perIp, windowMs } = RESET_LIMITS;
  const byIp = await hitDbLimit(`reset:ip:${ipHash(ip)}`, perIp, windowMs);
  const byEmail = byIp.ok ? await hitDbLimit(`reset:email:${ipHash(parsed.data)}`, perEmail, windowMs) : { ok: false };
  if (!byIp.ok) return { message: "Túl sok kérés innen. Próbáld újra egy óra múlva." };
  // over the per-address limit: the same answer, just no new e-mail
  if (byEmail.ok) await requestPasswordReset(parsed.data, await getBaseUrl());
  return { done: true };
}

export async function setNewPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = z
    .object({
      token: z.string().min(10).max(200),
      password: z
        .string()
        .min(8, "A jelszó legalább 8 karakter legyen.")
        .max(MAX_PASSWORD_LENGTH, `Legfeljebb ${MAX_PASSWORD_LENGTH} karakter.`),
    })
    .safeParse({ token: str(fd, "token"), password: typeof fd.get("password") === "string" ? (fd.get("password") as string) : "" });
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    return errors.token ? { message: "Ez a link már nem érvényes. Kérj újat." } : { errors };
  }
  const res = await resetPassword(parsed.data.token, parsed.data.password);
  if (!res.ok) return { message: "Ez a link már nem érvényes. Kérj újat." };
  await createSession(res.userId);
  redirect("/app");
}
