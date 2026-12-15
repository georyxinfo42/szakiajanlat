import type { TradeId } from "../trades";

/** Answers are plain strings: an option id, or a number as text for sliders. */
export type Answers = Record<string, string>;

export type Question = {
  id: string;
  label: string;
  /** shown only when this returns true (default: always) */
  show?: (a: Answers) => boolean;
} & (
  | { kind: "choice"; options: [id: string, label: string][] }
  | { kind: "range"; min: number; max: number; step: number; unit: string }
);

/** [item key, smallest, largest, typical quantity]. The typical one goes on the quote draft. */
export type Line = [key: string, min: number, max: number, typ: number];

/** key -> exact catalog item name. `add` = not in DEFAULT_CATALOG yet: [name, unit, material, labor]. */
export type ItemRef = string | { add: [name: string, unit: string, material: number, labor: number] };

export type CalculatorTemplate = {
  heading: string;
  quoteTitle: string;
  /** what the price covers, shown under the price */
  includes: string;
  items: Record<string, ItemRef>;
  questions: Question[];
  defaults: Answers;
  /** extra text fields on the contact form */
  extraFields?: { id: string; label: string; required: boolean }[];
  lines: (a: Answers) => Line[];
};

const DK = "Nem tudom";
const YNX: [string, string][] = [["n", "Nem"], ["i", "Igen"], ["x", DK]];
const YN: [string, string][] = [["n", "Nem"], ["i", "Igen"]];
const choice = (id: string, label: string, options: [string, string][], show?: Question["show"]): Question => ({ id, label, kind: "choice", options, show });
const range = (id: string, label: string, min: number, max: number, step: number, unit: string, show?: Question["show"]): Question => ({ id, label, kind: "range", min, max, step, unit, show });
const one = (key: string, q = 1): Line => [key, q, q, q];
/** yes -> [min,max]; don't know -> [0,max] and left off the draft; no -> nothing */
const maybe = (v: string, key: string, min: number, max: number): Line[] =>
  v === "i" ? [[key, min, max, (min + max) / 2]] : v === "x" ? [[key, 0, max, 0]] : [];
const is = (id: string, ...v: string[]) => (a: Answers) => v.includes(a[id]);

