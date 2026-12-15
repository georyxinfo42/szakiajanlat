# SzakiAjánlat élesítése (nyilvános béta) – lépésről lépésre

Ez a leírás programozói tudás nélkül végigvezet azon, hogyan kerül fel a SzakiAjánlat az internetre.
A végén lesz egy működő címed (pl. `https://szakiajanlat.valami.workers.dev`), később pedig saját domaint is köthetsz hozzá.

**Mit fogsz csinálni, nagy vonalakban:**

1. Előkészíted a gépedet (egyszer).
2. Feltöltöd a kódot egy **privát** GitHub tárolóba.
3. Cloudflare-en létrehozod az adatbázist (D1).
4. (Nincs teendő) A logók az adatbázisban vannak, R2 nem kell.
5. Összekötöd a Cloudflare-t a GitHubbal, és beállítod a titkos kulcsot. Innentől minden GitHubra feltöltés után magától frissül az oldal.
6. A saját gépedről létrehozod az adatbázis tábláit és a demó adatokat.
7. Ellenőrzöd, hogy minden működik.

Számolj kb. 45–60 perccel. Ha valahol elakadsz, nézd meg a végén a **Hibaelhárítás** részt.

> **Költség:** a Cloudflare **Workers Paid** csomagja szükséges (**5 USD/hó**, kb. 2000 Ft). Az ingyenes csomag
> kérésenként csak 10 ms számítási időt enged. Ennyi idő alatt a belépés (a jelszó biztonságos ellenőrzése egyedül
> 30–45 ms) és az oldalak előállítása nem fér bele, ezért az oldal ingyenes csomagon rendszeresen hibát adna.
> Részletek a `PROGRESS.md` „Cloudflare Workers: kompatibilitás és csomag” részében. A csomagban benne van havi
> 10 millió kérés, ami egy bétához bőven elég. Az adatbázis (D1) ingyenes kerete is bőven elég.

---

## 1. lépés – Előkészületek a gépeden (egyszer kell)

Szükséged lesz:

- **Node.js**-re (ezzel futnak a projekt parancsai). Ha még nincs: <https://nodejs.org> → töltsd le a telepítőt → telepítsd az alapbeállításokkal.
- **Git**-re (ezzel kerül fel a kód a GitHubra). Ha még nincs: <https://git-scm.com/download/win> → telepítsd az alapbeállításokkal.

Nyiss egy **parancssort a projekt mappájában**: a Fájlkezelőben nyisd meg a `Szakimappa` mappát, kattints a címsorba
(ahol az elérési út látszik), írd be, hogy `powershell`, és nyomj Entert.

Ebbe az ablakba írd be (minden sor után Enter):

```
npm install
npm test
```

Az `npm test` végén azt kell látnod, hogy minden teszt sikeres (`passed`), és nincs `failed`.

> A további lépésekben, ahol „írd be a parancssorba” szerepel, mindig ezt az ablakot használd (vagy nyiss egy újat ugyanígy).

---

## 2. lépés – GitHub: privát tároló és feltöltés

### 2.1 Fiók és tároló létrehozása

1. Ha még nincs fiókod: <https://github.com> → **Sign up** → kövesd a lépéseket.
2. Belépés után jobb felül a **+** jelre kattints → **New repository**.
3. Töltsd ki:
   - **Repository name:** `szakiajanlat`
   - Válaszd a **Private** lehetőséget. Ez fontos: így csak te látod a kódot.
   - **Ne** pipáld be az „Add a README file”, „.gitignore” és „license” lehetőségeket: a projektben ezek már megvannak.
4. Kattints a **Create repository** gombra.

A megjelenő oldalon látsz egy címet, ami így néz ki: `https://github.com/FELHASZNALONEV/szakiajanlat.git`. Ezt másold ki.

### 2.2 A kód feltöltése

A parancssorba írd be (a címet cseréld a sajátodra):

```
git remote add origin https://github.com/FELHASZNALONEV/szakiajanlat.git
git push -u origin master
```

