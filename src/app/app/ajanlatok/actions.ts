"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldErrors, str } from "@/lib/form";
import { parseDateInput } from "@/lib/format";
import { createQuote, duplicateQuote, updateQuote, type QuoteData } from "@/lib/quotes";
import { vatRateFor } from "@/lib/validation";
import { statusAfterSend } from "@/lib/status";
import { QUOTE_STATUSES } from "@/lib/quote-number";
import { parseJobText, type ParsedItem } from "@/lib/parser";
import { subscriptionState } from "@/lib/subscription";

const itemSchema = z.object({
  name: z.string().trim().min(1, "Add meg a tétel nevét.").max(200),
  unit: z.string().trim().min(1, "Egység?").max(20),
  quantity: z.number("Mennyiség?").positive("A mennyiség legyen 0-nál nagyobb.").max(1_000_000),
  materialUnitPrice: z.number().min(0, "Nem lehet negatív.").max(100_000_000),
  laborUnitPrice: z.number().min(0, "Nem lehet negatív.").max(100_000_000),
  catalogItemId: z.string().max(64).nullable(),
});

const payloadSchema = z.object({
  id: z.string().max(64).nullable(),
  title: z.string().trim().max(200),
  customerId: z.string().max(64).nullable(),
  vehicleId: z.string().max(64).nullable(),
  odometerKm: z.number().int().min(0).max(3_000_000).nullable(),
  discountPercent: z.number().min(0, "0 és 100% között.").max(100, "0 és 100% között."),
  validUntil: z.string().max(10), // yyyy-mm-dd or ""
  notes: z.string().max(5000),
  items: z.array(itemSchema).min(1, "Adj hozzá legalább egy tételt.").max(200),
});

/** Server actions can be called with any value; ids must be short strings before reaching the DB. */
function isId(v: unknown): v is string {
  return typeof v === "string" && v.length > 0 && v.length <= 64;
}

export type QuotePayload = z.input<typeof payloadSchema>;
export type SaveQuoteResult = { ok: true; id: string } | { ok: false; message: string; errors?: Record<string, string> };

export async function saveQuote(payload: QuotePayload): Promise<SaveQuoteResult> {
  const user = await requireUser();
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: "Kérjük, javítsd a hibás mezőket.", errors: fieldErrors(parsed.error) };
  }
  const p = parsed.data;

  // authorization: referenced customer and vehicle must belong to this user
  if (p.customerId && !(await db.customer.count({ where: { id: p.customerId, userId: user.id } })))
    return { ok: false, message: "Ismeretlen ügyfél." };
  if (p.vehicleId && !(await db.vehicle.count({ where: { id: p.vehicleId, userId: user.id } })))
    return { ok: false, message: "Ismeretlen jármű." };
  const catalogIds = p.items.map((i) => i.catalogItemId).filter((x): x is string => !!x);
  const ownCatalog = new Set(
    (await db.catalogItem.findMany({ where: { id: { in: catalogIds }, userId: user.id }, select: { id: true } })).map(
      (c) => c.id,
    ),
  );

  const validUntil = p.validUntil ? parseDateInput(p.validUntil) : null;
  if (p.validUntil && !validUntil) return { ok: false, message: "Érvénytelen érvényességi dátum." };

  const data: QuoteData = {
    title: p.title,
    customerId: p.customerId,
    vehicleId: p.vehicleId,
    odometerKm: p.vehicleId ? p.odometerKm : null,
    discountPercent: p.discountPercent,
    validUntil,
    notes: p.notes,
    vatMode: user.vatMode,
    vatRate: vatRateFor(user.vatMode, user.vatRate),
    items: p.items.map((i) => ({
      name: i.name,
      unit: i.unit,
      quantity: Math.round(i.quantity * 1000) / 1000,
      materialUnitPrice: Math.round(i.materialUnitPrice),
      laborUnitPrice: Math.round(i.laborUnitPrice),
      catalogItemId: i.catalogItemId && ownCatalog.has(i.catalogItemId) ? i.catalogItemId : null,
    })),
  };

  let id: string;
  if (p.id) {
    const q = await updateQuote(user.id, p.id, data);
    if (!q) return { ok: false, message: "Az ajánlat nem található." };
    id = q.id;
  } else {
    if (!subscriptionState(user).canCreateQuotes)
      return { ok: false, message: "Lejárt az előfizetésed. Új ajánlathoz fizess elő a Beállítások → Előfizetés menüben." };
    const q = await createQuote(user.id, data);
    id = q.id;
  }

  // keep the vehicle's odometer up to date
  if (p.vehicleId && p.odometerKm != null) {
    await db.vehicle.updateMany({
      where: { id: p.vehicleId, userId: user.id, OR: [{ odometerKm: null }, { odometerKm: { lt: p.odometerKm } }] },
      data: { odometerKm: p.odometerKm },
    });
  }
  revalidatePath("/app/ajanlatok");
  return { ok: true, id };
}

