# SzakiAjánlat

Mobilbarát webapp (PWA) magyar szakembereknek (burkoló, festő, villanyszerelő, vízszerelő, gipszkartonos, kőműves, autószerelő …): árajánlat percek alatt – diktálás, tételes ajánlat a saját árakból, PDF, ügyfél-link elfogadás/elutasítással.

## Követelmények
- Node.js 20+ (fejlesztve: Node 26)
- Nincs szükség külső fiókra vagy kulcsra.

## Indítás (fejlesztői mód)

```bash
npm install          # telepítés (+ prisma generate)
cp .env.example .env # ha még nincs .env
npm run setup        # adatbázis migrálás + demó adatok
npm run dev          # http://localhost:3000
```

## Demó belépés

`npm run setup` (vagy `npm run db:seed`) két kitalált demó fiókot hoz létre ajánlatokkal minden állapotban
(piszkozat, elküldve, megnyitva, elfogadva, elutasítva), ügyfelekkel és – a szerelőnél – járművekkel
(az egyiknek 30 napon belül lejár a műszaki vizsgája, egy már lejárt).

| Fiók | E-mail | Jelszó |
|---|---|---|
| Burkoló (Kovács Bence, alanyi adómentes) | `burkolo@demo.szakiajanlat.hu` | `demo1234` |
| Autószerelő (Varga Zoltán, 27% ÁFA) | `szerelo@demo.szakiajanlat.hu` | `demo1234` |

A belépő oldalon (`/belepes`) egy gombnyomással is be lehet lépni a demó fiókokba.
A seed újrafuttatása visszaállítja a demó fiókokat (más felhasználók adatait nem érinti).

## Parancsok
| Parancs | Leírás |
|---|---|
| `npm run dev` | fejlesztői szerver |
| `npm run build` / `npm start` | éles build / futtatás |
| `npm run lint` | ESLint |
| `npm test` | unit tesztek (Vitest) |
| `npm run db:migrate` | migrációk futtatása |
| `npm run db:seed` | demó adatok betöltése |
| `npm run preview` | Cloudflare Worker build + helyi előnézet (http://localhost:8787, helyi D1/R2) |
| `npm run secret` | új, véletlenszerű `SESSION_SECRET` |
| `npm run db:migrate:d1` / `db:seed:d1` | migráció / demó adatok az éles D1 adatbázisra (`wrangler login` után) |
| `npm run db:migrate:d1:local` / `db:seed:d1:local` | ugyanez a helyi előnézet D1 adatbázisára |
| `npm run deploy` | telepítés a saját gépről (általában nem kell: a GitHubra feltöltés magától telepít) |

## Élesítés (Cloudflare Workers)

Nyilvános béta: Cloudflare Workers (OpenNext), D1 adatbázis (a logók is ebben vannak).
Lépésről lépésre, programozói tudás nélkül: **[DEPLOY.md](DEPLOY.md)**.
Kompatibilitás, méret és a fizetős csomag (Workers Paid, 5 USD/hó) indoklása: `PROGRESS.md`.

## Környezeti változók
- `DATABASE_URL` – SQLite fájl (alapértelmezés: `file:./dev.db`)
- `ANTHROPIC_API_KEY` – opcionális; ha be van állítva, a diktált szöveget a Claude API értelmezi, különben a beépített szabályalapú magyar értelmező.
- `APP_URL` – a nyilvános alap-URL az ügyfél-linkekhez.
- `SESSION_SECRET` – élesben kötelező (min. 32 karakter, `npm run secret`); fejlesztésben nem kell.
- A logók az adatbázisban vannak (`Upload` tábla), külön fájltárhely (R2) nem kell.

Minden változó magyarázattal: `.env.example` (fejlesztés) és `.dev.vars.example` (Worker-előnézet).
Élesben a titkokat a Cloudflare felületén kell beállítani, nem fájlban.

E-mail/SMS küldés interfész mögött van; fejlesztői módban csak a konzolra naplóz.
