import { describe, it, expect } from "vitest";
import { parseRules } from "./rule-parser";
import { parseNumberWord, replaceNumberWords } from "./numbers";
import { DEFAULT_CATALOG } from "../catalog-defaults";
import type { CatalogEntry } from "./types";

function catalog(...trades: (keyof typeof DEFAULT_CATALOG)[]): CatalogEntry[] {
  return trades.flatMap((t) =>
    (DEFAULT_CATALOG[t] ?? []).map((d) => ({
      id: d.name,
      name: d.name,
      unit: d.unit,
      materialPrice: d.material,
      laborPrice: d.labor,
      keywords: d.keywords,
    })),
  );
}

const simplify = (text: string, cat: CatalogEntry[]) =>
  parseRules(text, cat).items.map((i) => [
    i.catalogItemId ?? `?${i.name}`,
    i.quantity,
    i.unit,
  ]);

describe("Hungarian number words", () => {
  it.each([
    ["egy", 1],
    ["kettő", 2],
    ["két", 2],
    ["tizenöt", 15],
    ["huszonöt", 25],
    ["harminckettő", 32],
    ["száz", 100],
    ["kétszázötven", 250],
    ["ezerkétszáz", 1200],
    ["fél", 0.5],
    ["másfél", 1.5],
  ])("%s -> %d", (w, n) => expect(parseNumberWord(w)).toBe(n));

  it("leaves normal words alone", () => {
    for (const w of [
      "egyedi",
      "hatalmas",
      "ötlet",
      "hétfő",
      "kettes",
      "nyolcas",
    ])
      expect(parseNumberWord(w)).toBeNull();
  });

  it("handles 'X és fél'", () => {
    expect(replaceNumberWords("két és fél óra")).toBe("2.5 óra");
  });
});

