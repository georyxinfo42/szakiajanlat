# FELADAT: árkalkulátor, érdeklődők, online előfizetés és automatikus számla a SzakiAjánlatban

Ez a fájl a teljes feladatod. A meglévő SzakiAjánlat appot bővítsd, ne kezdj új projektet, és a mostani funkciók maradjanak meg. Te végzed a teljes programozást. Olvasd végig ezt a fájlt, utána az `AGENTS.md`, `PROGRESS.md` és `DEPLOY.md` fájlt, és kezdj neki. A projekt gazdája nem programozó: vele magyarul, egyszerűen beszélj. A felület szövegei magyarok, a kód és a kommentek angolok maradnak, ahogy eddig.

Ha a munkamappában van el nem mentett változás, először commitold a jelenlegi ágon, hogy semmi ne vesszen el.

## 0. Nincs regisztráció, nincs kulcs, nincs kitöltendő adat

A gazda **most sehol nem regisztrál** (Stripe, Számlázz.hu, Resend, Turnstile), és cégadatot sem ad meg. Ne kérd tőle ezeket, és ne állj meg miattuk. Így dolgozz:

- Minden külső szolgáltatás interfész mögé kerül, két megvalósítással: egy **teszt változat**, amely kulcs nélkül, helyben végigjátszható, és az **éles változat**, amely megírva, de kikapcsolva várja a kulcsot. Az éles változatot utánzott (mock) válaszokkal teszteld.
- Később elég legyen a kulcsokat beállítani, programozni már ne kelljen.
- Az üzemeltető adatai egyetlen fájlban legyenek (`src/lib/seller.ts`), egyelőre üresen. Adatot ne találj ki. A jogi oldalakon az adat helyén `[KITÖLTENDŐ]` álljon. Az áfa alapértéke 27%, mert a kezdőlap most is „+ ÁFA” árat ír.
- Kulcs nélkül **élesben** (production): fizetni nem lehet, a teszt fizetés és a teszt számla nem érhető el, az „Elfelejtett jelszó” link nem látszik, az e-mail helyett alkalmazáson belüli értesítés megy. Hiányzó Turnstile-kulcsnál a csapdamező és a D1-es korlát véd.
- Amíg az üzemeltető neve és e-mail címe üres, a nyilvános kalkulátor élesben csak az ársávot mutassa és a szaki telefonszámát, a visszahívás-kérő űrlap ne fogadjon személyes adatot. Helyben (fejlesztésben) minden működjön.
- Titkos kulcsot soha ne írj olyan fájlba, ami gitbe kerül.

## 1. Mi készül el

1. Minden szakinak, **mind a 11 szakmában**, saját nyilvános árkalkulátor-oldala van egy linken. Az ügyfél pár kérdésre ársávot kap, és visszahívást kérhet.
2. A kérés a szaki „Érdeklődők” listájába kerül, e-mail is megy róla, és egy gombbal kitöltött árajánlat-piszkozat lesz belőle.
3. Az online előfizetés (kártya, havi megújulás, lemondás) készen áll, most teszt módban.
4. A fizetés utáni automatikus számla készen áll, most teszt módban.
5. Van ÁSZF, adatkezelési tájékoztató, impresszum, elfelejtett jelszó és robotvédelem.

### Csomagok

| Kód | Név | Nettó ár / hó | Mit tud |
|---|---|---|---|
| `BASIC` | Alap | 4 990 Ft | minden, ami ma az appban van |
| `PRO` | Kalkulátor | 9 900 Ft | Alap + árkalkulátor + érdeklődők |

- Regisztráció után 14 nap próbaidő jár kártya nélkül, teljes `PRO` hozzáféréssel (`TRIAL_DAYS` már létezik).
- Lejárat után be lehet lépni, a régi adatok látszanak, de új ajánlat nem készíthető, és a kalkulátor szünetel. Ez az ajánlatoknál már most így működik (`subscriptionState`).
- Az app vállalkozásoknak szól: fizetés előtt kötelező az adószám, és egy jelölőnégyzet: „Vállalkozásként vásárolok, elfogadom az ÁSZF-et.” Az elfogadás idejét és az ÁSZF verzióját tárold.
- Az árak és a csomagok **egyetlen** fájlban legyenek (`src/lib/plans.ts`). A kezdőlap, az előfizetés oldal, a Stripe és a számla is innen dolgozzon. A bruttó ár egész forint: `roundHuf(nettó * 1,27)`, illetve AAM esetén a nettó.

