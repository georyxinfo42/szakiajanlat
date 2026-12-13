# PROGRESS

## Döntések / Decisions
- Next.js App Router + TS + Tailwind + Prisma (SQLite). Auth: own bcrypt-less scrypt hashing (node:crypto) + signed session cookie stored in DB (simplest, no deps).

## Log
- 1.1 kész: Next 16.5 + Tailwind 4 + Prisma 7 (better-sqlite3 adapter) + Vitest. Teljes séma előre megtervezve (User, Session, CatalogItem, Customer, Vehicle, Quote, QuoteItem, Notification). Döntés: `cacheComponents` kikapcsolva (minden oldal felhasználó-függő, a klasszikus dinamikus modell a legegyszerűbb). Következő: regisztráció/belépés.
- 1.2 kész: regisztráció/belépés/kilépés (scrypt jelszó-hash, DB session, cookie-ban csak a token, DB-ben sha256). proxy.ts optimista átirányítás, requireUser() minden védett oldalon. Böngészőben letesztelve. Következő: profil.