Az első feltöltéskor felugrik egy ablak, amelyben be kell lépned a GitHubba (**Sign in with your browser** → **Authorize**). Ez normális.

### 2.3 Ellenőrzés

Frissítsd a GitHub oldalt. Látnod kell a projekt fájljait (pl. `src`, `prisma`, `DEPLOY.md`).

**Fontos ellenőrzés:** az alábbi fájlok **NEM** lehetnek a listában: `.env`, `.dev.vars`, `dev.db`, `test.db`.
Ezek titkokat és helyi adatokat tartalmaznak, és a projekt úgy van beállítva, hogy soha ne kerüljenek fel.
(Csak a `.env.example` és a `.dev.vars.example` minta fájlok látszódhatnak: ezek nem tartalmaznak titkot.)

---

## 3. lépés – Cloudflare fiók, fizetős csomag és az adatbázis (D1)

### 3.1 Fiók és Workers Paid csomag

1. <https://dash.cloudflare.com/sign-up> → regisztrálj, és erősítsd meg az e-mail címedet.
2. A bal oldali menüben: **Workers & Pages** (ha nem látod, használd a felül lévő keresőt).
3. Keresd meg a **Plans** (Csomagok) részt, és válaszd a **Workers Paid** csomagot (5 USD/hó). Add meg a fizetési adatokat.

> A Cloudflare felülete időnként változik. Ha egy menüpont neve kicsit eltér, a felső keresőmezőbe írd be a nevét
> (pl. „D1”, „R2”, „Workers”).

### 3.2 D1 adatbázis létrehozása

1. Bal oldali menü: **Storage & databases** → **D1 SQL database**.
2. **Create database** (Adatbázis létrehozása).
3. **Name:** `szakiajanlat` (pontosan így, kisbetűvel).
4. Ha kérdezi a helyet (**Location**), válaszd az **Eastern Europe** vagy **Western Europe** lehetőséget (közel Magyarországhoz). Ha nem kérdezi, az is jó.
5. **Create**.
6. Az adatbázis oldalán keresd meg a **Database ID**-t. Ez egy hosszú azonosító, pl. `3f2b9c1e-8d4a-4f6b-9e21-7c5d0a1b2c3d`. Másold ki.

### 3.3 Az adatbázis azonosítójának beírása a projektbe

Ezt a GitHub weboldalán is megteheted:

1. Nyisd meg a GitHubon a tárolódat → kattints a `wrangler.jsonc` fájlra.
2. Jobb felül kattints a **ceruza** ikonra (Edit this file).
3. Keresd meg ezt a sort:
   ```
   "database_id": "00000000-0000-0000-0000-000000000000",
   ```
   A nullákat cseréld le a kimásolt Database ID-ra. Az idézőjelek és a vessző maradjanak a helyükön.
4. Jobb felül **Commit changes…** → újra **Commit changes**.

Ezután hozd le a változást a saját gépedre is. A parancssorba írd be:

```
git pull
```

> Ha ezt kihagyod, a telepítés egy érthető hibaüzenettel leáll („HIBA: A wrangler.jsonc-ben még a minta D1 azonosító…”).

---

## 4. lépés – Tárhely a logóknak: nincs teendő

A logók az adatbázisban (D1) tárolódnak, külön tárhely (R2) nem kell. A böngésző feltöltés előtt
kicsinyíti őket (legfeljebb 400 pixel, 100 KB alatt). Ezt a lépést hagyd ki.

---

## 5. lépés – Telepítés GitHubról és a titkok beállítása

### 5.1 A titkos munkamenet-kulcs elkészítése

A parancssorba írd be:

```
npm run secret
```

Kapsz egy kb. 43 karakteres, véletlenszerű szöveget. Ez a bejelentkezések titkos kulcsa (`SESSION_SECRET`).
Másold ki, és tartsd meg a következő percekre. **Ne** küldd el senkinek, és ne írd be semmilyen fájlba.