export async function deleteQuote(fd: FormData) {
  const user = await requireUser();
  await db.quote.deleteMany({ where: { id: str(fd, "id"), userId: user.id } });
  revalidatePath("/app/ajanlatok");
  redirect("/app/ajanlatok");
}

export async function duplicateQuoteAction(fd: FormData) {
  const user = await requireUser();
  if (!subscriptionState(user).canCreateQuotes) redirect("/app/elofizetes");
  const copy = await duplicateQuote(user.id, str(fd, "id"));
  if (!copy) redirect("/app/ajanlatok");
  revalidatePath("/app/ajanlatok");
  redirect(`/app/ajanlatok/${copy.id}/szerkesztes`);
}

/** Marks a quote as sent (called when the tradesperson shares the link). */
export async function markQuoteSent(id: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  if (!isId(id)) return { ok: false };
  const q = await db.quote.findFirst({ where: { id, userId: user.id }, select: { status: true, sentAt: true } });
  if (!q) return { ok: false };
  await db.quote.update({
    where: { id },
    data: { status: statusAfterSend(q.status), sentAt: q.sentAt ?? new Date() },
  });
  revalidatePath(`/app/ajanlatok/${id}`);
  revalidatePath("/app/ajanlatok");
  return { ok: true };
}

/** Manual status override by the tradesperson (e.g. accepted on the phone). */
export async function setQuoteStatus(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!(QUOTE_STATUSES as readonly string[]).includes(status)) return;
  const q = await db.quote.findFirst({ where: { id, userId: user.id }, select: { sentAt: true, decidedAt: true } });
  if (!q) return;
  const decided = status === "ACCEPTED" || status === "REJECTED";
  await db.quote.update({
    where: { id },
    data: {
      status,
      sentAt: status !== "DRAFT" ? (q.sentAt ?? new Date()) : q.sentAt,
      decidedAt: decided ? (q.decidedAt ?? new Date()) : null,
    },
  });
  revalidatePath(`/app/ajanlatok/${id}`);
  revalidatePath("/app/ajanlatok");
}

export type DictationResult =
  | { ok: true; items: ParsedItem[]; unmatched: string[]; engine: "rules" | "claude" }
  | { ok: false; message: string };

/** Dictated/typed text -> suggested line items matched to the user's own catalog. */
export async function parseDictation(text: string): Promise<DictationResult> {
  const user = await requireUser();
  const clean = typeof text === "string" ? text.trim().slice(0, 4000) : "";
  if (clean.length < 2) return { ok: false, message: "Mondj vagy írj valamit a munkáról." };
  const rows = await db.catalogItem.findMany({
    where: { userId: user.id, active: true },
    select: { id: true, name: true, unit: true, materialPrice: true, laborPrice: true, keywords: true, trade: true },
  });
  // own trade first: on equal scores the parser keeps the earlier entry
  rows.sort((a, b) => (a.trade === user.trade ? 0 : 1) - (b.trade === user.trade ? 0 : 1));
  const catalog = rows.map((r) => ({ ...r, keywords: r.keywords.split(",").filter(Boolean) }));
  const res = await parseJobText(clean, catalog);
  return { ok: true, ...res };
}

/** Records that a reminder was sent; the suggestion then waits another 3 days. */
export async function markReminderSent(id: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  if (!isId(id)) return { ok: false };
  const res = await db.quote.updateMany({ where: { id, userId: user.id }, data: { reminderSentAt: new Date() } });
  revalidatePath(`/app/ajanlatok/${id}`);
  revalidatePath("/app");
  return { ok: res.count > 0 };
}
