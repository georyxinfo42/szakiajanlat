"use server";

import { revalidatePath } from "next/cache";
import { decidePublicQuote, isValidToken, recordQuoteOpened, type DecisionResult } from "@/lib/public-quote";

export async function markOpened(token: string): Promise<void> {
  if (typeof token !== "string" || !isValidToken(token)) return;
  await recordQuoteOpened(token);
}

export async function decide(token: string, decision: string, comment: string): Promise<DecisionResult> {
  if (typeof token !== "string" || !isValidToken(token)) return { ok: false, message: "Érvénytelen link." };
  if (decision !== "ACCEPTED" && decision !== "REJECTED") return { ok: false, message: "Érvénytelen válasz." };
  const res = await decidePublicQuote(token, decision, typeof comment === "string" ? comment.trim() : "");
  revalidatePath(`/a/${token}`);
  return res;
}
