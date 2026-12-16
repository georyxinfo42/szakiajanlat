import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isTradeId, tradeLabel, type TradeId } from "@/lib/trades";
import { subscriptionState } from "@/lib/subscription";
import { getBaseUrl } from "@/lib/url";
import { SubmitButton } from "@/components/ui";
import { TEMPLATES, estimate } from "@/lib/calculator/templates";
import { bandDisplay } from "@/lib/calculator/band";
import {
  calculatorHealth,
  calculatorTrades,
  customerVatRate,
  loadCalculatorItems,
  priceMap,
  publicStatus,
  type PublicReason,
} from "@/lib/calculator/setup";
import { repairCalculator, setUpCalculator } from "./actions";
import { PriceReview, type ReviewItem } from "./price-review";
import { EnableToggle } from "./enable-toggle";
import { SharePanel } from "./share-panel";
import { PreviewSlider } from "./preview-slider";

/** The bands the customer would see along the template's first quantity question. */
function sliderBands(t: (typeof TEMPLATES)[TradeId], price: (k: string) => number, vat: number) {
  const band = (a: Record<string, string>) => {
    const e = estimate(t, a, price, vat);
    return bandDisplay(e.min, e.max).text;
  };
  const q = t.questions.find((x) => x.kind === "range" && (!x.show || x.show(t.defaults)));
  if (!q || q.kind !== "range") return { values: [0], texts: [band(t.defaults)], unit: "", start: 0 };
  let values: number[] = [];
  for (let v = q.min; v <= q.max + 1e-9; v += q.step) values.push(Math.round(v * 100) / 100);
  if (values.length > 60) {
    const n = values.length;
    values = Array.from({ length: 60 }, (_, i) => values[Math.round((i * (n - 1)) / 59)]);
  }
  const def = Number(t.defaults[q.id]);
  const start = Math.max(0, values.findIndex((v) => v >= def));
  return { values, texts: values.map((v) => band({ ...t.defaults, [q.id]: String(v) })), unit: q.unit, start };
}

export const metadata: Metadata = { title: "Árkalkulátor" };

const STATUS: Record<PublicReason, { label: string; tone: string }> = {
  OK: { label: "Működik", tone: "text-ok" },
  OFF: { label: "Kikapcsolva", tone: "text-ink-500" },
  UNCONFIRMED: { label: "Hagyd jóvá az árakat", tone: "acc" },
  BROKEN: { label: "Hiányzik egy tétel", tone: "text-bad" },
  PLAN: { label: "Kalkulátor csomag kell hozzá", tone: "acc" },
};

export default async function CalculatorSettingsPage({ searchParams }: PageProps<"/app/kalkulator">) {
  const user = await requireUser();
  const sp = await searchParams;
  const trades = await calculatorTrades(user.id, user.trade);
  const wanted = typeof sp.szakma === "string" && isTradeId(sp.szakma) ? sp.szakma : null;
  const trade: TradeId = wanted && trades.includes(wanted) ? wanted : isTradeId(user.trade) ? user.trade : trades[0];
  const sub = subscriptionState(user);
  const calc = await db.calculator.findUnique({ where: { userId_trade: { userId: user.id, trade } } });

  return (
    <div className="space-y-6">
      <PageHeader title="Árkalkulátor" back={{ href: "/app/profil", label: "Továbbiak" }}>
        <p className="mt-2 max-w-[40ch]">Egy link, ahol az ügyfél a te áraidból kap ársávot.</p>
        <Link href="/app/erdeklodok" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Érdeklődők
        </Link>
      </PageHeader>

      {!sub.canUseCalculator && (
        <p className="status-late">
          Kalkulátor csomag kell hozzá.{" "}
          <Link href="/app/elofizetes" className="text-ink-900 underline underline-offset-4">
            Csomagváltás
          </Link>
        </p>
      )}

      {trades.length > 1 && (
        <nav aria-label="Szakma" className="flex flex-wrap gap-x-4">
          {trades.map((t) => (
            <Link
              key={t}
              href={`/app/kalkulator?szakma=${t}`}
              aria-current={t === trade ? "page" : undefined}
              className={`flex min-h-11 items-center border-b-2 font-semibold ${
                t === trade ? "border-[#1d4ed8] text-[#1d4ed8]" : "border-transparent text-[#62666d]"
              }`}
            >
              {tradeLabel(t)}
            </Link>
          ))}
        </nav>
      )}

      {!calc ? (
        <section className="panel panel-pad space-y-3">
          <h2 className="section-title">{TEMPLATES[trade].heading}</h2>
          <p className="text-ink-500">Amíg jóvá nem hagyod az árakat, az ügyfél semmit nem lát.</p>
          <form action={setUpCalculator}>
            <input type="hidden" name="trade" value={trade} />
            <SubmitButton className="btn-primary w-full" pendingText="Beállítás…">
              Kalkulátor beállítása
            </SubmitButton>
          </form>
        </section>
      ) : (
        <CalculatorDetails user={user} calc={calc} trade={trade} />
      )}
    </div>
  );
}

