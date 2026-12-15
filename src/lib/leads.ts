import "server-only";
import { db } from "./db";
import { notify } from "./notifications";
import { sendMessage } from "./messaging";
import { isDemoEmail } from "./demo";
import { bandDisplay } from "./calculator/band";
import { tradeLabel } from "./trades";

export const LEAD_STATUSES = ["NEW", "CONTACTED", "QUOTED", "CLOSED"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "Új",
  CONTACTED: "Felhívtam",
  QUOTED: "Ajánlat kész",
  CLOSED: "Lezárva",
};

/** Personal data of leads older than this is erased (GDPR: no longer needed). */
export const LEAD_RETENTION_DAYS = 365;

export type LeadDraftItem = { key: string; name: string; unit: string; quantity: number };

export function parseDraftItems(json: string): LeadDraftItem[] {
  try {
    const v = JSON.parse(json) as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter(
      (d): d is LeadDraftItem =>
        !!d && typeof d.key === "string" && typeof d.name === "string" && typeof d.unit === "string" && typeof d.quantity === "number",
    );
  } catch {
    return [];
  }
}

export function parseJsonObject(json: string): Record<string, unknown> {
  try {
    const v = JSON.parse(json) as unknown;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * After a lead is saved: in-app notification and an e-mail to the tradesperson. The lead is already
 * in the database, so a failing e-mail only gets logged; it is never lost.
 */
export async function announceLead(
  lead: { id: string; name: string; phone: string; city: string; trade: string; bandMin: number; bandMax: number },
  owner: { id: string; email: string },
  baseUrl: string,
) {
  const band = bandDisplay(lead.bandMin, lead.bandMax).text;
  const link = `/app/erdeklodok/${lead.id}`;
  await notify(owner.id, {
    type: "LEAD_NEW",
    message: `Új érdeklődő: ${lead.name} (${lead.city}), ${tradeLabel(lead.trade)}, ${band}. Hívd vissza!`,
    link,
    key: `lead:${lead.id}`,
  });
  if (isDemoEmail(owner.email)) return { emailed: false };
  try {
    const res = await sendMessage({
      channel: "email",
      to: owner.email,
      subject: `Új érdeklődő: ${lead.name}, ${lead.city}`,
      text: [
        `Új visszahívás-kérés érkezett a(z) ${tradeLabel(lead.trade)} kalkulátorodból.`,
        "",
        `Név: ${lead.name}`,
        `Telefon: ${lead.phone}`,
        `Település: ${lead.city}`,
        `Látott ársáv: ${band}`,
        "",
        `Részletek és ajánlat egy gombbal: ${baseUrl}${link}`,
      ].join("\n"),
    });
    if (!res.ok) console.error(`[leads] e-mail not sent for lead ${lead.id}: ${res.error}`);
    return { emailed: res.ok };
  } catch (e) {
    console.error(`[leads] e-mail failed for lead ${lead.id}`, e);
    return { emailed: false };
  }
}

/**
 * Lazy "cron" (like checkInspectionReminders): erases the personal data of the user's leads older
 * than 12 months. The row stays for the statistics, without name, phone, e-mail, city, notes.
 */
export async function anonymizeOldLeads(userId: string, now = new Date()) {
  const cutoff = new Date(now.getTime() - LEAD_RETENTION_DAYS * 24 * 3600_000);
  const res = await db.lead.updateMany({
    where: { userId, createdAt: { lt: cutoff }, anonymizedAt: null },
    data: { name: "Törölt érdeklődő", phone: "", email: "", city: "", message: "", extra: "{}", ipHash: "", anonymizedAt: now },
  });
  return res.count;
}


/** Phone numbers compared by their national part: "+36 30 123 4567" = "06301234567" = "301234567". */
export function phoneKey(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("36")) return d.slice(2);
  if (d.startsWith("06")) return d.slice(2);
  return d;
}
