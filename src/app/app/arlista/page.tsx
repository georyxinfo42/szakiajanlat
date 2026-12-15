import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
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
    <div className="space-y-5">
      <div className="-mb-3"><BackLink href="/app" label="Kezdőlap" /></div>
      <div>
        <h1 className="page-title">Árlistám</h1>
        <p className="mt-3 text-ink-500">Nettó árak. Írd át a sajátodra.</p>
      </div>

      {trades.length > 1 && (
        <nav
          className="-mx-4 flex gap-4 overflow-x-auto px-4"
          aria-label="Szakmák"
        >
          {trades.map((t) => (
            <Link
              key={t}
              href={`/app/arlista?szakma=${t}`}
              aria-current={t === trade ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center border-b-2 font-semibold ${
                t === trade ? "border-ink-900" : "border-transparent text-ink-500"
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
        <div className="panel panel-pad text-ink-700">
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
        <div className="space-y-8 pt-2">
          {grouped.map(([cat, list]) => (
            <section key={cat} aria-label={cat}>
              <h2 className="mb-2 section-title">
                {cat}{" "}
                <span className="text-sm font-normal text-ink-500">
                  ({list.length})
                </span>
              </h2>
              <ul className="rows">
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
        <details className="panel px-5 py-1 md:px-7">
          <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold">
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
