"use server";

import { DEMO_ACCOUNTS } from "@/lib/demo";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession } from "@/lib/session";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { TRADE_IDS } from "@/lib/trades";
import { seedCatalogForUser } from "@/lib/catalog";
import { TRIAL_DAYS } from "@/lib/subscription";

const registerSchema = z.object({
  name: z.string().min(2, "Add meg a neved."),
  email: z.email("Érvénytelen e-mail cím."),
  password: z.string().min(8, "A jelszó legalább 8 karakter legyen."),
  trade: z.enum(TRADE_IDS, "Válassz szakmát."),
});

export async function register(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    name: str(fd, "name"),
    email: str(fd, "email").toLowerCase(),
    password: typeof fd.get("password") === "string" ? (fd.get("password") as string) : "",
    trade: str(fd, "trade"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { name, email, password, trade } = parsed.data;
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return { errors: { email: "Ezzel az e-mail címmel már regisztráltak." } };

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      trade,
      trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  await seedCatalogForUser(user.id, trade);
  await createSession(user.id);
  redirect("/app?udv=1");
}

const loginSchema = z.object({
  email: z.email("Érvénytelen e-mail cím."),
  password: z.string().min(1, "Add meg a jelszót."),
});

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: str(fd, "email").toLowerCase(),
    password: typeof fd.get("password") === "string" ? (fd.get("password") as string) : "",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !ok) return { message: "Hibás e-mail cím vagy jelszó." };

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
  const user = await db.user.findUnique({ where: { email: DEMO_ACCOUNTS[account] } });
  if (!user) redirect("/belepes?demo=nincs");
  await createSession(user.id);
  redirect("/app");
}