## 2. Szabályok, amiket nem szabad megszegni

- **Külön ágon dolgozz:** `kalkulator-fizetes`. A `master`-re ne pusholj és ne olvassz be: onnan a Cloudflare azonnal élesít. Az éles adatbázisra (`--remote`) ne futtass semmit. Ezekről a gazda dönt a végén.
- **A `BETA = true` marad.** Az átállítás legyen egy külön, utolsó commit a saját ágán (`eles-inditas`), mert az ügyfeleknek előzetes szólást ígértünk. A próbaidő, a lejárat és a fizetés helyi kipróbálásához legyen egy fejlesztői kapcsoló, amely productionben hatástalan.
- **D1 nem tud tranzakciót, és a `User` tábla nem építhető újra**, mert a `DROP TABLE` kaszkádolva mindent törölne. A migráció csak `CREATE TABLE`, `CREATE INDEX` és `ALTER TABLE ... ADD COLUMN` lehet, kézzel ellenőrizve (minta: `20261214170202_logo_storage`). A régi kódnak az új séma mellett is futnia kell. Utána `npm run db:d1:sync`.
- A `test/` mappa őrző tesztjei (env-példa, titkok, Worker-kompatibilitás, D1-tükör) maradjanak zöldek, ne gyengítsd őket. Minden új környezeti változó kerüljön az `.env.example` és a `.dev.vars.example` fájlba magyar megjegyzéssel.
- Minden lekérdezés szűrjön `userId`-re. Amit a böngésző küld, azt a szerver Zoddal ellenőrizze. **Árat soha ne fogadj el a böngészőből**, a szerver számolja újra.
- A `demo@` fiókok jelszava nyilvános. Demó fiók ne tudjon fizetni, e-mailt küldetni, és a nyilvános kalkulátora ne fogadjon valódi adatot.
- Külső könyvtár vagy API használata előtt nézd meg a friss hivatalos dokumentációt, ne emlékezetből írd.
- Fázisonként: kód, tesztek, `npm run lint`, `npm test`, `npm run build`, böngészős ellenőrzés 375 px szélességen, commit, és egy bejegyzés a `PROGRESS.md`-be. Csak azt írd késznek, amit lefuttattál.

## 3. Adatmodell

Új táblák (a részleteket igazítsd a meglévő sémához):

- `Calculator`: `userId`, `trade`, `slug` (egyedi), `enabled`, `pricesConfirmedAt`. Egyedi: `userId + trade`.
- `CalculatorItem`: `calculatorId`, `key`, `catalogItemId` (törléskor `SetNull`). Egyedi: `calculatorId + key`.
- `Lead`: `userId`, `calculatorId`, `trade`, válaszok és a látott ársáv **pillanatképként** (JSON, `min`, `max`), piszkozat tételei (JSON), név, telefon, e-mail (nem kötelező), település, megjegyzés, szakmafüggő extra mezők, `status` (`NEW`, `CONTACTED`, `QUOTED`, `CLOSED`), `quoteId`, `ipHash`, `createdAt`.
- `Subscription`: `userId` (egyedi), `stripeCustomerId`, `stripeSubscriptionId`, `plan`, `pendingPlan`, `status`, `currentPeriodEnd`, `cancelAtPeriodEnd`, `termsVersion`, `termsAcceptedAt`.
- `BillingProfile`: `userId` (egyedi), számlázási név, irányítószám, település, cím, adószám, számlázási e-mail. (A `User.address` egyetlen szövegmező, számlához nem elég.)
- `BillingDocument`: `stripeInvoiceId` (egyedi), `userId` (`SetNull`, mert a számla adata a fiók törlése után is kell), vevőadatok pillanatképe, nettó, áfa, bruttó, `invoiceNumber`, `status` (`PENDING`, `ISSUING`, `ISSUED`, `FAILED`), `lastError`, `claimedAt`.
- `StripeEvent`: az esemény azonosítója az elsődleges kulcs (ismétlés ellen).
- `PasswordResetToken`: csak a token hash-e, 1 óra lejárat, egyszer használható.