describe("rule-based parser – tradespeople (20+ sentences)", () => {
  const burk = catalog("burkolo");
  const fest = catalog("festo");
  const villany = catalog("villanyszerelo");
  const viz = catalog("vizszerelo");
  const gipsz = catalog("gipszkartonos");
  const komuves = catalog("komuves");
  const auto = catalog("autoszerelo");

  it("1. tiling with digits and m2", () => {
    expect(simplify("12 m2 padlóburkolás", burk)).toEqual([
      ["Hidegburkolás (padló)", 12, "m²"],
    ]);
  });

  it("2. tiling with number words and négyzetméter", () => {
    expect(simplify("huszonöt négyzetméter csempézés a falra", burk)).toEqual([
      ["Falburkolás (csempézés)", 25, "m²"],
    ]);
  });

  it("3. several jobs in one sentence", () => {
    expect(
      simplify(
        "Fürdőszoba: 8 m2 régi burkolat bontása, 8 m2 padló burkolás és 22 m2 falburkolás",
        burk,
      ),
    ).toEqual([
      ["Régi burkolat bontása", 8, "m²"],
      ["Hidegburkolás (padló)", 8, "m²"],
      ["Falburkolás (csempézés)", 22, "m²"],
    ]);
  });

  it("4. decimal comma", () => {
    expect(simplify("12,5 négyzetméter aljzatkiegyenlítés", burk)).toEqual([
      ["Aljzatkiegyenlítés", 12.5, "m²"],
    ]);
  });

  it("5. room dimensions 3x4 méteres", () => {
    expect(simplify("3x4 méteres konyha padló burkolás", burk)).toEqual([
      ["Hidegburkolás (padló)", 12, "m²"],
    ]);
  });

  it("6. folyóméter for lábazat", () => {
    expect(simplify("tizenhat folyóméter lábazat", burk)).toEqual([
      ["Lábazat burkolása", 16, "fm"],
    ]);
  });

  it("7. quantity after the job", () => {
    expect(simplify("vízszigetelés, 6 négyzetméter", burk)).toEqual([
      ["Vízszigetelés (kenhető)", 6, "m²"],
    ]);
  });

  it("8. painting: glettelés és festés is one item", () => {
    expect(
      simplify("A nappaliban 45 négyzetméter glettelés és festés", fest),
    ).toEqual([["Glettelés + festés (2 réteg)", 45, "m²"]]);
  });

  it("9. painting: ceiling and doors", () => {
    expect(
      simplify("30 m2 mennyezet festés meg 3 ajtó mázolása", fest),
    ).toEqual([
      ["Mennyezet festése", 30, "m²"],
      ["Ajtó mázolása", 3, "db"],
    ]);
  });

  it("10. painting: tapéta le, plusz festés", () => {
    expect(
      simplify(
        "20 m2 tapéta eltávolítása, plusz 20 négyzetméter kifestés",
        fest,
      ),
    ).toEqual([
      ["Tapéta eltávolítása", 20, "m²"],
      ["Festés (2 réteg, glettelés nélkül)", 20, "m²"],
    ]);
  });

  it("11. electrician: sockets and switches with number words", () => {
    expect(simplify("öt konnektor és két kapcsoló kiépítése", villany)).toEqual(
      [
        ["Konnektor kiépítése", 5, "db"],
        ["Kapcsoló kiépítése", 2, "db"],
      ],
    );
  });

  it("12. electrician: cabling in meters and fi relé", () => {
    expect(
      simplify(
        "40 méter kábelezés, egy fi relé beépítése, és érintésvédelmi mérés",
        villany,
      ),
    ).toEqual([
      ["Kábelezés (3×2,5 mm²)", 40, "fm"],
      ["Fi-relé beépítése", 1, "db"],
      ["Érintésvédelmi mérés", 1, "alkalom"],
    ]);
  });

  it("13. plumber: WC + csaptelep + kiszállás", () => {
    expect(simplify("WC csere, két csaptelep csere és kiszállás", viz)).toEqual(
      [
        ["WC cseréje", 1, "db"],
        ["Csaptelep cseréje", 2, "db"],
        ["Kiszállás", 1, "alkalom"],
      ],
    );
  });

  it("14. plumber: pipes in folyóméter", () => {
    expect(
      simplify("tizenkét folyóméter vízvezeték és 8 méter lefolyó", viz),
    ).toEqual([
      ["Vízvezeték kiépítése (ötrétegű cső)", 12, "fm"],
      ["Lefolyó kiépítése (KG/PVC)", 8, "fm"],
    ]);
  });

  it("15. drywall: álmennyezet + válaszfal", () => {
    expect(
      simplify("35 nm álmennyezet és 12 nm válaszfal gipszkartonból", gipsz),
    ).toEqual([
      ["Gipszkarton álmennyezet", 35, "m²"],
      ["Gipszkarton válaszfal (dupla borítás)", 12, "m²"],
    ]);
  });

  it("16. bricklayer: köbméter beton and vakolás", () => {
    expect(
      simplify("2 köbméter betonozás meg 60 négyzetméter vakolás", komuves),
    ).toEqual([
      ["Betonozás", 2, "m³"],
      ["Vakolás (gépi)", 60, "m²"],
    ]);
  });

  it("17. price override in forint", () => {
    const r = parseRules("20 m2 csempézés 11 000 forintért", burk).items;
    expect(r).toHaveLength(1);
    expect(r[0].laborUnitPrice).toBe(11000);
    expect(r[0].quantity).toBe(20);
  });

  it("18. unknown job with quantity becomes a custom line", () => {
    const r = parseRules("3 darab mosdószekrény összeszerelése", burk).items;
    expect(r).toHaveLength(1);
    expect(r[0].catalogItemId).toBeNull();
    expect(r[0].quantity).toBe(3);
    expect(r[0].unit).toBe("db");
  });

  it("19. chit-chat goes to unmatched, not items", () => {
    const r = parseRules("Jó napot, a lakás felújításáról lenne szó", burk);
    expect(r.items).toHaveLength(0);
  });

  it("20. typed without accents", () => {
    expect(simplify("15 m2 csempezes", burk)).toEqual([
      ["Falburkolás (csempézés)", 15, "m²"],
    ]);
  });

  it("21. car: olajcsere + fékbetét", () => {
    expect(
      simplify("Olajcsere szűrővel, és első fékbetét csere", auto),
    ).toEqual([
      ["Olajcsere (szűrővel)", 1, "óra"],
      ["Fékbetét csere (tengelyenként)", 1, "óra"],
    ]);
  });

  it("22. car: vezérlés csere 4 óra", () => {
    expect(simplify("vezérlés csere, négy óra munka", auto)).toEqual([
      ["Vezérlés csere", 4, "óra"],
    ]);
  });

  it("23. car: diagnosztika és két és fél óra szerelés", () => {
    expect(
      simplify("diagnosztika, aztán két és fél óra munkaóra", auto),
    ).toEqual([
      ["Diagnosztika (hibakód-olvasás)", 1, "alkalom"],
      ["Szerelési munkaóra", 2.5, "óra"],
    ]);
  });

  it("24. car: gumicsere és futómű beállítás", () => {
    expect(simplify("gumicsere meg futómű beállítás", auto)).toEqual([
      ["Gumicsere (4 kerék, centírozással)", 1, "alkalom"],
      ["Futómű-beállítás", 1, "alkalom"],
    ]);
  });

  it("25. car: 4 liter motorolaj and klímatöltés", () => {
    expect(simplify("4 liter motorolaj, klímatöltés", auto)).toEqual([
      ["Motorolaj", 4, "l"],
      ["Klímatöltés", 1, "alkalom"],
    ]);
  });

  it("26. car: lengéscsillapító hátul 2 óra", () => {
    expect(simplify("hátsó lengéscsillapító csere 2 óra", auto)).toEqual([
      ["Lengéscsillapító csere (tengelyenként)", 2, "óra"],
    ]);
  });

  it("27. car: műszaki vizsgára felkészítés és akkumulátor", () => {
    expect(
      simplify("műszaki vizsgára felkészítés, akkumulátor csere", auto),
    ).toEqual([
      ["Műszaki vizsgára felkészítés", 1, "alkalom"],
      ["Akkumulátor csere", 1, "db"],
    ]);
  });
});

