"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { parseHuNumber } from "@/lib/format";
import { TRADE_IDS, tradeLabel } from "@/lib/trades";
import { notify } from "@/lib/notifications";
import { addMissingDefaults, seedCatalogForUser } from "@/lib/catalog";
import { categoryForNewItem } from "@/lib/catalog-groups";

const price = z
  .number("Adj meg egy számot.")
  .refine((n) => Number.isFinite(n), "Adj meg egy számot.")
  .min(0, "Nem lehet negatív.")
  .max(100_000_000, "Túl nagy összeg.");

const itemSchema = z.object({
  name: z.string().min(2, "Add meg a tétel nevét.").max(120),
  unit: z.string().min(1, "Add meg az egységet.").max(20),
  materialPrice: price,
  laborPrice: price,
  trade: z.enum(TRADE_IDS),
  keywords: z.string().max(300),
});

function parseItem(fd: FormData) {
  const num = (k: string) => {
    const v = str(fd, k);
    return v === "" ? 0 : parseHuNumber(v);
  };
  return itemSchema.safeParse({
    name: str(fd, "name"),
    unit: str(fd, "unit"),
    materialPrice: num("materialPrice"),
    laborPrice: num("laborPrice"),
    trade: str(fd, "trade"),
    keywords: str(fd, "keywords").toLowerCase(),
  });
}

export async function createCatalogItem(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseItem(fd);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  // the group the "Új tétel" button was pressed in; none = "Saját tételek"
  const own = await db.catalogItem.findMany({
    where: { userId: user.id, trade: d.trade },
    select: { category: true },
    distinct: ["category"],
  });
  const category = categoryForNewItem(str(fd, "category"), d.trade, own.map((o) => o.category));
  if (category === null) return { message: "Ismeretlen csoport. Frissítsd az oldalt, és próbáld újra." };
  await db.catalogItem.create({
    data: {
      userId: user.id,
      trade: d.trade,
      category,
      name: d.name,
      unit: d.unit,
      materialPrice: Math.round(d.materialPrice),
      laborPrice: Math.round(d.laborPrice),
      keywords: d.keywords,
    },
  });
  revalidatePath("/app/arlista");
  return { ok: true, message: `„${d.name}” hozzáadva.` };
}

export async function updateCatalogItem(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const parsed = parseItem(fd);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  // updateMany with userId => a tradesperson can only edit their own items
  const res = await db.catalogItem.updateMany({
    where: { id, userId: user.id },
    data: {
      name: d.name,
      unit: d.unit,
      materialPrice: Math.round(d.materialPrice),
      laborPrice: Math.round(d.laborPrice),
      keywords: d.keywords,
    },
  });
  if (res.count === 0) return { message: "A tétel nem található." };
  revalidatePath("/app/arlista");
  return { ok: true, message: "Mentve." };
}

export async function deleteCatalogItem(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  // calculators that need this item stop (the link SetNull's); tell the tradesperson
  const usedBy = await db.calculatorItem.findMany({
    where: { catalogItemId: id, catalogItem: { userId: user.id }, calculator: { userId: user.id, enabled: true } },
    include: { catalogItem: { select: { name: true } }, calculator: { select: { id: true, trade: true } } },
  });
  await db.catalogItem.deleteMany({
    where: { id, userId: user.id },
  });
  for (const u of usedBy)
    await notify(user.id, {
      type: "SYSTEM",
      message: `A(z) ${tradeLabel(u.calculator.trade)} kalkulátorod leállt, mert törölted ezt a tételt: ${u.catalogItem?.name ?? "ismeretlen"}. Állítsd vissza a Kalkulátor oldalon.`,
      link: `/app/kalkulator?szakma=${u.calculator.trade}`,
    });
  revalidatePath("/app/arlista");
  revalidatePath("/app/kalkulator");
}

export async function loadTradeDefaults(fd: FormData) {
  const user = await requireUser();
  const trade = str(fd, "trade");
  if ((TRADE_IDS as readonly string[]).includes(trade))
    await seedCatalogForUser(user.id, trade);
  revalidatePath("/app/arlista");
}

/** "Alap tételek hozzáadása": adds only the default items the user does not have; prices stay theirs. */
export async function addDefaultItems(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const trade = str(fd, "trade");
  if (!(TRADE_IDS as readonly string[]).includes(trade))
    return { message: "Ismeretlen szakma." };
  const added = await addMissingDefaults(user.id, trade);
  revalidatePath("/app/arlista");
  return added
    ? {
        ok: true,
        message: `${added} új alap tétel hozzáadva. A meglévő áraidhoz nem nyúltunk.`,
      }
    : { ok: true, message: "Már minden alap tétel megvan az árlistádban." };
}
