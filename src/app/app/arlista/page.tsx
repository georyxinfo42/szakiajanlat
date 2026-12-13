import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRADES, tradeLabel } from "@/lib/trades";
import { CatalogItemRow, NewCatalogItem } from "./catalog-forms";
import { loadTradeDefaults } from "./actions";
import { SubmitButton } from "@/components/ui";

export const metadata: Metadata = { title: "Árlista" };

export default async function CatalogPage({ searchParams }: PageProps<"/app/arlista">) {
  const user = await requireUser();
  const sp = await searchParams;
  const groups = await db.catalogItem.groupBy({ by: ["trade"], where: { userId: user.id }, _count: true });
  const trades = Array.from(new Set([user.trade, ...groups.map((g) => g.trade)]));
  const requested = typeof sp.szakma === "string" ? sp.szakma : "";
  const trade = trades.includes(requested) ? requested : user.trade;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const items = await db.catalogItem.findMany({
    where: { userId: user.id, trade, ...(q ? { name: { contains: q } } : {}) },
    orderBy: { name: "asc" },
  });
  const missingTrades = TRADES.filter((t) => !trades.includes(t.id));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Árlistám</h1>
        <p className="text-base text-ink-700">Állítsd be a saját áraidat – az ajánlatok ezekből készülnek. Minden ár nettó.</p>
      </div>

      {trades.length > 1 && (
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Szakmák">
          {trades.map((t) => (
            <Link
              key={t}
              href={`/app/arlista?szakma=${t}`}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
                t === trade ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-ink-700"
              }`}
            >
              {tradeLabel(t)}
            </Link>
          ))}
        </nav>
      )}

      <form className="flex gap-2" role="search">
        <input type="hidden" name="szakma" value={trade} />
        <input name="q" defaultValue={q} placeholder="Keresés a tételek között…" className="input" aria-label="Keresés" />
        <button className="btn-secondary shrink-0">Keres</button>
      </form>

      <NewCatalogItem trade={trade} />

      {items.length === 0 ? (
        <div className="card text-center text-ink-700">
          {q ? "Nincs találat." : `Még nincs tételed a(z) ${tradeLabel(trade)} szakmában.`}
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
        <ul className="space-y-3">
          {items.map((it) => (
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
      )}

      {missingTrades.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-base font-semibold">Más szakma árlistájának betöltése</summary>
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