A hozzáférést továbbra is a `subscriptionState` döntse el, bővítve: `plan`, `canUseCalculator`. A `TRIAL` és a `BETA` állapot `PRO`-nak számít.

## 4. Fázisok

### 1. fázis: számítási mag
- Hozd létre a `src/lib/calculator/templates.ts` fájlt **pontosan** a lap alján lévő kóddal. Ez mind a 11 szakmára ki van próbálva a mostani `DEFAULT_CATALOG` ellen. Ne írd át a számokat és a szabályokat; ha hibát találsz benne, jelezd.
- Teszt: minden szakma minden válaszkombinációjára `0 < min <= max`, egész forint, minden tételkulcs létezik, és a piszkozat végösszege (kerekítési tűréssel) a sávba esik.
- Megjelenítés: ha `min === max`, akkor „kb. X Ft”. Ha `max > 2,5 × min`, ne a széles sávot mutasd, hanem ezt: „X Ft-tól, a pontos ár felmérés után derül ki”.

### 2. fázis: a szaki beállítása (`/app/kalkulator`)
- Bekapcsoláskor a sablon tételeit név szerint párosítsd a szaki árlistájával. Ami hiányzik, azt vedd fel az árlistájába a sablon induló árával.
- **Nyilvánossá csak akkor tehető, ha a szaki végignézte és jóváhagyta az árakat** („Ezek az én áraim” gomb). Induló mintaár soha ne jelenjen meg ügyfélnek jóváhagyás nélkül. Az ár az árlistából jön, nincs második árlista. Ha egy szükséges tételt törölnek, a kalkulátor álljon le, és szóljon.
- Link másolása, megosztás, QR-kód, előnézet, ki- és bekapcsolás. Rövid súgó: kitehető a Facebook-oldalra, a Google-cégprofilba vagy SMS-be.
- Több szakmás felhasználónál szakmánként egy kalkulátor.

### 3. fázis: nyilvános oldal (`/k/[slug]`)
- Belépés nélkül nyílik, mobilra tervezve, a meglévő stílussal. Az ügyfelet magázza, mint az `/a/[token]` oldal. Fent a szaki cégneve, alatta kérdések, az ársáv végig látszik a képernyő alján.
- Az ár **bruttó**, a szaki áfabeállítása szerint. Mellette mindig: „Tájékoztató ársáv, nem ajánlat. A pontos árat a felmérés után kapja meg.”
- Az ársáv kapcsolatfelvétel nélkül is látszik. Alatta a visszahívás-kérő űrlap: név, telefon, település kötelező, plusz a sablon `extraFields` mezői.
- Az induláskor egyetlen válasz se legyen előre kijelölve; a `defaults` a rejtett kérdésekhez és az előnézethez való.
- Robotvédelem: Cloudflare Turnstile szerveroldali ellenőrzéssel, rejtett csapdamező, és D1-ben számolt korlát (pl. 5 kérés óránként IP-hash szerint). A memóriás `rate-limit.ts` Workeren nem elég.
- `noindex`, és maradjon az `X-Frame-Options: DENY`. Beágyazás most nem kell.
- Szünetelő vagy ismeretlen linknél udvarias üzenet, a szaki telefonszámával, ha van.

### 4. fázis: érdeklődők (`/app/erdeklodok`)
- Lista új jelzéssel, részletek, hívás gomb, állapotváltás, törlés. Olvasatlan szám a főoldalon és a menüben.
- „Ajánlat készítése ebből”: ügyfél létrehozása vagy meglévő keresése telefonszám alapján, majd piszkozat a tárolt tételekkel és a szaki **aktuális** áraival. Dupla kattintásra se legyen két ajánlat. Autószerelőnél rendszám esetén jármű is.
- Új érdeklődőnél alkalmazáson belüli értesítés és e-mail. Ha az e-mail nem megy ki, az érdeklődő akkor se vesszen el.
- A 12 hónapnál régebbi érdeklődők személyes adatait töröld automatikusan (a `checkInspectionReminders` mintájára, a főoldal megnyitásakor).

