import type { TradeId } from "./trades";

export type DefaultItem = {
  name: string;
  unit: string;
  material: number;
  labor: number;
  keywords: string[];
};

// Filled in task 1.4
export const DEFAULT_CATALOG: Partial<Record<TradeId, DefaultItem[]>> = {};