### 5.2 A Worker létrehozása a GitHub tárolóból

1. Cloudflare: **Workers & Pages** → **Create** (vagy **Create application**).
2. Válaszd az **Import a repository** lehetőséget, majd **Continue with GitHub**.
3. A felugró GitHub ablakban engedélyezd a Cloudflare-nek a hozzáférést. Elég, ha csak a `szakiajanlat` tárolót választod ki (**Only select repositories**).
4. Válaszd ki a `szakiajanlat` tárolót.
5. Állítsd be pontosan így:

   | Mező | Érték |
   |---|---|
   | **Project name** (a Worker neve) | `szakiajanlat` – pontosan így, mert a `wrangler.jsonc`-ben is ez szerepel |
   | **Production branch** (ha kérdezi) | `master` |
   | **Build command** | `npm run build:worker` |
   | **Deploy command** | `npm run deploy:ci` |
   | **Root directory / Path** | maradjon üresen (vagy `/`) |

   A **Build variables** (build változók) részbe **ne** írj titkot: azokra az 5.3 pontban kerül sor.
6. **Create and deploy** (vagy **Save and deploy**).

Az első telepítés **5–10 percig** tart. A haladást a Worker oldalán, a **Deployments** vagy a **Builds** fülön
követheted. Ha zöld pipa jelenik meg, kész. Ha piros X, nézd meg a Hibaelhárítás részt.

> Az oldal ekkor még **nem** működik teljesen: hiányzik a titkos kulcs és az adatbázis táblái.

### 5.3 A titkos kulcs beállítása

1. A Worker oldalán: **Settings** → **Variables and Secrets** → **Add**.
2. **Type:** `Secret`, **Variable name:** `SESSION_SECRET`, **Value:** az 5.1-ben kimásolt szöveg.
3. **Deploy** (vagy **Save and deploy**).

**Nem kötelező, de ugyanígy beállítható:**

| Név | Típus | Mire jó |
|---|---|---|
| `ANTHROPIC_API_KEY` | Secret | Claude API kulcs, ezzel okosabb a diktált szöveg értelmezése. Nélküle a beépített értelmező fut. |
| `APP_URL` | Text | Saját domain esetén az ügyfél-linkek címe (lásd 9. lépés). Addig nem kell. |

> **Fontos:** a `SESSION_SECRET` későbbi megváltoztatása mindenkit kiléptet (újra be kell jelentkezni), de adat nem vész el.

---

## 6. lépés – Az adatbázis táblái és a demó adatok

Ezt a saját gépedről kell elvégezni, mert a GitHubos telepítés nem kap jogot az adatbázis szerkezetének módosítására.

### 6.1 Belépés a Cloudflare-be a parancssorból

```
npx wrangler login
```

Megnyílik a böngésző: lépj be a Cloudflare fiókodba, és kattints az **Allow** gombra. A parancssorban ezt kell látnod:
`Successfully logged in`.

### 6.2 Táblák létrehozása (migráció)

```
npm run db:migrate:d1
```

Megkérdezi, hogy folytassa-e („Ok to proceed?”): nyomj **Y**-t, majd Entert. A végén minden migráció mellett zöld pipa látszik.

### 6.3 Demó adatok betöltése

```
npm run db:seed:d1
```

Ez két kitalált demó fiókot hoz létre ajánlatokkal (a belépő oldalon a **Burkoló demó** / **Autószerelő demó** gombokkal érhetők el).

> **Tudnivaló:** a demó fiókok jelszava nyilvános (`demo1234`), ezért ezekben bárki bármit módosíthat. A parancs
> újrafuttatása visszaállítja őket, és **más felhasználók adataihoz nem nyúl**. Valódi adatot soha ne tárolj demó fiókban.

### 6.4 Ha később változik az adatbázis szerkezete

Ha egy frissítés új migrációt hoz (új mappa a `prisma/migrations` alatt), a feltöltés **előtt** futtasd le újra:

