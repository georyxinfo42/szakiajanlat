export const TRADES = [
  { id: "burkolo", label: "Burkoló" },
  { id: "festo", label: "Festő, mázoló" },
  { id: "villanyszerelo", label: "Villanyszerelő" },
  { id: "vizszerelo", label: "Víz-, gáz-, fűtésszerelő" },
  { id: "gipszkartonos", label: "Gipszkartonos, szárazépítő" },
  { id: "komuves", label: "Kőműves" },
  { id: "autoszerelo", label: "Autószerelő" },
  { id: "tetofedo", label: "Tetőfedő" },
  { id: "acs", label: "Ács" },
  { id: "kertesz", label: "Kertész, kertépítő" },
  { id: "klimaszerelo", label: "Klímaszerelő" },
] as const;

export type TradeId = (typeof TRADES)[number]["id"];

export const TRADE_IDS = TRADES.map((t) => t.id) as [TradeId, ...TradeId[]];

export function tradeLabel(id: string): string {
  return TRADES.find((t) => t.id === id)?.label ?? id;
}

export function isTradeId(id: string): id is TradeId {
  return TRADES.some((t) => t.id === id);
}
