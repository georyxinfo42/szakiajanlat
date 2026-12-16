import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRADES, tradeLabel } from "@/lib/trades";
import {
  AddDefaultItems,
  CatalogItemRow,
  NewCatalogItem,
} from "./catalog-forms";
import { DEFAULT_CATALOG } from "@/lib/catalog-defaults";
import { groupCatalog } from "@/lib/catalog-groups";
import type { TradeId } from "@/lib/trades";
import { loadTradeDefaults } from "./actions";
import { SubmitButton } from "@/components/ui";

export const metadata: Metadata = { title: "Áraim" };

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

  const grouped = groupCatalog(items, trade);

  return (
    <div className="space-y-4">
      <PageHeader title="Áraim">
        <p className="mt-1">Nettó árak. Írd át a sajátodra.</p>
      </PageHeader>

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
                t === trade ? "border-[#0b6b4b] text-[#0b6b4b]" : "border-transparent text-[#62666d]"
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
          className="fi"
          aria-label="Keresés"
        />
        <button className="b p shrink-0">Keres</button>
      </form>

      <NewCatalogItem trade={trade} />

      {items.length === 0 ? (
        <div className="card py-4">
          {q
            ? "Nincs találat."
            : `Még nincs tételed a(z) ${tradeLabel(trade)} szakmában.`}
          {!q && (
            <form action={loadTradeDefaults} className="mt-3">
              <input type="hidden" name="trade" value={trade} />
              <SubmitButton className="b p" pendingText="Betöltés…">
                Alap árlista betöltése
              </SubmitButton>
            </form>
          )}
        </div>
      ) : (
        <div>
          {grouped.map((g) => (
            <section key={g.title} aria-label={g.title} className="card cat">
              <h2 className="ct">
                {g.title}{" "}
                <span>{g.items.length} tétel</span>
              </h2>
              <ul>
                {g.items.map((it) => (
                  <li key={it.id} className="border-b border-[#e6e7ea] last:border-b-0">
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
          <summary className="flex min-h-12 cursor-pointer items-center">
            Más szakma árlistájának betöltése
          </summary>
          <form action={loadTradeDefaults} className="flex gap-2 pb-4">
            <select name="trade" className="fi" aria-label="Szakma">
              {missingTrades.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <SubmitButton className="b t shrink-0" pendingText="…">
              Betöltés
            </SubmitButton>
          </form>
        </details>
      )}
    </div>
  );
}