```
npm run db:migrate:d1
```

---

## 7. lépés – Ellenőrzés: működik-e minden?

A Worker oldalán (**Workers & Pages** → `szakiajanlat`) látod a címet, pl. `https://szakiajanlat.valami.workers.dev`.
Nyisd meg, és nézd végig:

| # | Mit csinálj | Mit kell látnod |
|---|---|---|
| 1 | Nyisd meg a főoldalt | Betölt, a logó mellett a sárga **BÉTA** címke, a gombon: „Próbáld ki ingyen a béta alatt” |
| 2 | **Belépés** → **Autószerelő demó** | Beléptet, látszanak az ajánlatok |
| 3 | Nyiss meg egy ajánlatot → **PDF letöltése** | Letölt egy PDF-et ékezetes betűkkel (ő, ű) és helyes összegekkel |
| 4 | Az ajánlatnál másold ki az **ügyfél-linket**, és nyisd meg egy privát (inkognitó) ablakban | Megjelenik az ügyfélnek szóló oldal, az **Elfogadom** gombbal |
| 5 | Lépj ki → **Regisztráció** egy saját e-mail címmel | Létrejön a fiók, be tudsz lépni vele |
| 6 | **Profil** → tölts fel egy logót (PNG vagy JPG) → **Mentés** | A logó megjelenik a profilban, az ajánlat oldalán, az ügyfél-linken és a PDF-en |
| 7 | Készíts egy új ajánlatot | Elmenthető, megjelenik a listában |

**Ellenőrzés a Cloudflare felületén:**

- **D1** → `szakiajanlat` → **Console** fül → írd be: `SELECT COUNT(*) FROM "User";` → **Execute**. Legalább 2-t (a demó fiókok), regisztráció után többet kell mutatnia.
- **Workers & Pages** → `szakiajanlat` → **Observability** / **Logs**: itt látod a hibákat, ha valami nem működik.

Ha mind a 7 pont rendben van, az oldal kész a bétára. 🎉

---

## 8. lépés – Frissítések a jövőben

Minden alkalommal, amikor új kódot töltesz fel a GitHubra (`git push`), a Cloudflare automatikusan új verziót készít
és telepít (5–10 perc). Az állapotot a Worker **Deployments** / **Builds** fülén látod. Ha egy telepítés hibás,
a régi verzió fut tovább, vagyis a felhasználók nem kapnak hibás oldalt.

Ha egy frissítés **adatbázis-változást** is tartalmaz, előtte futtasd a 6.4 lépést.

---

## 9. lépés – Saját domain bekötése (később)

1. A domainnek a Cloudflare-en kell lennie. Ha máshol vetted (pl. egy magyar regisztrátornál): Cloudflare kezdőlap →
   **Add a domain** → írd be a domaint → válaszd a **Free** csomagot → a Cloudflare megad két **nameserver** címet.
   Ezeket a domain-regisztrátorod felületén kell beállítani (a „névszerverek” résznél). Az átállás néhány órát,
   ritkán egy napot vesz igénybe; a Cloudflare e-mailben szól, ha kész.
2. **Workers & Pages** → `szakiajanlat` → **Settings** → **Domains & Routes** → **Add** → **Custom domain** →
   írd be pl. `szakiajanlat.hu` (vagy `app.szakiajanlat.hu`) → **Add domain**. A tanúsítvány (https) magától elkészül.
3. **Settings** → **Variables and Secrets** → **Add** → **Type:** `Text`, **Name:** `APP_URL`,
   **Value:** `https://szakiajanlat.hu` (a saját domained, perjel nélkül a végén) → **Deploy**.
4. Ellenőrzés: nyisd meg a saját domaint, és ismételd meg a 7. lépést.
5. (Nem kötelező) Ha már csak a saját domaint akarod használni: **Domains & Routes** alatt a `workers.dev` cím kikapcsolható.

---

## 10. lépés – Online fizetés, számla, e-mail és robotvédelem élesítése

