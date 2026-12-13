# PROGRESS

## Döntések / Decisions
- Next.js App Router + TS + Tailwind + Prisma (SQLite). Auth: own bcrypt-less scrypt hashing (node:crypto) + signed session cookie stored in DB (simplest, no deps).

## Log
- 1.1 kész: Next 16.5 + Tailwind 4 + Prisma 7 (better-sqlite3 adapter) + Vitest. Teljes séma előre megtervezve (User, Session, CatalogItem, Customer, Vehicle, Quote, QuoteItem, Notification). Döntés: `cacheComponents` kikapcsolva (minden oldal felhasználó-függő, a klasszikus dinamikus modell a legegyszerűbb). Következő: regisztráció/belépés.
- 1.2 kész: regisztráció/belépés/kilépés (scrypt jelszó-hash, DB session, cookie-ban csak a token, DB-ben sha256). proxy.ts optimista átirányítás, requireUser() minden védett oldalon. Böngészőben letesztelve. Következő: profil.
- 1.3 kész: profil oldal (név, cég, adószám normalizálással, cím, telefon, szakma, ÁFA mód: 27%/AAM/egyéb kulcs, logó feltöltés PNG/JPG/WEBP max 500 KB, data URL-ként a DB-ben – nincs fájltároló). Kijelentkezés gomb. Következő: árlista.
- 1.4 kész: alap árlisták 11 szakmára (burkoló, festő, villany, víz, gipszkarton, kőműves, autószerelő + tetőfedő, ács, kertész, klíma) kulcsszavakkal a diktálás-értelmezőhöz. Árlista oldal: szakma-fülek, keresés, szerkesztés, új tétel, törlés, más szakma betöltése. Formázó segédek (1 234 567 Ft, ÉÉÉÉ.HH.NN.) tesztekkel. Következő: autószerelő járművek + műszaki vizsga emlékeztető.
- 1.6 kész (1.5 előtt, mert a járművek ügyfélhez kötődnek): ügyféllista kereséssel, új/szerkesztés/törlés (megerősítéssel), ügyfél oldalon ajánlatai és járművei, hívás gomb. Következő: 1.5 járművek.
- 1.5 kész: járművek (rendszám normalizálás, gyártmány, típus, évjárat, km, műszaki lejárat, tulajdonos). Lusta „cron”: a főoldal megnyitásakor checkInspectionReminders() 30 nappal a lejárat előtt egyszeri értesítést hoz létre (kulccsal deduplikálva). „Emlékeztető küldése” gomb az üzenetküldő interfészen át (fejlesztésben konzolra naplóz). Jármű kiválasztása az ajánlatban a 2.1-ben jön. Következő: 2.1 ajánlatkészítő.
