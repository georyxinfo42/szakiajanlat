import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { getSessionUserId } from "./session";

/** Current logged-in user (or null). Cached per request. */
export const getCurrentUser = cache(async () => {
  const userId = await getSessionUserId();
  if (!userId) return null;
  return db.user.findUnique({ where: { id: userId } });
});

/** Use in every protected page / action. Redirects to login when there is no session. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/belepes");
  return user;
}
