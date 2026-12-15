"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { str, type FormState } from "@/lib/form";
import { parseHuNumber } from "@/lib/format";
import { isTradeId, type TradeId } from "@/lib/trades";
import {
  calculatorHealth,
  ensureCalculator,
  loadCalculatorItems,
  pairCalculatorItems,
  publicStatus,
} from "@/lib/calculator/setup";

function tradeOf(fd: FormData): TradeId | null {
  const t = str(fd, "trade");
  return isTradeId(t) ? t : null;
}

const page = (trade: string) => `/app/kalkulator?szakma=${trade}`;

/** Creates the calculator of a trade (off, prices to confirm) and pairs it with the price list. */
export async function setUpCalculator(fd: FormData) {
  const user = await requireUser();
  const trade = tradeOf(fd);
  if (!trade) redirect("/app/kalkulator");
  await ensureCalculator(user, trade);
  revalidatePath("/app/kalkulator");
  revalidatePath("/app/arlista");
  redirect(page(trade));
}

const price = z.number().refine(Number.isFinite).min(0).max(100_000_000);

/**
 * Saves the calculator items' prices into the price list (there is only one price list) and, with
 * the "Ezek az én áraim" button, records the confirmation.
 */
export async function saveCalculatorPrices(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const trade = tradeOf(fd);
  if (!trade) return { message: "Ismeretlen szakma." };
  const calc = await db.calculator.findUnique({ where: { userId_trade: { userId: user.id, trade } } });
  if (!calc) return { message: "Előbb állítsd be a kalkulátort." };
  const items = await loadCalculatorItems(calc.id);

  const errors: Record<string, string> = {};
  const updates: { id: string; materialPrice: number; laborPrice: number }[] = [];
  const seen = new Set<string>();
  for (const r of items) {
    if (!r.item || seen.has(r.item.id)) continue;
    seen.add(r.item.id);
    const read = (k: string) => {
      const v = str(fd, `${k}_${r.item!.id}`);
      return v === "" ? 0 : parseHuNumber(v);
    };
    const m = price.safeParse(read("m"));
    const l = price.safeParse(read("l"));
    if (!m.success || !l.success) {
      errors[r.item.id] = "Adj meg egy 0 vagy nagyobb számot.";
      continue;
    }
    updates.push({ id: r.item.id, materialPrice: Math.round(m.data), laborPrice: Math.round(l.data) });
  }
  if (Object.keys(errors).length) return { message: "Javítsd a hibás árakat.", errors };

  for (const u of updates)
    await db.catalogItem.updateMany({
      where: { id: u.id, userId: user.id },
      data: { materialPrice: u.materialPrice, laborPrice: u.laborPrice },
    });

  const confirm = str(fd, "confirm") === "1";
  if (confirm) {
    if (calculatorHealth(trade, items).missing.length)
      return { message: "Hiányzó tételek miatt nem hagyható jóvá. Előbb állítsd vissza őket." };
    await db.calculator.updateMany({ where: { id: calc.id, userId: user.id }, data: { pricesConfirmedAt: new Date() } });
  }
  revalidatePath("/app/kalkulator");
  revalidatePath("/app/arlista");
  return {
    ok: true,
    message: confirm ? "Jóváhagytad az árakat. Most már bekapcsolhatod a kalkulátort." : "Árak mentve az árlistádba.",
  };
}

/** Switches the public link on or off. On only when the prices are confirmed and nothing is missing. */
export async function setCalculatorEnabled(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const trade = tradeOf(fd);
  if (!trade) return { message: "Ismeretlen szakma." };
  const on = str(fd, "on") === "1";
  const calc = await db.calculator.findUnique({ where: { userId_trade: { userId: user.id, trade } } });
  if (!calc) return { message: "Előbb állítsd be a kalkulátort." };
  if (on) {
    const items = await loadCalculatorItems(calc.id);
    const status = publicStatus({ ...calc, enabled: true }, items, user);
    if (status === "UNCONFIRMED") return { message: "Előbb nézd át és hagyd jóvá az árakat („Ezek az én áraim”)." };
    if (status === "BROKEN") return { message: "Hiányzó tételek miatt nem kapcsolható be. Állítsd vissza őket." };
    if (status === "PLAN")
      return { message: "A kalkulátor a Kalkulátor csomag része. Válts csomagot az Előfizetés oldalon." };
  }
  await db.calculator.updateMany({ where: { id: calc.id, userId: user.id }, data: { enabled: on } });
  revalidatePath("/app/kalkulator");
  return { ok: true, message: on ? "A kalkulátor bekapcsolva, a link működik." : "A kalkulátor kikapcsolva, a link szünetel." };
}

/** Re-adds deleted items (with starting prices, so the prices must be confirmed again). */
export async function repairCalculator(fd: FormData) {
  const user = await requireUser();
  const trade = tradeOf(fd);
  if (!trade) redirect("/app/kalkulator");
  const calc = await db.calculator.findUnique({ where: { userId_trade: { userId: user.id, trade } } });
  if (calc) await pairCalculatorItems(user.id, calc.id, trade);
  revalidatePath("/app/kalkulator");
  revalidatePath("/app/arlista");
  redirect(page(trade));
}