async function CalculatorDetails({
  user,
  calc,
  trade,
}: {
  user: Awaited<ReturnType<typeof requireUser>>;
  calc: { id: string; slug: string; enabled: boolean; pricesConfirmedAt: Date | null; trade: string };
  trade: TradeId;
}) {
  const rows = await loadCalculatorItems(calc.id, trade);
  const status = publicStatus(calc, rows, user);
  const health = calculatorHealth(trade, rows);
  const t = TEMPLATES[trade];
  const link = `${await getBaseUrl()}/k/${calc.slug}`;
  const s = STATUS[status];

  const unique = new Map<string, ReviewItem>();
  for (const r of rows) if (r.item?.active) unique.set(r.item.id, r.item);
  const review = [...unique.values()];

  const prices = priceMap(rows);
  const slider = health.missing.length ? null : sliderBands(t, (k) => prices[k] ?? 0, customerVatRate(user));

  return (
    <>
      <section className="panel panel-pad space-y-4" aria-labelledby="status-h">
        <p className="eyebrow">{tradeLabel(trade)} kalkulátor</p>
        <h2 id="status-h" className={`mt-1 text-[30px] font-[750] ${s.tone}`}>
          {s.label}
        </h2>
        {status !== "PLAN" && status !== "BROKEN" && (calc.enabled || calc.pricesConfirmedAt) && (
          <EnableToggle trade={trade} enabled={calc.enabled} />
        )}
      </section>

      {health.missing.length > 0 && (
        <section className="panel panel-pad space-y-3" aria-labelledby="missing-h">
          <h2 id="missing-h" className="section-title text-bad">
            Hiányzó tételek
          </h2>
          <ul className="list-disc pl-5">
            {health.missingNames.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <form action={repairCalculator}>
            <input type="hidden" name="trade" value={trade} />
            <SubmitButton className="b p f" pendingText="Visszaállítás…">
              Visszaállítás induló árral
            </SubmitButton>
          </form>
          <p className="text-sm text-ink-500">Utána újra jóvá kell hagynod az árakat.</p>
        </section>
      )}

      <section className="space-y-3" aria-labelledby="prices-h">
        <h2 id="prices-h" className="section-title">
          Áraid <span className="text-base font-normal tracking-normal text-ink-500">(nettó, az árlistádat is átírja)</span>
        </h2>
        {calc.pricesConfirmedAt && <p className="status-ok text-sm">Jóváhagyva.</p>}
        <PriceReview trade={trade} items={review} confirmed={!!calc.pricesConfirmedAt} canConfirm={!health.missing.length} />
        {slider && (
          <div className="card py-4">
            <PreviewSlider {...slider} />
          </div>
        )}
      </section>

      <section className="panel panel-pad space-y-3" aria-labelledby="share-h">
        <h2 id="share-h" className="section-title">
          Link
        </h2>
        <p className="text-ink-500">Facebookra, Google-cégprofilba, SMS-be.</p>
        <SharePanel link={link} sellerName={user.companyName || user.name} />
        <Link href={`/k/${calc.slug}?elonezet=1`} className="btn-ghost" target="_blank">
          Előnézet
        </Link>
      </section>
    </>
  );
}