describe("rule-based parser – display text", () => {
  it("keeps Hungarian accents in custom names and source text", () => {
    const r = parseRules("3 darab ablaktörlő lapát", []).items[0];
    expect(r.name).toBe("Ablaktörlő lapát");
    expect(r.sourceText).toContain("ablaktörlő");
  });
});

describe("rule-based parser – more trades and edge cases", () => {
  const teto = catalog("tetofedo");
  const acs = catalog("acs");
  const kert = catalog("kertesz");
  const klima = catalog("klimaszerelo");
  const burk = catalog("burkolo");

  it("28. roofer: cserépfedés + ereszcsatorna", () => {
    expect(
      simplify(
        "120 négyzetméter cserépfedés és 24 folyóméter ereszcsatorna",
        teto,
      ),
    ).toEqual([
      ["Cserépfedés (betoncserép)", 120, "m²"],
      ["Ereszcsatorna szerelése", 24, "fm"],
    ]);
  });

  it("29. roofer: two roof windows with number word", () => {
    expect(simplify("két tetőablak beépítése", teto)).toEqual([
      ["Tetőablak beépítése", 2, "db"],
    ]);
  });

  it("30. carpenter: terasz and kerítés", () => {
    expect(simplify("18 m2 fa terasz, plusz 30 méter kerítés", acs)).toEqual([
      ["Fa teraszburkolat", 18, "m²"],
      ["Kerítés (fa) építése", 30, "fm"],
    ]);
  });

  it("31. carpenter: zsindely with dimensions", () => {
    expect(simplify("5x6 méteres zsindelyfedés", acs)).toEqual([
      ["Zsindelyfedés", 30, "m²"],
    ]);
  });

  it("32. gardener: fűnyírás + sövény + elszállítás", () => {
    expect(
      simplify(
        "ezer négyzetméter fűnyírás, 40 fm sövénynyírás és zöldhulladék elszállítása",
        kert,
      ),
    ).toEqual([
      ["Fűnyírás", 1000, "m²"],
      ["Sövénynyírás", 40, "fm"],
      ["Zöldhulladék elszállítása", 1, "alkalom"],
    ]);
  });

  it("33. gardener: térkövezés without accents", () => {
    expect(simplify("25 m2 terkovezes", kert)).toEqual([
      ["Térkövezés", 25, "m²"],
    ]);
  });

  it("34. AC: split klíma + rézcső + konzol", () => {
    expect(
      simplify(
        "egy split klíma telepítése, 5 méter rézcső és fali konzol",
        klima,
      ),
    ).toEqual([
      ["Split klíma telepítése (3,5 kW)", 1, "db"],
      ["Rézcső szerelés szigeteléssel", 5, "fm"],
      ["Fali konzol kültéri egységhez", 1, "db"],
    ]);
  });

  it("35. AC: három klíma tisztítása", () => {
    expect(simplify("három klíma tisztítása", klima)).toEqual([
      ["Klíma tisztítása, fertőtlenítése", 3, "db"],
    ]);
  });

  it("36. 'másfél' as quantity", () => {
    expect(simplify("másfél négyzetméter vízszigetelés", burk)).toEqual([
      ["Vízszigetelés (kenhető)", 1.5, "m²"],
    ]);
  });

  it("37. empty and whitespace-only input gives nothing", () => {
    expect(parseRules("", burk).items).toEqual([]);
    expect(parseRules("   \n ", burk).items).toEqual([]);
  });

  it("38. empty catalog never throws", () => {
    expect(() => parseRules("12 m2 csempézés, öt konnektor", [])).not.toThrow();
  });

  it("never returns non-positive or non-finite quantities", () => {
    const texts = [
      "0 m2 csempézés",
      "-5 m2 padlóburkolás",
      "nulla darab konnektor",
      "1e400 m2 fugázás",
    ];
    for (const t of texts) {
      for (const item of parseRules(t, burk).items) {
        expect(Number.isFinite(item.quantity)).toBe(true);
        expect(item.quantity).toBeGreaterThan(0);
      }
    }
  });
});

