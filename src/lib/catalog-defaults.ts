import type { TradeId } from "./trades";
import acs from "@/data/catalog/acs.json";
import autoszerelo from "@/data/catalog/autoszerelo.json";
import burkolo from "@/data/catalog/burkolo.json";
import festo from "@/data/catalog/festo.json";
import gipszkartonos from "@/data/catalog/gipszkartonos.json";
import kertesz from "@/data/catalog/kertesz.json";
import klimaszerelo from "@/data/catalog/klimaszerelo.json";
import komuves from "@/data/catalog/komuves.json";
import tetofedo from "@/data/catalog/tetofedo.json";
import villanyszerelo from "@/data/catalog/villanyszerelo.json";
import vizszerelo from "@/data/catalog/vizszerelo.json";

export type DefaultItem = {
  name: string;
  unit: string;
  /** material unit price, Ft (net) */
  material: number;
  /** labor unit price, Ft (net) */
  labor: number;
  /** lower-case word stems the dictation parser matches on */
  keywords: string[];
  /** group in the price list, e.g. "Bontás", "Anyagok" */
  category: string;
};

export { UNITS } from "./units";

type CatalogFile = {
  trade: string;
  categories: { name: string; items: Omit<DefaultItem, "category">[] }[];
};

function flatten(file: CatalogFile): DefaultItem[] {
  return file.categories.flatMap((c) =>
    c.items.map((it) => ({ ...it, category: c.name })),
  );
}

/**
 * Typical Hungarian net prices (2026, indicative), one JSON file per trade in src/data/catalog.
 * Tradespeople override them with their own.
 */
export const DEFAULT_CATALOG: Record<TradeId, DefaultItem[]> = {
  burkolo: flatten(burkolo),
  festo: flatten(festo),
  villanyszerelo: flatten(villanyszerelo),
  vizszerelo: flatten(vizszerelo),
  gipszkartonos: flatten(gipszkartonos),
  komuves: flatten(komuves),
  autoszerelo: flatten(autoszerelo),
  tetofedo: flatten(tetofedo),
  acs: flatten(acs),
  kertesz: flatten(kertesz),
  klimaszerelo: flatten(klimaszerelo),
};

/** Price-list group of an item: the default catalog's category, or "Saját tételek" for own items. */
export function defaultCategory(trade: string, name: string): string {
  const key = name.trim().toLowerCase();
  return (
    DEFAULT_CATALOG[trade as TradeId]?.find((d) => d.name.toLowerCase() === key)
      ?.category ?? ""
  );
}
