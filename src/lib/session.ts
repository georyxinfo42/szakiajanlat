import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { randomToken } from "./tokens";
import { sessionIdFor } from "./session-secret";

import { SESSION_COOKIE_NAME, SESSION_DAYS } from "./session-config";

export const SESSION_COOKIE = SESSION_COOKIE_NAME;

/** Creates a DB session; the cookie holds the raw token, the DB only its HMAC (see session-secret.ts). */
export async function createSession(userId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  // housekeeping: drop this user's expired sessions
  await db.session.deleteMany({
    where: { userId, expiresAt: { lt: new Date() } },
  });
  await db.session.create({
    data: { id: sessionIdFor(token), userId, expiresAt },
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: sessionIdFor(token) },
  });
  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await db.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  return session.userId;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.deleteMany({ where: { id: sessionIdFor(token) } });
  }
  store.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}