> **Fontos:** a Stripe, a Számlázz.hu, a Resend és a Turnstile bekötése teszt módban kész és tesztekkel ellenőrzött,
> de **valódi fiókkal még senki nem próbálta ki**. Mindent először a Stripe **teszt** kulcsával próbálj ki, és az első
> éles számlát nézd meg a Számlázz.hu-ban. A menük neve a szolgáltatóknál idővel változhat; ha valamit nem találsz,
> keress rá a szolgáltató súgójában a megadott angol névre.

### 10.0 Az élesítés sorrendje

1. **Cégadatok:** töltsd ki a `src/lib/seller.ts` fájlt (név, cím, adószám, nyilvántartási szám, e-mail, telefon, áfa).
   Amíg a név és az e-mail üres, élesben a nyilvános kalkulátor nem gyűjt személyes adatot, és a jogi oldalakon
   `[KITÖLTENDŐ]` áll.
2. **Jogi szövegek:** az ÁSZF, az Adatkezelési tájékoztató és az Adatfeldolgozási feltételek tervezetek. Nézesd át ügyvéddel.
3. **Mentési pont az adatbázisról:**
   ```
   npx wrangler d1 time-travel info szakiajanlat
   ```
   Írd fel a kiírt időpontot és a `bookmark` értéket. Ha baj van, erre állsz vissza
   (`npx wrangler d1 time-travel restore szakiajanlat --bookmark=...`).
4. **Az új táblák élesben:**
   ```
   npm run db:migrate:d1
   ```
   A migráció csak új táblákat, oszlopokat és indexeket ad hozzá, a régi kód is fut vele.
5. **Titkok:** a 10.1–10.4 lépések szerint, a Worker **Settings** → **Variables and Secrets** részében (5.3 lépés).
6. **Beolvasztás:** csak ezek után.
   ```
   git checkout master
   git merge kalkulator-fizetes
   git push
   ```
   A Cloudflare 5–10 perc alatt telepíti. A béta ettől még marad (ingyenes, nincs fizetés).
7. **Próba élesben, Stripe teszt kulccsal** (10.3), majd az éles kulcsok.
8. **A béta vége:** 10.6 lépés, külön, az ügyfelek előzetes értesítése után.

### 10.1 Robotvédelem: Cloudflare Turnstile

1. Cloudflare felület, bal oldalt **Turnstile** → **Add widget**.
2. **Widget name:** `SzakiAjánlat`, **Hostname:** a domained (vagy a `...workers.dev` cím), **Widget Mode:** `Managed` → **Create**.
3. A megjelenő két kulcs a Workerbe:
   - `TURNSTILE_SITE_KEY` (Text): a **Site Key**
   - `TURNSTILE_SECRET_KEY` (Secret): a **Secret Key**
4. Ellenőrzés: a nyilvános kalkulátor és az **Elfelejtett jelszó** űrlap alján megjelenik a robotellenőrzés.

Kulcsok nélkül is véd egy rejtett csapdamező és az adatbázisban számolt korlát (óránként 5 kérés IP-címenként).

### 10.2 E-mail: Resend

1. Regisztrálj: **resend.com** → **Sign up**.
2. **Domains** → **Add Domain** → add meg a domained (pl. `szakiajanlat.hu`), régió: **EU (Ireland)**.
3. A Resend kiírja a szükséges DNS rekordokat (TXT, MX). Cloudflare felület → a domain → **DNS** → **Records** →
   **Add record**, egyenként felveszed őket (vagy a Resend **Auto configure** gombja megteszi). Utána **Verify DNS Records**.
4. **API Keys** → **Create API Key** → **Permission:** `Sending access` → **Add**. A kulcsot (`re_...`) azonnal másold ki.
5. A Workerbe:
   - `RESEND_API_KEY` (Secret): a kulcs
   - `EMAIL_FROM` (Text): pl. `SzakiAjánlat <ertesites@szakiajanlat.hu>` (a 2. lépés domainjéről)
