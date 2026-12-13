import type { TradeId } from "./trades";

export type DefaultItem = {
  name: string;
  unit: string;
  /** material unit price, Ft (net) */
  material: number;
  /** labor unit price, Ft (net) */
  labor: number;
  /** lower-case word stems the dictation parser matches on */
  keywords: string[];
};

export const UNITS = ["m²", "fm", "db", "óra", "nap", "m³", "kg", "klt", "alkalom"] as const;

const i = (name: string, unit: string, material: number, labor: number, keywords: string[]): DefaultItem => ({
  name,
  unit,
  material,
  labor,
  keywords,
});

/** Typical Hungarian net prices (2026, indicative). Tradespeople override them with their own. */
export const DEFAULT_CATALOG: Partial<Record<TradeId, DefaultItem[]>> = {
  burkolo: [
    i("Hidegburkolás (padló)", "m²", 0, 9500, ["padló", "padlóburkol", "hidegburkol", "csempéz", "lapoz", "burkol"]),
    i("Falburkolás (csempézés)", "m²", 0, 10500, ["fal", "falburkol", "csempe", "csempéz"]),
    i("Nagylapos burkolás (60×120 felett)", "m²", 0, 14000, ["nagylap", "nagy lap", "120"]),
    i("Aljzatkiegyenlítés", "m²", 1200, 2500, ["aljzat", "kiegyenlít", "önterül"]),
    i("Vízszigetelés (kenhető)", "m²", 2200, 3000, ["szigetel", "kenhető", "vízszigetel"]),
    i("Régi burkolat bontása", "m²", 0, 3500, ["bont", "régi burkolat", "leverés"]),
    i("Fugázás", "m²", 600, 1500, ["fugáz", "fuga"]),
    i("Lábazat burkolása", "fm", 0, 2500, ["lábazat", "szegély"]),
    i("Élvédő / profil elhelyezése", "fm", 900, 1500, ["élvédő", "profil", "élzáró"]),
    i("Lépcsőburkolás", "fm", 0, 12000, ["lépcső"]),
    i("Csemperagasztó", "m²", 1500, 0, ["ragasztó", "csemperagasztó"]),
  ],
  festo: [
    i("Glettelés + festés (2 réteg)", "m²", 600, 2400, ["glett", "festés", "fest", "glettelés"]),
    i("Festés (2 réteg, glettelés nélkül)", "m²", 400, 1300, ["fest", "festés", "kifest", "tisztasági"]),
    i("Mennyezet festése", "m²", 450, 1600, ["mennyezet", "plafon"]),
    i("Tapéta eltávolítása", "m²", 0, 1200, ["tapéta le", "tapétabont", "tapéta eltávolít"]),
    i("Tapétázás", "m²", 0, 2800, ["tapéta", "tapétáz"]),
    i("Alapozás (mélyalapozó)", "m²", 250, 500, ["alapoz", "mélyalap"]),
    i("Ajtó mázolása", "db", 3500, 12000, ["ajtó", "mázol"]),
    i("Radiátor festése", "db", 2500, 9000, ["radiátor", "fűtőtest"]),
    i("Homlokzatfestés", "m²", 900, 2600, ["homlokzat", "külső fal"]),
    i("Takarás, fóliázás", "m²", 150, 300, ["takar", "fóliáz"]),
  ],
  villanyszerelo: [
    i("Konnektor kiépítése", "db", 2500, 9000, ["konnektor", "dugalj", "aljzat"]),
    i("Kapcsoló kiépítése", "db", 2200, 8000, ["kapcsoló"]),
    i("Lámpa felszerelése", "db", 0, 7000, ["lámpa", "világítás", "lámpatest"]),
    i("Falhoronyvésés + csövezés", "fm", 400, 2800, ["horony", "vésés", "csövez"]),
    i("Kábelezés (3×2,5 mm²)", "fm", 450, 900, ["kábel", "vezeték", "kábelez"]),
    i("Elosztószekrény cseréje", "db", 45000, 45000, ["elosztó", "kismegszakító", "biztosítéktábla", "szekrény"]),
    i("Fi-relé beépítése", "db", 14000, 8000, ["fi relé", "fi-relé", "áramvédő"]),
    i("Érintésvédelmi mérés", "alkalom", 0, 25000, ["mérés", "érintésvédelm", "jegyzőkönyv"]),
    i("Villanybojler bekötése", "db", 3000, 15000, ["bojler"]),
    i("Kiszállás", "alkalom", 0, 8000, ["kiszáll"]),
  ],
  vizszerelo: [
    i("Csaptelep cseréje", "db", 0, 9000, ["csaptelep", "csap"]),
    i("WC cseréje", "db", 0, 18000, ["wc", "vécé", "toalett"]),
    i("Mosdó felszerelése", "db", 0, 15000, ["mosdó", "kézmosó"]),
    i("Zuhanytálca beépítése", "db", 0, 25000, ["zuhanytálca", "zuhany"]),
    i("Fürdőkád beépítése", "db", 0, 30000, ["kád", "fürdőkád"]),
    i("Vízvezeték kiépítése (ötrétegű cső)", "fm", 1800, 4500, ["vízvezeték", "cső", "csövez", "ötrétegű"]),
    i("Lefolyó kiépítése (KG/PVC)", "fm", 1500, 4000, ["lefolyó", "csatorna", "kg cső"]),
    i("Radiátor cseréje", "db", 0, 22000, ["radiátor", "fűtőtest"]),
    i("Duguláselhárítás", "alkalom", 0, 18000, ["dugulás", "elduguló"]),
    i("Bojler cseréje", "db", 0, 25000, ["bojler", "vízmelegítő"]),
    i("Kiszállás", "alkalom", 0, 8000, ["kiszáll"]),
  ],
  gipszkartonos: [
    i("Gipszkarton álmennyezet", "m²", 4500, 6500, ["álmennyezet", "mennyezet", "plafon"]),
    i("Gipszkarton válaszfal (dupla borítás)", "m²", 7500, 8000, ["válaszfal", "fal", "gipszkarton fal"]),
    i("Gipszkarton előtétfal", "m²", 4000, 5500, ["előtétfal", "előtét"]),
    i("Tetőtér-beépítés borítása", "m²", 5500, 7500, ["tetőtér", "ferde"]),
    i("Szigetelés (kőzetgyapot) a falba", "m²", 2500, 1200, ["kőzetgyapot", "üveggyapot", "hangszigetel", "szigetel"]),
    i("Hézagolás, glettelés", "m²", 400, 1800, ["hézagol", "glett"]),
    i("Revíziós ajtó beépítése", "db", 9000, 6000, ["revízió"]),
    i("Spot lámpa kivágása", "db", 0, 1500, ["spot", "kivág"]),
  ],
  komuves: [
    i("Falazás (30-as tégla)", "m²", 9500, 9000, ["falaz", "tégla", "fal"]),
    i("Válaszfal falazása (10-es)", "m²", 5000, 6500, ["válaszfal"]),
    i("Vakolás (gépi)", "m²", 1800, 3500, ["vakol"]),
    i("Betonozás", "m³", 38000, 25000, ["beton", "betonoz", "alap"]),
    i("Aljzatbeton készítése", "m²", 3000, 3500, ["aljzatbeton", "esztrich", "aljzat"]),
    i("Bontás", "m³", 0, 18000, ["bont", "bontás"]),
    i("Homlokzati hőszigetelés (10 cm EPS)", "m²", 7500, 7500, ["hőszigetel", "dryvit", "homlokzat", "eps"]),
    i("Áthidaló beépítése", "db", 6000, 8000, ["áthidaló"]),
    i("Sittszállítás", "alkalom", 0, 35000, ["sitt", "konténer", "törmelék"]),
  ],
  autoszerelo: [
    i("Olajcsere (szűrővel)", "óra", 0, 15000, ["olajcser", "olaj", "olajszűrő"]),
    i("Motorolaj", "kg", 3500, 0, ["motorolaj"]),
    i("Fékbetét csere (tengelyenként)", "óra", 0, 15000, ["fékbetét", "betét", "fék"]),
    i("Féktárcsa csere (tengelyenként)", "óra", 0, 15000, ["féktárcsa", "tárcsa"]),
    i("Vezérlés csere", "óra", 0, 15000, ["vezérlés", "vezérműszíj", "szíj"]),
    i("Diagnosztika (hibakód-olvasás)", "alkalom", 0, 12000, ["diagnosztik", "hibakód", "bevizsgál"]),
    i("Futómű-beállítás", "alkalom", 0, 18000, ["futómű", "futómű-beáll", "kerékbeáll"]),
    i("Gumicsere (4 kerék, centírozással)", "alkalom", 0, 16000, ["gumicser", "kerékcser", "gumi", "centíroz"]),
    i("Klímatöltés", "alkalom", 6000, 12000, ["klíma", "klímatölt"]),
    i("Lengéscsillapító csere (tengelyenként)", "óra", 0, 15000, ["lengéscsillapító", "lengő"]),
    i("Akkumulátor csere", "db", 0, 5000, ["akkumulátor", "akku"]),
    i("Műszaki vizsgára felkészítés", "alkalom", 0, 20000, ["műszaki", "vizsga", "műszakiz"]),
    i("Szerelési munkaóra", "óra", 0, 15000, ["munkaóra", "óradíj"]),
  ],
  tetofedo: [
    i("Cserépfedés (betoncserép)", "m²", 4500, 5500, ["cserép", "fedés", "tetőfed"]),
    i("Lécezés, ellenlécezés", "m²", 1200, 1800, ["lécez", "léc"]),
    i("Tetőfólia elhelyezése", "m²", 900, 700, ["fólia", "páraáteresztő"]),
    i("Régi tetőfedés bontása", "m²", 0, 2500, ["bont", "régi tető"]),
    i("Ereszcsatorna szerelése", "fm", 4500, 3500, ["eresz", "csatorna", "ereszcsatorna"]),
    i("Lefolyócső szerelése", "fm", 4000, 3000, ["lefolyó", "lefolyócső"]),
    i("Tetőablak beépítése", "db", 0, 45000, ["tetőablak", "velux"]),
    i("Kémény körüli bádogozás", "db", 12000, 25000, ["kémény", "bádog"]),
  ],
  acs: [
    i("Tetőszerkezet ácsolása", "m²", 9000, 9500, ["tetőszerkezet", "ácsol", "szaruf"]),
    i("Fa előtető / terasztető", "m²", 18000, 15000, ["előtető", "terasztető", "pergola"]),
    i("Fa teraszburkolat", "m²", 14000, 9000, ["terasz", "deszka", "teraszburkolat"]),
    i("Gerenda csere", "fm", 6000, 8000, ["gerenda"]),
    i("Faanyagvédelem (lekenés)", "m²", 600, 900, ["faanyagvéd", "lekenés", "favéd"]),
    i("Kerítés (fa) építése", "fm", 9000, 7000, ["kerítés"]),
    i("Zsindelyfedés", "m²", 6500, 6000, ["zsindely"]),
  ],
  kertesz: [
    i("Fűnyírás", "m²", 0, 60, ["fűnyír", "fű", "kasz"]),
    i("Gyepszőnyeg telepítése", "m²", 1800, 1500, ["gyepszőnyeg", "gyep"]),
    i("Fűmagvetés talajelőkészítéssel", "m²", 300, 700, ["fűmag", "vetés", "magvet"]),
    i("Sövénynyírás", "fm", 0, 900, ["sövény"]),
    i("Fakivágás", "db", 0, 35000, ["fakivág", "kivág", "fa"]),
    i("Automata öntözőrendszer", "m²", 900, 900, ["öntöz", "locsoló"]),
    i("Térkövezés", "m²", 6500, 7500, ["térkő", "térköv", "járda"]),
    i("Zöldhulladék elszállítása", "alkalom", 0, 15000, ["zöldhulladék", "elszállít", "hulladék"]),
  ],
  klimaszerelo: [
    i("Split klíma telepítése (3,5 kW)", "db", 0, 65000, ["klíma", "split", "telepít", "felszerel"]),
    i("Klíma készülék (3,5 kW)", "db", 280000, 0, ["készülék", "beltéri", "kültéri"]),
    i("Rézcső szerelés szigeteléssel", "fm", 4500, 2500, ["rézcső", "cső", "csövez"]),
    i("Kondenzvíz-elvezetés", "fm", 600, 1200, ["kondenz"]),
    i("Fali konzol kültéri egységhez", "db", 8000, 4000, ["konzol"]),
    i("Klíma tisztítása, fertőtlenítése", "db", 2000, 15000, ["tisztít", "fertőtlenít", "karbantart"]),
    i("Falátfúrás", "db", 0, 6000, ["átfúr", "fúrás", "falátfúr"]),
  ],
};