export const TEMPLATES: Record<TradeId, CalculatorTemplate> = {
  klimaszerelo: {
    heading: "Mennyibe kerül a klíma?",
    quoteTitle: "Klímaszerelés",
    includes: "Anyaggal és munkadíjjal",
    items: {
      k25: { add: ["Klíma készülék (2,5 kW)", "db", 250000, 0] },
      k35: "Klíma készülék (3,5 kW)",
      k50: { add: ["Klíma készülék (5 kW)", "db", 390000, 0] },
      inst: "Split klíma telepítése (3,5 kW)",
      pipe: "Rézcső szerelés szigeteléssel",
      drain: "Kondenzvíz-elvezetés",
      bracket: "Fali konzol kültéri egységhez",
      drill: "Falátfúrás",
      drillC: { add: ["Falátfúrás betonfalban", "db", 0, 14000] },
      height: { add: ["Magasban végzett munka", "alkalom", 0, 45000] },
      clean: "Klíma tisztítása, fertőtlenítése",
    },
    questions: [
      choice("w", "Mire van szüksége?", [["u", "Új klímára, felszereléssel"], ["t", "Klímatisztításra"]]),
      choice("n", "Hány beltéri egységről van szó?", [["1", "1"], ["2", "2"], ["3", "3"]]),
      choice("m", "Mekkora egy helyiség?", [["k25", "25 m² alatt"], ["k35", "25-40 m²"], ["k50", "40 m² fölött"]], is("w", "u")),
      choice("h", "Hová kerülhet a kültéri egység?", [["e", "Erkélyre, teraszra"], ["f", "Falra, létráról elérhető"], ["g", "Falra, magasabbra"]], is("w", "u")),
      choice("t", "Milyen messze lesz a beltéritől?", [["r", "3 m-ig"], ["k", "3-6 m"], ["x", DK]], is("w", "u")),
      choice("f", "Milyen a fal?", [["t", "Tégla"], ["b", "Beton, panel"], ["x", DK]], is("w", "u")),
    ],
    defaults: { w: "u", n: "1", m: "k35", h: "f", t: "x", f: "t" },
    lines: (a) => {
      const n = +a.n;
      if (a.w === "t") return [one("clean", n)];
      const [p, q, r] = { r: [1.5, 3, 2.5], k: [3, 6, 4.5], x: [2, 7, 4] }[a.t]!;
      const L: Line[] = [one(a.m, n), one("inst", n), ["pipe", n * p, n * q, n * r], ["drain", n * p, n * q, n * r]];
      if (a.h !== "e") L.push(one("bracket", n));
      if (a.h === "g") L.push(one("height"));
      if (a.f === "t") L.push(one("drill", n));
      else if (a.f === "b") L.push(one("drillC", n));
      else L.push(["drill", n, 0, n], ["drillC", 0, n, 0]);
      return L;
    },
  },

  festo: {
    heading: "Mennyibe kerül a festés?",
    quoteTitle: "Lakásfestés",
    includes: "Anyaggal és munkadíjjal",
    items: {
      paint: "Festés (2 réteg, glettelés nélkül)",
      skim: "Glettelés + festés (2 réteg)",
      paper: "Tapéta eltávolítása",
      cover: "Takarás, fóliázás",
      door: "Ajtó mázolása",
    },
    questions: [
      range("m", "Mekkora a festendő lakás vagy szoba alapterülete?", 10, 150, 5, "m²"),
      choice("a", "Milyenek a falak?", [["j", "Jók, elég átfesteni"], ["g", "Glettelni kell"], ["x", DK]]),
      choice("t", "Van tapéta a falon?", YN),
      choice("b", "Bútorozott?", YN),
      choice("d", "Ajtót is mázoljunk?", [["n", "Nem"], ["a", "1-3 ajtót"], ["b", "4-6 ajtót"]]),
    ],
    defaults: { m: "50", a: "g", t: "n", b: "i", d: "n" },
    lines: (a) => {
      const m = +a.m, p = m * 3.2, q = m * 3.8, r = m * 3.5; // wall + ceiling area from floor area
      const L: Line[] = a.a === "j" ? [["paint", p, q, r]] : a.a === "g" ? [["skim", p, q, r]] : [["paint", p, 0, 0], ["skim", 0, q, r]];
      if (a.t === "i") L.push(["paper", m * 2.2, m * 2.8, m * 2.5]);
      if (a.b === "i") L.push(one("cover", m));
      if (a.d === "a") L.push(["door", 1, 3, 2]);
      if (a.d === "b") L.push(["door", 4, 6, 5]);
      return L;
    },
  },

  burkolo: {
    heading: "Mennyibe kerül a burkolás?",
    quoteTitle: "Burkolás",
    includes: "Ragasztóval és munkadíjjal, csempe nélkül",
    items: {
      floor: "Hidegburkolás (padló)",
      wall: "Falburkolás (csempézés)",
      large: "Nagylapos burkolás (60×120 felett)",
      glue: "Csemperagasztó",
      grout: "Fugázás",
      seal: "Vízszigetelés (kenhető)",
      strip: "Régi burkolat bontása",
      level: "Aljzatkiegyenlítés",
    },
    questions: [
      choice("w", "Mit burkolna?", [["f", "Teljes fürdőszobát"], ["p", "Csak padlót"]]),
      range("m", "Mekkora az alapterület?", 2, 40, 1, "m²"),
      choice("l", "Milyen lapot választana?", [["n", "Normál méretűt"], ["g", "Nagylapot"], ["x", DK]]),
      choice("b", "Le kell verni a régi burkolatot?", YNX),
      choice("k", "Ki kell egyenlíteni az aljzatot?", YNX),
    ],
    defaults: { w: "f", m: "5", l: "n", b: "i", k: "x" },
    lines: (a) => {
      const m = +a.m, bath = a.w === "f";
      const w = (h: number) => (bath ? 4.1 * Math.sqrt(m) * h - 1.6 : 0); // wall area: perimeter × height − door
      const [p, q, r] = [w(2.1), w(2.6), w(2.35)];
      const normal = a.l !== "g", large = a.l !== "n", L: Line[] = [];
      if (normal) {
        L.push(["floor", m, large ? 0 : m, m]);
        if (bath) L.push(["wall", p, large ? 0 : q, r]);
      }
      if (large) L.push(["large", normal ? 0 : m + p, m + q, normal ? 0 : m + r]);
      L.push(["glue", m + p, m + q, m + r], ["grout", m + p, m + q, m + r]);
      if (bath) L.push(["seal", m + 4, m + 6, m + 5]);
      return [...L, ...maybe(a.b, "strip", m + p, m + q), ...maybe(a.k, "level", m, m)];
    },
  },

  villanyszerelo: {
    heading: "Mennyibe kerül a villanyszerelés?",
    quoteTitle: "Villanyszerelés",
    includes: "Szerelési anyaggal és munkadíjjal, lámpatest nélkül",
    items: {
      socket: "Konnektor kiépítése",
      sw: "Kapcsoló kiépítése",
      lamp: "Lámpa felszerelése",
      chase: "Falhoronyvésés + csövezés",
      cable: "Kábelezés (3×2,5 mm²)",
      board: "Elosztószekrény cseréje",
      rcd: "Fi-relé beépítése",
      test: "Érintésvédelmi mérés",
      trip: "Kiszállás",
    },
    questions: [
      range("k", "Hány új konnektor kell?", 0, 20, 1, "db"),
      range("s", "Hány új kapcsoló kell?", 0, 15, 1, "db"),
      range("l", "Hány lámpát kell felszerelni?", 0, 15, 1, "db"),
      choice("v", "Kell új vezetéket húzni a falban?", YNX, (a) => +a.k + +a.s > 0),
      choice("b", "Cserélni kell a biztosítéktáblát?", YNX),
    ],
    defaults: { k: "4", s: "2", l: "2", v: "i", b: "n" },
    lines: (a) => {
      const points = +a.k + +a.s;
      const L: Line[] = [one("trip")];
      if (+a.k) L.push(one("socket", +a.k));
      if (+a.s) L.push(one("sw", +a.s));
      if (+a.l) L.push(one("lamp", +a.l));
      if (points) L.push(...maybe(a.v, "chase", points * 2, points * 4), ...maybe(a.v, "cable", points * 3, points * 6));
      return [...L, ...maybe(a.b, "board", 1, 1), ...maybe(a.b, "rcd", 1, 1), ...maybe(a.b, "test", 1, 1)];
    },
  },

  vizszerelo: {
    heading: "Mennyibe kerül a vízszerelés?",
    quoteTitle: "Vízszerelés",
    includes: "Munkadíjjal, a szerelvény ára nélkül",
    items: {
      tap: "Csaptelep cseréje",
      wc: "WC cseréje",
      sink: "Mosdó felszerelése",
      shower: "Zuhanytálca beépítése",
      bath: "Fürdőkád beépítése",
      radiator: "Radiátor cseréje",
      boiler: "Bojler cseréje",
      clog: "Duguláselhárítás",
      water: "Vízvezeték kiépítése (ötrétegű cső)",
      waste: "Lefolyó kiépítése (KG/PVC)",
      trip: "Kiszállás",
    },
    questions: [
      choice("w", "Miben segíthetünk?", [["tap", "Csaptelep"], ["wc", "WC"], ["sink", "Mosdó"], ["shower", "Zuhanytálca"], ["bath", "Kád"], ["radiator", "Radiátor"], ["boiler", "Bojler"], ["clog", "Dugulás"]]),
      choice("n", "Hány darabról van szó?", [["1", "1"], ["2", "2"], ["3", "3"]], (a) => a.w !== "clog"),
      choice("v", "Kell új csövet is kiépíteni?", YNX, (a) => a.w !== "clog"),
    ],
    defaults: { w: "wc", n: "1", v: "n" },
    lines: (a) => {
      if (a.w === "clog") return [one("trip"), one("clog")];
      const n = +a.n, L: Line[] = [one("trip"), one(a.w, n), ...maybe(a.v, "water", 2 * n, 5 * n)];
      return a.w === "radiator" ? L : [...L, ...maybe(a.v, "waste", n, 3 * n)];
    },
  },

  gipszkartonos: {
    heading: "Mennyibe kerül a gipszkartonozás?",
    quoteTitle: "Gipszkarton szerelés",
    includes: "Anyaggal és munkadíjjal, festés nélkül",
    items: {
      ceiling: "Gipszkarton álmennyezet",
      wall: "Gipszkarton válaszfal (dupla borítás)",
      lining: "Gipszkarton előtétfal",
      attic: "Tetőtér-beépítés borítása",
      wool: "Szigetelés (kőzetgyapot) a falba",
      joint: "Hézagolás, glettelés",
      spot: "Spot lámpa kivágása",
    },
    questions: [
      choice("w", "Mit építtetne?", [["ceiling", "Álmennyezetet"], ["wall", "Válaszfalat"], ["lining", "Előtétfalat"], ["attic", "Tetőtér-borítást"]]),
      range("m", "Mekkora a felület?", 5, 150, 5, "m²"),
      choice("s", "Kell bele szigetelés?", YNX),
      choice("p", "Lesz benne spotlámpa?", [["n", "Nem"], ["a", "4-8 db"], ["b", "9-16 db"]], is("w", "ceiling")),
    ],
    defaults: { w: "ceiling", m: "20", s: "n", p: "n" },
    lines: (a) => {
      const m = +a.m, sides = a.w === "wall" ? 2 : 1;
      const L: Line[] = [[a.w, m, m * 1.1, m], ["joint", m * sides, m * sides * 1.1, m * sides], ...maybe(a.s, "wool", m, m * 1.05)];
      if (a.w === "ceiling" && a.p === "a") L.push(["spot", 4, 8, 6]);
      if (a.w === "ceiling" && a.p === "b") L.push(["spot", 9, 16, 12]);
      return L;
    },
  },

  komuves: {
    heading: "Mennyibe kerül a kőművesmunka?",
    quoteTitle: "Kőművesmunka",
    includes: "Anyaggal és munkadíjjal",
    items: {
      brick: "Falazás (30-as tégla)",
      part: "Válaszfal falazása (10-es)",
      plaster: "Vakolás (gépi)",
      screed: "Aljzatbeton készítése",
      eps: "Homlokzati hőszigetelés (10 cm EPS)",
      demo: "Bontás",
      waste: "Sittszállítás",
    },
    questions: [
      choice("w", "Milyen munkáról van szó?", [["brick", "Falazás"], ["part", "Válaszfal"], ["plaster", "Vakolás"], ["screed", "Aljzatbeton"], ["eps", "Homlokzati szigetelés"]]),
      range("m", "Mekkora a felület?", 5, 300, 5, "m²"),
      choice("b", "Kell előtte bontani?", YNX),
    ],
    defaults: { w: "plaster", m: "60", b: "n" },
    lines: (a) => {
      const m = +a.m, loads = Math.max(1, Math.ceil((m * 0.08) / 5));
      return [[a.w, m, m * 1.1, m], ...maybe(a.b, "demo", m * 0.04, m * 0.08), ...maybe(a.b, "waste", 1, loads)];
    },
  },

  autoszerelo: {
    heading: "Mennyibe kerül az autójavítás?",
    quoteTitle: "Autójavítás",
    includes: "Munkadíjjal, alkatrész ára nélkül",
    items: {
      oil: "Olajcsere (szűrővel)",
      pads: "Fékbetét csere (tengelyenként)",
      discs: "Féktárcsa csere (tengelyenként)",
      timing: "Vezérlés csere",
      shocks: "Lengéscsillapító csere (tengelyenként)",
      diag: "Diagnosztika (hibakód-olvasás)",
      align: "Futómű-beállítás",
      tyres: "Gumicsere (4 kerék, centírozással)",
      ac: "Klímatöltés",
      mot: "Műszaki vizsgára felkészítés",
    },
    questions: [
      choice("w", "Mire van szüksége?", [["oil", "Olajcsere"], ["pads", "Fékbetét"], ["discs", "Féktárcsa és betét"], ["timing", "Vezérlés"], ["shocks", "Lengéscsillapító"], ["tyres", "Gumicsere"], ["align", "Futómű-beállítás"], ["ac", "Klímatöltés"], ["mot", "Műszaki vizsga"], ["diag", "Nem tudom, mi a baja"]]),
      choice("t", "Melyik tengelyen?", [["1", "Csak elöl vagy hátul"], ["2", "Elöl és hátul is"], ["x", DK]], is("w", "pads", "discs", "shocks")),
      choice("c", "Mekkora az autó?", [["k", "Kis- vagy középkategória"], ["n", "SUV, egyterű, furgon"]], is("w", "oil", "pads", "discs", "shocks", "timing")),
    ],
    defaults: { w: "pads", t: "1", c: "k" },
    extraFields: [
      { id: "auto", label: "Autó típusa, évjárata", required: true },
      { id: "rendszam", label: "Rendszám", required: false },
    ],
    lines: (a) => {
      const hours: Record<string, [number, number]> = { oil: [0.5, 1], pads: [1, 1.5], discs: [1.5, 2.5], shocks: [1.5, 3], timing: [3, 6] };
      const h = hours[a.w];
      if (!h) return [one(a.w)];
      const axle = ["pads", "discs", "shocks"].includes(a.w) ? ({ "1": [1, 1], "2": [2, 2], x: [1, 2] }[a.t] as [number, number]) : [1, 1];
      const big = a.c === "n" ? 1.3 : 1;
      const lo = h[0] * axle[0] * big, hi = h[1] * axle[1] * big;
      return [[a.w, lo, hi, (lo + hi) / 2]];
    },
  },

  tetofedo: {
    heading: "Mennyibe kerül a tetőfedés?",
    quoteTitle: "Tetőfedés",
    includes: "Anyaggal és munkadíjjal",
    items: {
      tile: "Cserépfedés (betoncserép)",
      batten: "Lécezés, ellenlécezés",
      foil: "Tetőfólia elhelyezése",
      strip: "Régi tetőfedés bontása",
      gutter: "Ereszcsatorna szerelése",
      down: "Lefolyócső szerelése",
      flash: "Kémény körüli bádogozás",
    },
    questions: [
      choice("w", "Mire van szüksége?", [["c", "Régi tető cseréjére"], ["u", "Új tető fedésére"], ["e", "Csak ereszcsatornára"]]),
      range("m", "Mekkora a ház alapterülete?", 40, 300, 10, "m²"),
      choice("d", "Milyen meredek a tető?", [["l", "Enyhe lejtésű"], ["m", "Meredek"], ["x", DK]], is("w", "c", "u")),
      choice("g", "Új ereszcsatorna is kell?", YNX, is("w", "c", "u")),
      choice("k", "Hány kémény van?", [["0", "Nincs"], ["1", "1"], ["2", "2"]], is("w", "c", "u")),
    ],
    defaults: { w: "c", m: "100", d: "m", g: "i", k: "1" },
    lines: (a) => {
      const m = +a.m, eaves: [number, number] = [Math.sqrt(m) * 2, Math.sqrt(m) * 2.8];
      const g = a.w === "e" ? "i" : a.g;
      const gutter = [...maybe(g, "gutter", ...eaves), ...maybe(g, "down", 6, 14)];
      if (a.w === "e") return gutter;
      const [p, q] = { l: [1.1, 1.25], m: [1.3, 1.5], x: [1.1, 1.5] }[a.d]!;
      const s = (key: string): Line => [key, m * p, m * q, (m * (p + q)) / 2];
      const L = [s("tile"), s("batten"), s("foil"), ...gutter];
      if (a.w === "c") L.push(s("strip"));
      if (+a.k) L.push(one("flash", +a.k));
      return L;
    },
  },

  acs: {
    heading: "Mennyibe kerül az ácsmunka?",
    quoteTitle: "Ácsmunka",
    includes: "Faanyaggal és munkadíjjal",
    items: {
      roof: "Tetőszerkezet ácsolása",
      canopy: "Fa előtető / terasztető",
      deck: "Fa teraszburkolat",
      fence: "Kerítés (fa) építése",
      treat: "Faanyagvédelem (lekenés)",
    },
    questions: [
      choice("w", "Mit építtetne?", [["canopy", "Terasztetőt, előtetőt"], ["deck", "Fa teraszt"], ["fence", "Fakerítést"], ["roof", "Tetőszerkezetet"]]),
      range("m", "Mekkora az alapterület?", 5, 200, 5, "m²", (a) => a.w !== "fence"),
      range("f", "Milyen hosszú a kerítés?", 5, 100, 5, "fm", is("w", "fence")),
      choice("v", "Kérne felületkezelést is?", YN),
    ],
    defaults: { w: "canopy", m: "20", f: "20", v: "i" },
    lines: (a) => {
      const m = a.w === "fence" ? +a.f : +a.m;
      const [p, q] = a.w === "roof" ? [1.2, 1.45] : [1, 1.1];
      const coat = a.w === "fence" ? m * 1.5 : m * p; // fence: about 1.5 m high
      return [[a.w, m * p, m * q, (m * (p + q)) / 2], ...maybe(a.v, "treat", coat, coat * 1.2)];
    },
  },

  kertesz: {
    heading: "Mennyibe kerül a kertépítés?",
    quoteTitle: "Kertészeti munka",
    includes: "Anyaggal és munkadíjjal",
    items: {
      mow: "Fűnyírás",
      turf: "Gyepszőnyeg telepítése",
      seed: "Fűmagvetés talajelőkészítéssel",
      hedge: "Sövénynyírás",
      paving: "Térkövezés",
      water: "Automata öntözőrendszer",
      waste: "Zöldhulladék elszállítása",
      trip: { add: ["Kiszállás", "alkalom", 0, 8000] },
    },
    questions: [
      choice("w", "Mire van szüksége?", [["mow", "Fűnyírás"], ["hedge", "Sövénynyírás"], ["turf", "Gyepszőnyeg"], ["seed", "Füvesítés magról"], ["water", "Öntözőrendszer"], ["paving", "Térkövezés"]]),
      range("m", "Mekkora a terület?", 10, 1000, 10, "m²", (a) => a.w !== "hedge"),
      range("f", "Milyen hosszú a sövény?", 5, 100, 5, "fm", is("w", "hedge")),
      choice("z", "Elszállítsuk a zöldhulladékot?", YN, is("w", "mow", "hedge", "turf", "seed")),
    ],
    defaults: { w: "turf", m: "100", f: "20", z: "n" },
    lines: (a) => {
      const m = a.w === "hedge" ? +a.f : +a.m;
      const L: Line[] = [one("trip"), [a.w, m, m * 1.1, m]];
      return ["water", "paving"].includes(a.w) ? L : [...L, ...maybe(a.z, "waste", 1, m > 300 ? 2 : 1)];
    },
  },
};