6. Ellenőrzés: a belépő oldalon megjelenik az **Elfelejtett jelszó** link; kérj új jelszót a saját címedre.

Kulcs nélkül élesben nincs „Elfelejtett jelszó” link, és értesítés csak az alkalmazáson belül megy.

### 10.3 Online előfizetés: Stripe

**Teszt mód (először ezzel):**

1. Regisztrálj: **dashboard.stripe.com/register**. A jobb felső sarokban legyen bekapcsolva a **Test mode**.
2. **Developers** → **API keys** → **Secret key** → **Reveal** → másold ki (`sk_test_...`).
3. A saját gépeden írd be a `.env` fájlba: `STRIPE_SECRET_KEY=sk_test_...`, majd futtasd:
   ```
   npm run stripe:setup
   ```
   Ez létrehozza a terméket, a két havi árat (bruttó forintban, a `src/lib/plans.ts` szerint) és az ügyfélportál
   beállítását (kártyacsere, lemondás a fordulónappal, csomagváltás a portálban kikapcsolva). Bármikor újrafuttatható.
   Ha az `APP_URL` is be van írva, a portál az ÁSZF-re és az adatkezelésre is linkel.
4. **Developers** → **Webhooks** → **Add endpoint**:
   - **Endpoint URL:** `https://<a-te-domained>/api/stripe/webhook`
   - **Select events:** `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`,
     `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded` → **Add endpoint**
   - Az új végpont oldalán **Signing secret** → **Reveal** (`whsec_...`).
5. A Workerbe:
   - `STRIPE_SECRET_KEY` (Secret): `sk_test_...`
   - `STRIPE_WEBHOOK_SECRET` (Secret): `whsec_...`
6. **A Stripe saját levelei nem magyar számlák**, ezért kapcsold ki őket: **Settings** → **Customer emails**
   (vagy **Billing** → **Subscriptions and emails**): a **Successful payments** és a **Finalized invoices** küldése legyen
   kikapcsolva. A sikertelen fizetésről szóló levél maradhat. A számlát a Számlázz.hu küldi.
7. **Settings** → **Billing** → **Revenue recovery** → **Retries**: maradhat az alap; a végén
   **Cancel the subscription** legyen beállítva.
8. Próba: béta alatt a fizetés ki van kapcsolva, ezért ezt a saját gépeden, `DEV_BETA_OFF=1`-gyel próbáld
   (a 10.7 lépés), vagy élesben a béta vége után. Tesztkártya: `4242 4242 4242 4242`, bármilyen jövőbeli lejárat és CVC.
   Sikertelen terheléshez: `4000 0000 0000 0341`.

**Éles mód (ha a teszt rendben volt):**

1. A Stripe-ban töltsd ki a cég- és bankszámla-adatokat (**Activate payments**).
2. Kapcsold ki a **Test mode**-ot, és ismételd meg a 2–7. lépést az éles kulcsokkal (`sk_live_...`, új webhook, új `whsec_...`).
   A `npm run stripe:setup` az éles kulccsal is lefut (utána töröld a kulcsot a `.env`-ből).
3. Írd át a Worker két Stripe titkát az éles értékekre.

Kulcsok nélkül élesben nem lehet fizetni: az Előfizetés oldal ezt írja ki.

### 10.4 Automatikus számla: Számlázz.hu Számla Agent

1. Regisztrálj: **szamlazz.hu**, olyan csomaggal, amelyben benne van a **Számla Agent**. Töltsd ki a cégadatokat,
   a bankszámlát és a számlatömböt.
2. **Beállítások** → **Számla Agent kulcsok** (Agent kulcs) → **Új kulcs** → másold ki.
3. A Workerbe:
   - `SZAMLAZZ_AGENT_KEY` (Secret): a kulcs
   - `SZAMLAZZ_ESZAMLA` (Text): `false` (papír alapú, PDF), vagy `true`, ha e-számlát adsz ki és a csomagod engedi.