### 5. fázis: valódi e-mail és elfelejtett jelszó
- Készíts `MessageTransport` megvalósítást Resendhez (`RESEND_API_KEY`, `EMAIL_FROM`), sima `fetch` hívással. Kulcs nélkül maradjon a konzolos változat.
- Elfelejtett jelszó: ugyanaz a válasz létező és nem létező címre, a sikeres csere minden munkamenetet kiléptet.

### 6. fázis: online előfizetés (Stripe)
- Szolgáltató: **Stripe Checkout** (`mode: subscription`) és **Customer Portal**. Az ismétlődő terhelést és a sikertelen kártyát a Stripe kezeli, így nem kell időzített feladat. A kód a meglévő `PaymentProvider` mögé kerüljön; kulcs nélkül, fejlesztésben maradjon a teszt szolgáltató, élesben kulcs nélkül ne lehessen fizetni.
- Workeren: `Stripe.createFetchHttpClient()` és `constructEventAsync` a `createSubtleCryptoProvider()`-rel, a **nyers** kéréstörzsön.
- **A forint a Stripe-ban két tizedessel megy:** 4 990 Ft = `499000`. Legyen rá egyetlen átváltó függvény és teszt.
- `scripts/stripe-setup.mjs` (`npm run stripe:setup`): újrafuttathatóan létrehozza a terméket, a két havi árat `lookup_key`-jel és a portál beállítását (kártyacsere, lemondás a fordulónappal; csomagváltás a portálban kikapcsolva).
- Webhook: `/api/stripe/webhook`. Figyelt események: `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded` (csak értesítő e-mail az eladónak). A sorrend nem garantált és ismétlődhetnek, ezért minden eseménynél kérd le a friss előfizetést a Stripe-tól, és azt írd az adatbázisba. Hozzáférést a kifizetett számla adjon, **ne** a `?siker=1` visszatérés. A felhasználót a saját `userId` metaadat azonosítsa, ne az e-mail cím.
- Egy felhasználónak egyszerre egy élő előfizetése lehet; ha már van, a portál nyíljon.
- Csomagváltás az appban, arányosítás nélkül (`proration_behavior: none`): felfelé azonnal él, a magasabb ár a következő fordulónaptól jön; lefelé a következő fordulónaptól él (`pendingPlan`). Így nem keletkezik törtforintos számla.
- Az előfizetés oldal mutassa: csomag, következő terhelés, számlák listája, csomagváltás, kártya és lemondás.

### 7. fázis: automatikus számla (Számlázz.hu Számla Agent)
- `InvoiceProvider` interfész, mögötte Számlázz.hu megvalósítás és egy teszt változat. Kulcs: `SZAMLAZZ_AGENT_KEY`.
- Végpont: `POST https://www.szamlazz.hu/szamla/`, `multipart/form-data`, fájlmező: `action-xmlagentxmlfile`, gyökérelem: `xmlszamla`. Az elemek **sorrendje kötött**. Leírás: `https://docs.szamlazz.hu/agent/generating_invoice/xml`, hibakódok: `https://docs.szamlazz.hu/agent/basics/error-handling`.
- `szamlaKulsoAzon` és `rendelesSzam` = a Stripe számla azonosítója. Az összegeket te adod meg, a rendszer csak ellenőrzi: nettó + áfa = bruttó, egész forintban, és a bruttó egyezzen a ténylegesen levont összeggel. `afakulcs`: `AAM` vagy `27`. A számla legyen fizetettként kiállítva, fizetési mód bankkártya. A vevőnek a Számlázz.hu küldje e-mailben (`sendEmail`). `eszamla` környezeti változóból, alapból `false`.
- A számlaszám a `szlahu_szamlaszam` fejlécben jön (URL-kódolt), a hiba a `szlahu_error` és `szlahu_error_code` fejlécben. HTTP 200 is lehet hiba.
- **Dupla számla nem készülhet, és fizetés nem maradhat számla nélkül:**
  1. Az `invoice.paid` először megadja a hozzáférést, majd létrehozza a `BillingDocument` sort (egyedi `stripeInvoiceId`).
  2. A kiállítást feltételes `UPDATE` foglalja le (`PENDING`/`FAILED` vagy beragadt `ISSUING`), hogy két párhuzamos kérésből csak egy menjen tovább.
  3. Újrapróbálás előtt külső azonosítóval kérdezd le (`action-szamla_agent_xml`), nem készült-e el már.
  4. Hiba esetén `FAILED`, e-mail az eladónak, és a webhook 500-zal válaszol, így a Stripe magától újrapróbálja. A `StripeEvent` csak teljes siker után számít feldolgozottnak.
