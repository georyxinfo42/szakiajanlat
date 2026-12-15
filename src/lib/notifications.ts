import "server-only";
import { db } from "./db";
import { formatDate } from "./format";
import { INSPECTION_REMINDER_DAYS } from "./vehicles";

export type NotificationType =
  | "QUOTE_OPENED"
  | "QUOTE_ACCEPTED"
  | "QUOTE_REJECTED"
  | "QUOTE_REMINDER"
  | "INSPECTION_DUE"
  | "LEAD_NEW"
  | "BILLING"
  | "SYSTEM";

/** Creates an in-app notification. With a `key`, the same notification is only created once. */
export async function notify(
  userId: string,
  n: { type: NotificationType; message: string; link?: string; key?: string },
) {
  if (n.key) {
    const exists = await db.notification.findUnique({ where: { userId_key: { userId, key: n.key } } });
    if (exists) return exists;
  }
  const created = await db.notification.create({
    data: { userId, type: n.type, message: n.message, link: n.link ?? "", key: n.key },
  });
  console.log(`[notify] user=${userId} ${n.type}: ${n.message}`);
  return created;
}

/**
 * Lazy "cron": called when the tradesperson opens the app. Creates one notification per vehicle
 * whose technical inspection expires within 30 days.
 */
export async function checkInspectionReminders(userId: string, now = new Date()) {
  const limit = new Date(now.getTime() + INSPECTION_REMINDER_DAYS * 24 * 60 * 60 * 1000);
  const vehicles = await db.vehicle.findMany({
    where: { userId, inspectionExpiry: { not: null, lte: limit } },
    include: { customer: true },
  });
  for (const v of vehicles) {
    if (!v.inspectionExpiry) continue;
    if (v.inspectionNotified && v.inspectionNotified.getTime() === v.inspectionExpiry.getTime()) continue;
    const who = v.customer?.name ? ` (${v.customer.name})` : "";
    await notify(userId, {
      type: "INSPECTION_DUE",
      message:
        v.inspectionExpiry < now
          ? `${v.plate}${who} műszaki vizsgája ${formatDate(v.inspectionExpiry)} napon lejárt. Keresd meg az ügyfelet.`
          : `${v.plate}${who} műszaki vizsgája ${formatDate(v.inspectionExpiry)} napon lejár. Küldj emlékeztetőt az ügyfélnek.`,
      link: `/app/jarmuvek/${v.id}`,
      key: `insp:${v.id}:${v.inspectionExpiry.toISOString().slice(0, 10)}`,
    });
    await db.vehicle.update({ where: { id: v.id }, data: { inspectionNotified: v.inspectionExpiry } });
  }
}