4. Ajánlott: **Beállítások** → **Rendelésszám ismétlődésének tiltása** bekapcsolva (plusz védelem a dupla számla ellen).
5. **Az első éles számlánál nézd meg a Számlázz.hu-ban:** fizetési mód „Bankkártya”, fizetettként jelölve, a vevő
   megkapta e-mailben, az összeg egyezik a Stripe-ban levonttal. A fizetési mód szövege a dokumentációban nem
   szerepel pontosan; ha más kell, a `src/lib/billing/szamlazz-xml.ts` fájlban egy helyen kell átírni.

Ha a számla nem készül el (pl. karbantartás), az alkalmazás e-mailt küld a `seller.ts`-ben megadott címre, és a Stripe
3 napig újrapróbálja. Ha addig sem sikerül, állítsd ki kézzel. Visszatérítésnél (Stripe **Refund**) e-mailt kapsz;
a számlát kézzel kell sztornózni.

### 10.5 Az összes titok egy helyen

| Név | Típus | Kötelező? | Honnan |
|---|---|---|---|
| `SESSION_SECRET` | Secret | igen | 5.1 lépés |
| `APP_URL` | Text | saját domainnél | 9. lépés |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Text, Secret | ajánlott | 10.1 |
| `RESEND_API_KEY`, `EMAIL_FROM` | Secret, Text | ajánlott | 10.2 |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Secret | fizetéshez | 10.3 |
| `SZAMLAZZ_AGENT_KEY`, `SZAMLAZZ_ESZAMLA` | Secret, Text | fizetéshez | 10.4 |
| `ANTHROPIC_API_KEY` | Secret | nem | 5.3 |

Titok soha ne kerüljön a GitHubra. A `.env` és a `.dev.vars` nincs gitben, a tesztek ezt ellenőrzik.

### 10.6 A béta vége (`eles-inditas` ág)

Az ügyfeleknek előzetes szólást ígértünk, ezért ez külön ágon vár: `BETA = false`, a kezdőlap fizetős szövegei, és egy
egyszer futtatandó SQL, amely minden meglévő felhasználónak 30 nap türelmi időt ad.

1. Értesítsd a felhasználókat (legalább 30 nappal előre, ahogy az ÁSZF írja).
2. A 10.0–10.4 lépések legyenek kész, a fizetés élesben kipróbálva.
3. Mentési pont (10.0 / 3. pont), majd a türelmi idő:
   ```
   git checkout eles-inditas
   npx wrangler d1 execute szakiajanlat --remote --file prisma/sql/beta-vege-turelmi-ido.sql
   ```
4. Beolvasztás:
   ```
   git checkout master
   git merge eles-inditas
   git push
   ```

### 10.7 Fizetés kipróbálása a saját gépeden

1. A `.env` fájlba: `DEV_BETA_OFF=1` (élesben ennek nincs hatása).
2. `npm run dev`, regisztrálj, **Profil** → **Előfizetés**.
3. Kulcs nélkül a teszt fizetés fut (nem terhel kártyát), a **Teszt eszközök** gombjaival eljátszható a fordulónap,
   a sikertelen terhelés és a lejárat, a **Teszt portál** pedig a lemondás.
4. Stripe teszt kulccsal is kipróbálható: a `.env`-be a két Stripe kulcs, és egy másik ablakban
   `stripe listen --forward-to localhost:3000/api/stripe/webhook` (Stripe CLI), amely kiírja a helyi `whsec_...` titkot.

---

## Hibaelhárítás

