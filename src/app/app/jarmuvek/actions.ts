"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { normalizePlate, inspectionReminderText } from "@/lib/vehicles";
import { formatDate, parseDateInput } from "@/lib/format";
import { sendMessage } from "@/lib/messaging";

const thisYear = new Date().getFullYear();

const schema = z.object({
  plate: z.string().min(3, "Add meg a rendszámot.").max(15, "Túl hosszú rendszám."),
  make: z.string().max(40),
  model: z.string().max(60),
  year: z.number().int().min(1950, "Érvénytelen évjárat.").max(thisYear + 1, "Érvénytelen évjárat.").nullable(),
  odometerKm: z.number().int().min(0, "Érvénytelen km.").max(3_000_000, "Érvénytelen km.").nullable(),
  inspectionExpiry: z.date("Érvénytelen dátum.").nullable(),
  customerId: z.string().max(64).nullable(),
});

function optInt(v: string): number | null {
  const s = v.replace(/[\s .]/g, "");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : NaN;
}

async function parse(fd: FormData, userId: string) {
  const customerId = str(fd, "customerId") || null;
  const parsed = schema.safeParse({
    plate: normalizePlate(str(fd, "plate")),
    make: str(fd, "make"),
    model: str(fd, "model"),
    year: optInt(str(fd, "year")),
    odometerKm: optInt(str(fd, "odometerKm")),
    inspectionExpiry: str(fd, "inspectionExpiry") ? parseDateInput(str(fd, "inspectionExpiry")) ?? new Date(NaN) : null,
    customerId,
  });
  if (parsed.success && customerId) {
    // the customer must belong to this tradesperson
    const own = await db.customer.count({ where: { id: customerId, userId } });
    if (!own) return { success: false as const, errors: { customerId: "Ismeretlen ügyfél." } };
  }
  if (!parsed.success) return { success: false as const, errors: fieldErrors(parsed.error) };
  return { success: true as const, data: parsed.data };
}

export type QuickVehicleResult =
  | { ok: true; vehicle: { id: string; label: string; customerId: string | null; odometerKm: number | null } }
  | { ok: false; errors: Record<string, string> };

/** Creates a vehicle from inside the quote builder (the unsaved quote stays on screen). */
export async function createVehicleQuick(input: {
  plate: unknown;
  make: unknown;
  model: unknown;
  customerId: unknown;
}): Promise<QuickVehicleResult> {
  const user = await requireUser();
  const fd = new FormData();
  for (const k of ["plate", "make", "model", "customerId"] as const) {
    const v = input?.[k];
    fd.set(k, typeof v === "string" ? v : "");
  }
  const p = await parse(fd, user.id);
  if (!p.success) return { ok: false, errors: p.errors };
  const dup = await db.vehicle.findUnique({ where: { userId_plate: { userId: user.id, plate: p.data.plate } } });
  if (dup) return { ok: false, errors: { plate: "Ez a rendszám már szerepel a listádban – válaszd ki a listából." } };
  const v = await db.vehicle.create({ data: { ...p.data, userId: user.id } });
  revalidatePath("/app/jarmuvek");
  return {
    ok: true,
    vehicle: {
      id: v.id,
      label: [v.plate, v.make, v.model].filter(Boolean).join(" "),
      customerId: v.customerId,
      odometerKm: v.odometerKm,
    },
  };
}

export async function createVehicle(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = await parse(fd, user.id);
  if (!p.success) return { errors: p.errors };
  const dup = await db.vehicle.findUnique({ where: { userId_plate: { userId: user.id, plate: p.data.plate } } });
  if (dup) return { errors: { plate: "Ez a rendszám már szerepel a listádban." } };
  const v = await db.vehicle.create({ data: { ...p.data, userId: user.id } });
  revalidatePath("/app/jarmuvek");
  redirect(`/app/jarmuvek/${v.id}`);
}

export async function updateVehicle(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const p = await parse(fd, user.id);
  if (!p.success) return { errors: p.errors };
  const dup = await db.vehicle.findFirst({ where: { userId: user.id, plate: p.data.plate, NOT: { id } } });
  if (dup) return { errors: { plate: "Ez a rendszám már szerepel a listádban." } };
  const res = await db.vehicle.updateMany({ where: { id, userId: user.id }, data: p.data });
  if (res.count === 0) return { message: "A jármű nem található." };
  revalidatePath("/app/jarmuvek");
  return { ok: true, message: "Jármű elmentve." };
}

export async function deleteVehicle(fd: FormData) {
  const user = await requireUser();
  await db.vehicle.deleteMany({ where: { id: str(fd, "id"), userId: user.id } });
  revalidatePath("/app/jarmuvek");
  redirect("/app/jarmuvek");
}

export async function sendInspectionReminder(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const v = await db.vehicle.findFirst({ where: { id: str(fd, "id"), userId: user.id }, include: { customer: true } });
  if (!v) return { message: "A jármű nem található." };
  if (!v.customer) return { message: "Ehhez a járműhöz nincs ügyfél rendelve." };
  if (!v.inspectionExpiry) return { message: "Nincs megadva a műszaki vizsga lejárata." };
  const text = inspectionReminderText({
    customerName: v.customer.name,
    plate: v.plate,
    expiry: formatDate(v.inspectionExpiry),
    businessName: user.companyName || user.name,
    phone: user.phone,
    expired: v.inspectionExpiry < new Date(),
  });
  if (v.customer.phone) await sendMessage({ channel: "sms", to: v.customer.phone, text });
  else if (v.customer.email)
    await sendMessage({ channel: "email", to: v.customer.email, subject: "Műszaki vizsga emlékeztető", text });
  else return { message: "Az ügyfélnek nincs telefonszáma vagy e-mail címe." };
  return { ok: true, message: `Emlékeztető elküldve: ${v.customer.name}.` };
}