export type PriceOf = (key: string) => number; // net material + labor unit price in Ft

const stepFor = (v: number) => (v < 50_000 ? 1_000 : v < 200_000 ? 5_000 : 10_000);

/** Gross price band in whole Ft. vatRate: 27, 0 (AAM) or the user's own rate. */
export function estimate(t: CalculatorTemplate, a: Answers, price: PriceOf, vatRate: number) {
  const L = t.lines(a);
  const sum = (i: 1 | 2) => L.reduce((s, l) => s + l[i] * price(l[0]), 0) * (1 + vatRate / 100);
  const [lo, hi] = [sum(1), sum(2)].sort((x, y) => x - y);
  return {
    min: Math.floor(lo / stepFor(lo) + 1e-9) * stepFor(lo),
    max: Math.ceil(hi / stepFor(hi) - 1e-9) * stepFor(hi),
    draft: L.filter((l) => l[3] > 0).map(([key, , , typ]) => ({ key, quantity: Math.round(typ * 10) / 10 })),
  };
}

/** Keeps only valid, visible answers; null when a visible question is missing or invalid. */
export function cleanAnswers(t: CalculatorTemplate, raw: Record<string, unknown>): Answers | null {
  const out: Answers = { ...t.defaults };
  for (const q of t.questions) {
    if (q.show && !q.show(out)) continue; // hidden: the default is kept and not used
    const v = raw[q.id];
    if (typeof v !== "string") return null;
    if (q.kind === "choice" ? !q.options.some(([id]) => id === v) : !(/^\d{1,4}$/.test(v) && +v >= q.min && +v <= q.max)) return null;
    out[q.id] = v;
  }
  return out;
}
