"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { str } from "@/lib/form";
import { subscriptionState } from "@/lib/subscription";
import { LEAD_STATUSES } from "@/lib/leads";
import { quoteFromLead } from "@/lib/lead-quote";

export async function setLeadStatus(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!(LEAD_STATUSES as readonly string[]).includes(status)) return;
  await db.lead.updateMany({ where: { id, userId: user.id }, data: { status, readAt: new Date() } });
  revalidatePath("/app/erdeklodok");
  revalidatePath(`/app/erdeklodok/${id}`);
}

export async function deleteLead(fd: FormData) {
  const user = await requireUser();
  await db.lead.deleteMany({ where: { id: str(fd, "id"), userId: user.id } });
  revalidatePath("/app/erdeklodok");
  revalidatePath("/app", "layout");
  redirect("/app/erdeklodok");
}

export async function makeQuoteFromLead(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const existing = await db.lead.findFirst({ where: { id, userId: user.id }, select: { quoteId: true } });
  if (!existing) redirect("/app/erdeklodok");
  if (!existing.quoteId && !subscriptionState(user).canCreateQuotes) redirect("/app/elofizetes");
  const res = await quoteFromLead(user, id);
  if ("error" in res) redirect(`/app/erdeklodok/${id}?hiba=1`);
  revalidatePath("/app/erdeklodok");
  revalidatePath("/app/ajanlatok");
  redirect(`/app/ajanlatok/${res.quoteId}/szerkesztes`);
}