- 0 Ft-os fizetésről nem kell számla. Visszatérítésnél automatikus sztornó most nem kell, de az eladó kapjon róla e-mailt.
- A Stripe saját számla- és nyugtalevelei nem magyar számlák, ezért a `DEPLOY.md`-ben szerepeljen a kikapcsolásuk.

### 8. fázis: jogi oldalak és kezdőlap
- `/aszf`, `/adatkezeles`, `/impresszum`, linkelve a láblécből, a regisztrációból, a fizetésből és a kalkulátorból. A szöveg tervezet: a kódban és a `PROGRESS.md`-ben jelöld, hogy ügyvéddel át kell nézetni.
- Az ÁSZF melléklete legyen adatfeldolgozói megállapodás: az érdeklődők adatainak kezelője a szaki, az app az adatfeldolgozó. A tájékoztató sorolja fel a szolgáltatókat (Cloudflare, Stripe, Számlázz.hu, Resend, és ha be van kapcsolva, az Anthropic).
- Kezdőlap: két csomag, kalkulátor bemutatása, frissített GYIK. A béta alatt érvényes szövegek maradjanak igazak, amíg `BETA = true`.

### 9. fázis: végellenőrzés és átadás
- Próbáld végig böngészőben, a teszt változatokkal: regisztráció, kalkulátor beállítása klímaszerelőként, festőként és autószerelőként, ügyfélként kitöltés, érdeklődő, ajánlat készítése, teszt fizetés, teszt számla, csomagváltás, lemondás, lejárt előfizetés.
- Tesztekkel, utánzott válaszokkal: Stripe-megújítás, sikertelen kártya, ugyanaz az esemény kétszer, felcserélt sorrend, számlázó leállás és helyreállás.
- Ellenőrizd a Worker buildet is (`npm run build:worker`). Ha Windowson nem fut le, írd le.
- **Írd le külön, hogy a Stripe, a Számlázz.hu, a Resend és a Turnstile élesben még nincs kipróbálva.**
- `DEPLOY.md`: kattintásról kattintásra leírás a Stripe, Számlázz.hu, Resend és Turnstile beállításáról, a titkokról, és az élesítés sorrendjéről: adatbázis-mentési pont, `npm run db:migrate:d1`, majd beolvasztás.
- `eles-inditas` ág: `BETA = false`, kezdőlap szövegei, és egy egyszer futtatandó SQL, amely a meglévő felhasználóknak 30 nap türelmi időt ad.
- A végén rövid, magyar összefoglaló: mi készült el, mi nincs kipróbálva, és számozott lista arról, hogyan nézheti meg helyben (`npm run dev`), és mi a teendője később, ha élesíteni szeretné a fizetést.

Haladj sorban, az 1. fázistól a 9-ig, megállás nélkül. Kisebb döntéseket hozz meg magad, és írd be a `PROGRESS.md`-be.

## 5. A kalkulátor kész, kipróbált magja: `src/lib/calculator/templates.ts`

```ts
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
      choice("m", "Mekkora egy helyiség?", [["k25", "25 m² alatt"], ["k35", "25–40 m²"], ["k50", "40 m² fölött"]], is("w", "u")),
      choice("h", "Hová kerülhet a kültéri egység?", [["e", "Erkélyre, teraszra"], ["f", "Falra, létráról elérhető"], ["g", "Falra, magasabbra"]], is("w", "u")),
      choice("t", "Milyen messze lesz a beltéritől?", [["r", "3 m-ig"], ["k", "3–6 m"], ["x", DK]], is("w", "u")),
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
      choice("d", "Ajtót is mázoljunk?", [["n", "Nem"], ["a", "1–3 ajtót"], ["b", "4–6 ajtót"]]),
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
      choice("p", "Lesz benne spotlámpa?", [["n", "Nem"], ["a", "4–8 db"], ["b", "9–16 db"]], is("w", "ceiling")),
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
```
