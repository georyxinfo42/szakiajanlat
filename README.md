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

## Parancsok
| Parancs | Leírás |
|---|---|
| `npm run dev` | fejlesztői szerver |
| `npm run build` / `npm start` | éles build / futtatás |
| `npm run lint` | ESLint |
| `npm test` | unit tesztek (Vitest) |
| `npm run db:migrate` | migrációk futtatása |
| `npm run db:seed` | demó adatok betöltése |

## Környezeti változók
- `DATABASE_URL` – SQLite fájl (alapértelmezés: `file:./dev.db`)
- `ANTHROPIC_API_KEY` – opcionális; ha be van állítva, a diktált szöveget a Claude API értelmezi, különben a beépített szabályalapú magyar értelmező.
- `APP_URL` – a nyilvános alap-URL az ügyfél-linkekhez.

E-mail/SMS küldés interfész mögött van; fejlesztői módban csak a konzolra naplóz.
