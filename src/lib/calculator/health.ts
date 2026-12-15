import type { TradeId } from "../trades";
import { TEMPLATES } from "./templates";

export type CalcItemRow = {
  key: string;
  item: {
    id: string;
    name: string;
    unit: string;
    materialPrice: number;
    laborPrice: number;
    active: boolean;
    category: string;
  } | null;
};

/** Template keys without a live price-list item (deleted or switched off): the calculator stops. */
export function calculatorHealth(trade: TradeId, items: CalcItemRow[]) {
  const t = TEMPLATES[trade];
  const missing = Object.keys(t.items).filter((key) => {
    const row = items.find((r) => r.key === key);
    return !row?.item || !row.item.active;
  });
  const missingNames = missing.map((key) => {
    const ref = t.items[key];
    return typeof ref === "string" ? ref : ref.add[0];
  });
  return { missing, missingNames };
}
