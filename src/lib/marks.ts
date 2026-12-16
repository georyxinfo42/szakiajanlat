/*
 * Marks: the same colour and icon stand for the same thing everywhere (prices, item picker, quote
 * lines, the landing page). Taken from FELULET-MINTA.html. `hue` is the OKLCH hue of the mark's
 * colour; null = the neutral grey mark.
 */

export type MarkIcon =
  | "tag" | "box" | "tr" | "ham" | "disc" | "car" | "eng" | "shi" | "sno" | "bolt" | "leaf" | "drop" | "fla"
  | "roof" | "fen" | "rol" | "spk" | "wr" | "grid";

export type Mark = { icon: MarkIcon; hue: number | null };

/** Group name → mark, for all 11 trades. The first match wins. */
const CAT: [RegExp, MarkIcon, number][] = [
  [/anyag|alkatr/i, "box", 75],
  [/kisz|elsz/i, "tr", 250],
  [/bont|elők/i, "ham", 45],
  [/fék/i, "disc", 25],
  [/futóm/i, "car", 255],
  [/motor/i, "eng", 310],
  [/vizsga|mérés|védelem/i, "shi", 155],
  [/klíma, gumi|telepít/i, "sno", 230],
  [/elektr|kiép/i, "bolt", 90],
  [/fű,|fák|kertép/i, "leaf", 140],
  [/öntöz|szanit|cső|csöv|dugul/i, "drop", 235],
  [/fűtés|^gáz/i, "fla", 35],
  [/tető|fedés|mennyez|bádog/i, "roof", 25],
  [/kerít|terasz/i, "fen", 60],
  [/fest|mázol|homlok|felület|vakol/i, "rol", 320],
  [/befej|fugáz/i, "spk", 290],
  [/jav|karban|szerel|felúj/i, "wr", 200],
  [/burk|fal|beton/i, "grid", 165],
];

/** The mark of a price-list group; own groups ("Saját tételek") get the plain tag. */
export function categoryMark(group: string): Mark {
  const r = CAT.find((x) => x[0].test(group));
  return r ? { icon: r[1], hue: r[2] } : { icon: "tag", hue: null };
}

/** Materials / parts group: shown under the second switch on the price list. */
export function isMaterialGroup(group: string): boolean {
  return /anyag|alkatr/i.test(group);
}

/** Each trade's mark (landing page tiles). */
export const TRADE_MARKS: Record<string, { label: string } & Mark> = {
  burkolo: { label: "Burkoló", icon: "grid", hue: 165 },
  festo: { label: "Festő", icon: "rol", hue: 320 },
  villanyszerelo: { label: "Villanyszerelő", icon: "bolt", hue: 90 },
  vizszerelo: { label: "Vízszerelő", icon: "drop", hue: 235 },
  gipszkartonos: { label: "Gipszkartonos", icon: "roof", hue: 25 },
  komuves: { label: "Kőműves", icon: "ham", hue: 45 },
  autoszerelo: { label: "Autószerelő", icon: "car", hue: 255 },
  tetofedo: { label: "Tetőfedő", icon: "roof", hue: 35 },
  acs: { label: "Ács", icon: "fen", hue: 60 },
  kertesz: { label: "Kertész", icon: "leaf", hue: 140 },
  klimaszerelo: { label: "Klímaszerelő", icon: "sno", hue: 230 },
};
