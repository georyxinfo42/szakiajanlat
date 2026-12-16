import type { Metadata } from "next";
import Link from "next/link";
import { GroupMark, Icon } from "@/components/panels";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRADES, tradeLabel } from "@/lib/trades";
import { AddDefaultItems, CatalogItemRow, ChipFocus, NewCatalogItem, PriceSearch } from "./catalog-forms";
import { DEFAULT_CATALOG } from "@/lib/catalog-defaults";
import { groupCatalog } from "@/lib/catalog-groups";
import { isMaterialGroup } from "@/lib/marks";
import type { TradeId } from "@/lib/trades";
import { loadTradeDefaults } from "./actions";
import { SubmitButton } from "@/components/ui";

export const metadata: Metadata = { title: "Áraim" };

type Row = { id: string; name: string; unit: string; materialPrice: number; laborPrice: number; keywords: string; trade: string };
const row = (it: Row): Row => ({
  id: it.id,
  name: it.name,
  unit: it.unit,
  materialPrice: it.materialPrice,
  laborPrice: it.laborPrice,
  keywords: it.keywords,
  trade: it.trade,
});

/**
 * The price list: a search, a Munka / Anyagok switch and the groups as tiles. A tile opens the
 * group's items, with the other groups above it. Items are edited, and new ones added, where they are.
 */
export default async function CatalogPage({ searchParams }: PageProps<"/app/arlista">) {
  const user = await requireUser();
  const sp = await searchParams;
  const groups = await db.catalogItem.groupBy({ by: ["trade"], where: { userId: user.id }, _count: true });
  const trades = Array.from(new Set([user.trade, ...groups.map((g) => g.trade)]));
  const requested = typeof sp.szakma === "string" ? sp.szakma : "";
  const trade = trades.includes(requested) ? requested : user.trade;

  const items = await db.catalogItem.findMany({ where: { userId: user.id, trade }, orderBy: { name: "asc" } });
  const grouped = groupCatalog(items, trade);
  const open = grouped.find((g) => g.title === sp.csoport);
  const missingTrades = TRADES.filter((t) => !trades.includes(t.id));

  const href = (p: Record<string, string>) => {
    const u = new URLSearchParams(trade !== user.trade ? { szakma: trade, ...p } : p).toString();
    return `/app/arlista${u ? `?${u}` : ""}`;
  };
  const work = grouped.filter((g) => !isMaterialGroup(g.title));
  const material = grouped.filter((g) => isMaterialGroup(g.title));
  const matLabel = material[0]?.title ?? (trade === "autoszerelo" ? "Alkatrészek" : "Anyagok");
  const mode = sp.mod === "a" ? "a" : "m";

  const list = (g: { title: string; items: Row[] }) => (
    <>
      <div className="card">
        {g.items.map((it) => (
          <CatalogItemRow key={it.id} item={row(it)} group={g.title} />
        ))}
      </div>
      <NewCatalogItem trade={trade} group={g.title} />
    </>
  );
  const tiles = (gs: typeof grouped) => (
    <div className="ti2">
      {gs.map((g) => (
        <Link key={g.title} href={href({ csoport: g.title })} className="tl">
          <GroupMark group={g.title} />
          <span>
            <b>{g.title}</b>
            <small>{g.items.length} tétel</small>
          </span>
        </Link>
      ))}
    </div>
  );

  if (open) {
    return (
      <>
        <Link href={href(isMaterialGroup(open.title) ? { mod: "a" } : {})} className="bk">
          <Icon name="bk" />
          Áraim
        </Link>
        <nav className="ch2" aria-label="Csoportok">
          {grouped.map((g) => (
            <Link key={g.title} href={href({ csoport: g.title })} aria-current={g === open ? "page" : undefined}>
              <GroupMark group={g.title} />
              {g.title}
            </Link>
          ))}
        </nav>
        <ChipFocus />
        <div className="hh">
          <GroupMark group={open.title} />
          <h1>{open.title}</h1>
        </div>
        {list(open)}
      </>
    );
  }

  return (
    <>
      <h1 className="ttl">Áraim</h1>

      {trades.length > 1 && (
        <nav className="ch2 mb-3" aria-label="Szakmák">
          {trades.map((t) => (
            <Link key={t} href={`/app/arlista?szakma=${t}`} aria-current={t === trade ? "page" : undefined} className="!pl-3.5">
              {tradeLabel(t)}
            </Link>
          ))}
        </nav>
      )}

      {items.length === 0 ? (
        <div className="card py-4">
          Még nincs tételed a(z) {tradeLabel(trade)} szakmában.
          <form action={loadTradeDefaults} className="mt-3">
            <input type="hidden" name="trade" value={trade} />
            <SubmitButton className="b p" pendingText="Betöltés…">
              Alap árlista betöltése
            </SubmitButton>
          </form>
        </div>
      ) : (
        <PriceSearch items={grouped.flatMap((g) => g.items.map((it) => ({ item: row(it), group: g.title })))}>
          <nav className="sw" aria-label="Munka vagy anyag">
            <Link href={href({})} aria-current={mode === "m" ? "page" : undefined}>
              Munka
            </Link>
            <Link href={href({ mod: "a" })} aria-current={mode === "a" ? "page" : undefined}>
              {matLabel}
            </Link>
          </nav>
          {mode === "m" ? (
            tiles(work)
          ) : material.length === 1 ? (
            list(material[0])
          ) : material.length > 1 ? (
            tiles(material)
          ) : (
            <>
              <div className="card">
                <p className="ln text-[#5a665f]">Nincs még {matLabel.toLowerCase()} tételed.</p>
              </div>
              <NewCatalogItem trade={trade} group={matLabel} />
            </>
          )}
        </PriceSearch>
      )}

      {items.length > 0 && DEFAULT_CATALOG[trade as TradeId] && <AddDefaultItems trade={trade} />}

      {missingTrades.length > 0 && (
        <details className="card">
          <summary className="flex min-h-12 cursor-pointer items-center">Más szakma árlistájának betöltése</summary>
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
    </>
  );
}