| Mit látsz | Mi a teendő |
|---|---|
| Telepítési hiba: `HIBA: A wrangler.jsonc-ben még a minta D1 azonosító…` | A 3.3 lépés kimaradt: írd be a Database ID-t a `wrangler.jsonc`-be. |
| Telepítési hiba: `The name in your Wrangler configuration file … must match the name of your Worker` | A Worker neve nem `szakiajanlat`. Vagy nevezd át a Workert, vagy írd át a `wrangler.jsonc` `"name"` sorát (két helyen: `"name"` és `"service"`) a Worker nevére. |
| Telepítési hiba a Node.js telepítésénél | **Settings** → **Build** → **Build variables and secrets** → add hozzá: `NODE_VERSION` = `24` → **Retry build**. |
| Telepítési hiba: `HIBA: … titok … .env` | Ez csak a saját gépen fordulhat elő: a `.env` fájlodban titok van. Töröld belőle (a titkok a Cloudflare-be valók). |
| Az oldal „Internal Server Error”-t ad, a **Logs** alatt: `SESSION_SECRET nincs beállítva` | Az 5.3 lépés hiányzik, vagy a mentés után nem volt **Deploy**. |
| A **Logs** alatt: `no such table` | A 6.2 lépés (migráció) kimaradt. |
| A demó gombok nem léptetnek be | A 6.3 lépés (demó adatok) kimaradt. |
| A logó feltöltése után a **Logs** alatt: `no such table: Upload` | Az új migráció nem futott le élesben: `npm run db:migrate:d1` (6.2 lépés). |
| Az oldal lassú vagy időnként hibát ad, a **Logs** alatt: `Exceeded CPU` / `exceeded resource limits` | Nincs bekapcsolva a Workers Paid csomag (3.1 lépés). |
| A Stripe-ban a webhook **400**-at kap | A `STRIPE_WEBHOOK_SECRET` nem az adott végpont titka (teszt és éles végpontnak külön titka van). |
| A Stripe-ban a webhook **500**-at kap | A Worker **Logs** alatt `[stripe:webhook]` vagy `[billing:alert]` sor mondja meg az okot. A Stripe magától újrapróbálja. |
| Fizetés után az Előfizetés oldalon „Késik” áll a számla mellett | A Számlázz.hu nem állította ki: a `seller.ts` e-mail címére levél ment a hibával (10.4 lépés). |
| `npx wrangler login` után `Not authenticated` | Futtasd újra a `npx wrangler login`-t, és a böngészőben kattints az **Allow** gombra. |

---

## Biztonsági tudnivalók a bétához

- **Titkok** (`SESSION_SECRET`, `ANTHROPIC_API_KEY`) csak a Cloudflare **Variables and Secrets** részébe kerüljenek, soha ne a GitHubra.
  A projekt tesztjei ellenőrzik, hogy a `.env`, `.dev.vars` és az adatbázis-fájlok ne kerülhessenek gitbe.
- **Belépési próbálkozások korlátozása:** az alkalmazás saját korlátja Cloudflare-en nem megbízható (sok párhuzamos példány fut).
  Ajánlott egy Cloudflare szabály a belépő oldalra: **Security** → **WAF** → **Rate limiting rules** → **Create rule** →
  feltétel: *URI Path* `equals` `/belepes` és *Request Method* `equals` `POST`, kb. **10 kérés / perc / IP**, művelet: **Block**.
  (Ehhez a domainnek a Cloudflare-en kell lennie, lásd 9. lépés.)
- **E-mail:** a Resend kulcsa nélkül nem megy e-mail (10.2 lépés). Az ügyfélnek a linket a saját telefonodról küldöd (SMS, e-mail, Viber), ahogy eddig.
- **Fizetés** a béta alatt ki van kapcsolva: mindenki ingyen használja, nincs lejárat. A béta vége az `eles-inditas` ágon vár (10.6 lépés).
- **Stripe, Számlázz.hu, Resend, Turnstile:** valódi fiókkal még nincs kipróbálva (10. lépés).
- **Mentés:** a D1 folyamatosan ment (**Time Travel**): a fizetős csomagon az utolsó 30 nap bármelyik percére vissza lehet állni.
  Visszaállítás a parancssorból (minden azóta történt változás elvész!):
  `npx wrangler d1 time-travel restore szakiajanlat --timestamp=2027-01-15T10:00:00+01:00`
  (az időpontot írd át arra, amikor még minden rendben volt).