// The bigger default catalog (src/data/catalog): typical dictated phrases find the new items.
describe("rule-based parser – bigger default catalog", () => {
  const all = (t: keyof typeof DEFAULT_CATALOG) => catalog(t);
  it.each([
    ["burkolo", "8 négyzetméter mozaik", "Mozaikburkolás", 8, "m²"],
    ["burkolo", "folyóka beépítése", "Folyóka beépítése", 1, "db"],
    [
      "burkolo",
      "3 méter szilikon csere a kád mellett",
      "Szilikon cseréje (kád, zuhany)",
      3,
      "fm",
    ],
    ["festo", "penészmentesítés 6 négyzetméter", "Penészmentesítés", 6, "m²"],
    ["festo", "2 ablak mázolása", "Ablak mázolása (kétszárnyú)", 2, "db"],
    ["festo", "10 liter falfesték", "Beltéri falfesték (diszperziós)", 10, "l"],
    ["villanyszerelo", "hibakeresés 2 óra", "Hibakeresés", 2, "óra"],
    [
      "villanyszerelo",
      "wallbox telepítés",
      "Elektromos autótöltő (wallbox) telepítése",
      1,
      "db",
    ],
    ["villanyszerelo", "6 méter led szalag", "LED szalag szerelése", 6, "fm"],
    ["vizszerelo", "szifon csere", "Szifon cseréje", 1, "db"],
    [
      "vizszerelo",
      "kazán éves karbantartás",
      "Kazán éves karbantartása",
      1,
      "alkalom",
    ],
    [
      "vizszerelo",
      "4 radiátor légtelenítés",
      "Radiátor légtelenítése",
      4,
      "db",
    ],
    [
      "gipszkartonos",
      "12 négyzetméter kazettás álmennyezet",
      "Kazettás (raszteres) álmennyezet",
      12,
      "m²",
    ],
    ["gipszkartonos", "revíziós ajtó", "Revíziós ajtó beépítése", 1, "db"],
    [
      "komuves",
      "ytong falazás 15 négyzetméter",
      "Falazás pórusbetonból (Ytong)",
      15,
      "m²",
    ],
    ["komuves", "zsaluzás 20 nm", "Zsaluzás", 20, "m²"],
    ["autoszerelo", "olajszűrő", "Olajszűrő", 1, "db"],
    ["autoszerelo", "4 darab gyújtógyertya", "Gyújtógyertya", 4, "db"],
    ["autoszerelo", "kuplung csere", "Kuplung cseréje", 1, "alkalom"],
    ["autoszerelo", "új akkumulátor", "Akkumulátor (60 Ah)", 1, "db"],
    ["autoszerelo", "gömbfej csere bal oldalon", "Gömbfej cseréje", 1, "db"],
    ["tetofedo", "hófogó 12 méter", "Hófogó elhelyezése", 12, "fm"],
    ["tetofedo", "3 törött cserép cseréje", "Törött cserép cseréje", 3, "db"],
    ["acs", "pergola 16 négyzetméter", "Pergola építése", 16, "m²"],
    ["acs", "lazúrozás 30 nm", "Lazúrozás (2 réteg)", 30, "m²"],
    ["kertesz", "tuskómarás 2 darab", "Tuskómarás", 2, "db"],
    [
      "kertesz",
      "öntözőrendszer téliesítése",
      "Öntözőrendszer téliesítése",
      1,
      "alkalom",
    ],
    [
      "klimaszerelo",
      "kondenzvíz szivattyú beépítése",
      "Kondenzvíz-szivattyú beépítése",
      1,
      "db",
    ],
    ["klimaszerelo", "klíma áthelyezése", "Klíma áthelyezése", 1, "db"],
  ] as const)("%s: %s", (trade, text, name, qty, unit) => {
    expect(simplify(text, all(trade))[0]).toEqual([name, qty, unit]);
  });
});
