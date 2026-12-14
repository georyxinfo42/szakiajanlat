import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRADES, tradeLabel } from "@/lib/trades";
import {
  AddDefaultItems,
  CatalogItemRow,
  NewCatalogItem,
} from "./catalog-forms";
import { DEFAULT_CATALOG, defaultCategory } from "@/lib/catalog-defaults";
import type { TradeId } from "@/lib/trades";
import { loadTradeDefaults } from "./actions";
import { SubmitButton } from "@/components/ui";

export const metadata: Metadata = { title: "Árlista" };

export default async function CatalogPage({
  searchParams,
}: PageProps<"/app/arlista">) {
  const user = await requireUser();
  const sp = await searchParams;
  const groups = await db.catalogItem.groupBy({
    by: ["trade"],
    where: { userId: user.id },
    _count: true,
  });
  const trades = Array.from(
    new Set([user.trade, ...groups.map((g) => g.trade)]),
  );
  const requested = typeof sp.szakma === "string" ? sp.szakma : "";
  const trade = trades.includes(requested) ? requested : user.trade;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const items = await db.catalogItem.findMany({
    where: { userId: user.id, trade, ...(q ? { name: { contains: q } } : {}) },
    orderBy: { name: "asc" },
  });
  const missingTrades = TRADES.filter((t) => !trades.includes(t.id));

  // group by the default catalog's categories (in its order), own items last
  const OWN = "Saját tételek";
  const order = Array.from(
    new Set((DEFAULT_CATALOG[trade as TradeId] ?? []).map((d) => d.category)),
  );
  const byCat = new Map<string, typeof items>();
  for (const it of items) {
    const cat = it.category || defaultCategory(trade, it.name) || OWN;
    byCat.set(cat, [...(byCat.get(cat) ?? []), it]);
  }
  const rank = (c: string) =>
    c === OWN ? 1e6 : order.indexOf(c) === -1 ? 1e5 : order.indexOf(c);
  const grouped = [...byCat.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Árlistám</h1>
        <p className="text-base text-ink-700">
          Állítsd be a saját áraidat, az ajánlatok ezekből készülnek. Minden ár
          nettó.
        </p>
      </div>

      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-ink-800">
        Az alapárak tájékoztató jellegűek, írd át őket a saját áraidra.
      </p>

      {trades.length > 1 && (
        <nav
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          aria-label="Szakmák"
        >
          {trades.map((t) => (
            <Link
              key={t}
              href={`/app/arlista?szakma=${t}`}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
                t === trade
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-slate-300 bg-white text-ink-700"
              }`}
            >
              {tradeLabel(t)}
            </Link>
          ))}
        </nav>
      )}

      <form className="flex gap-2" role="search">
        <input type="hidden" name="szakma" value={trade} />
        <input
          name="q"
          defaultValue={q}
          placeholder="Keresés a tételek között…"
          className="input"
          aria-label="Keresés"
        />
        <button className="btn-secondary shrink-0">Keres</button>
      </form>

      <NewCatalogItem trade={trade} />

      {items.length === 0 ? (
        <div className="card text-center text-ink-700">
          {q
            ? "Nincs találat."
            : `Még nincs tételed a(z) ${tradeLabel(trade)} szakmában.`}
          {!q && (
            <form action={loadTradeDefaults} className="mt-3">
              <input type="hidden" name="trade" value={trade} />
              <SubmitButton className="btn-primary" pendingText="Betöltés…">
                Alap árlista betöltése
              </SubmitButton>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([cat, list]) => (
            <section key={cat} aria-label={cat}>
              <h2 className="mb-2 text-lg font-bold">
                {cat}{" "}
                <span className="text-sm font-normal text-ink-600">
                  ({list.length})
                </span>
              </h2>
              <ul className="space-y-3">
                {list.map((it) => (
                  <li key={it.id}>
                    <CatalogItemRow
                      item={{
                        id: it.id,
                        name: it.name,
                        unit: it.unit,
                        materialPrice: it.materialPrice,
                        laborPrice: it.laborPrice,
                        keywords: it.keywords,
                        trade: it.trade,
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {items.length > 0 && !q && DEFAULT_CATALOG[trade as TradeId] && (
        <AddDefaultItems trade={trade} />
      )}

      {missingTrades.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-base font-semibold">
            Más szakma árlistájának betöltése
          </summary>
          <form action={loadTradeDefaults} className="mt-3 flex gap-2">
            <select name="trade" className="input" aria-label="Szakma">
              {missingTrades.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <SubmitButton className="btn-secondary shrink-0" pendingText="…">
              Betöltés
            </SubmitButton>
          </form>
        </details>
      )}
    </div>
  );
}
