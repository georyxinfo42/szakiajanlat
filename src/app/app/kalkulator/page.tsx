import type { Metadata } from "next";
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

export const metadata: Metadata = { title: "Árkalkulátor" };

const STATUS: Record<PublicReason, { label: string; text: string; tone: string }> = {
  OK: { label: "Működik", text: "Az ügyfeleid a linken ársávot kapnak, és visszahívást kérhetnek.", tone: "border-green-200 bg-green-50" },
  OFF: { label: "Kikapcsolva", text: "A link most szünetel. Az ügyfél egy udvarias üzenetet és a telefonszámodat látja.", tone: "border-slate-200 bg-slate-50" },
  UNCONFIRMED: {
    label: "Árak jóváhagyásra várnak",
    text: "Nézd át az árakat lent, és nyomd meg az „Ezek az én áraim” gombot. Addig az ügyfél nem lát árat.",
    tone: "border-amber-200 bg-amber-50",
  },
  BROKEN: {
    label: "Leállt: hiányzó tételek",
    text: "Az árlistádból töröltél olyan tételt, ami a kalkulátorhoz kell. Állítsd vissza, vagy a link szünetel.",
    tone: "border-red-200 bg-red-50",
  },
  PLAN: {
    label: "Csomag szükséges",
    text: "A kalkulátor a Kalkulátor csomag része. Amíg nincs ilyen előfizetésed, a link szünetel.",
    tone: "border-amber-200 bg-amber-50",
  },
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
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Árkalkulátor</h1>
      <p className="text-ink-700">
        Saját link, ahol az ügyfél pár kérdés után ársávot lát a <strong>te áraidból</strong>, és visszahívást kérhet. A kérések az{" "}
        <Link href="/app/erdeklodok" className="font-semibold text-brand-700 underline">
          Érdeklődők
        </Link>{" "}
        közé kerülnek.
      </p>

      {!sub.canUseCalculator && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
          A kalkulátor a <strong>Kalkulátor</strong> csomag része.{" "}
          <Link href="/app/elofizetes" className="font-semibold underline">
            Csomagváltás
          </Link>
        </p>
      )}

      {trades.length > 1 && (
        <nav aria-label="Szakma" className="flex flex-wrap gap-2">
          {trades.map((t) => (
            <Link
              key={t}
              href={`/app/kalkulator?szakma=${t}`}
              aria-current={t === trade ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${
                t === trade ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-300 bg-white text-ink-700"
              }`}
            >
              {tradeLabel(t)}
            </Link>
          ))}
        </nav>
      )}

      {!calc ? (
        <section className="card space-y-3">
          <h2 className="text-lg font-bold">{TEMPLATES[trade].heading}</h2>
          <p className="text-ink-700">
            A kalkulátor {Object.keys(TEMPLATES[trade].items).length} tételt használ az árlistádból ({tradeLabel(trade)}). Ami
            hiányzik, azt induló mintaárral felvesszük az árlistádba. Az ügyfél semmit nem lát, amíg át nem nézed és jóvá nem
            hagyod az árakat.
          </p>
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
  const example = health.missing.length ? null : estimate(t, t.defaults, (k) => prices[k] ?? 0, customerVatRate(user));

  return (
    <>
      <section className={`card space-y-2 ${s.tone}`} aria-labelledby="status-h">
        <p className="text-sm font-semibold text-ink-700 uppercase">{tradeLabel(trade)} kalkulátor</p>
        <h2 id="status-h" className="text-2xl font-bold">
          {s.label}
        </h2>
        <p>{s.text}</p>
        {status !== "PLAN" && status !== "BROKEN" && (calc.enabled || calc.pricesConfirmedAt) && (
          <EnableToggle trade={trade} enabled={calc.enabled} />
        )}
      </section>

      {health.missing.length > 0 && (
        <section className="card space-y-2 border-red-200" aria-labelledby="missing-h">
          <h2 id="missing-h" className="text-lg font-bold text-red-700">
            Hiányzó tételek
          </h2>
          <ul className="list-disc pl-5">
            {health.missingNames.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <form action={repairCalculator}>
            <input type="hidden" name="trade" value={trade} />
            <SubmitButton className="btn-primary w-full" pendingText="Visszaállítás…">
              Visszaállítás induló árral
            </SubmitButton>
          </form>
          <p className="text-sm text-ink-500">Utána újra jóvá kell hagynod az árakat.</p>
        </section>
      )}

      <section className="card space-y-3" aria-labelledby="prices-h">
        <h2 id="prices-h" className="text-lg font-bold">
          1. Nézd át az árakat
        </h2>
        <p className="text-ink-700">
          Ezek a tételek az árlistádból jönnek (nettó egységárak). Amit itt átírsz, az az árlistádban is megváltozik. Az ügyfél
          bruttó ársávot lát a te ÁFA-beállításod szerint.
        </p>
        {calc.pricesConfirmedAt ? (
          <p className="text-sm font-semibold text-green-800">Jóváhagyva. Ha átírsz egy árat, a kalkulátor azonnal azt használja.</p>
        ) : (
          <p className="text-sm font-semibold text-amber-800">Még nincs jóváhagyva: ezek induló mintaárak is lehetnek.</p>
        )}
        <PriceReview trade={trade} items={review} confirmed={!!calc.pricesConfirmedAt} canConfirm={!health.missing.length} />
        {example && (
          <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-ink-700">
            Például az alapválaszokkal az ügyfél ezt látná: <strong>{bandDisplay(example.min, example.max).text}</strong>
          </p>
        )}
      </section>

      <section className="card space-y-3" aria-labelledby="share-h">
        <h2 id="share-h" className="text-lg font-bold">
          2. Oszd meg a linket
        </h2>
        <SharePanel link={link} sellerName={user.companyName || user.name} />
        <Link href={`/k/${calc.slug}?elonezet=1`} className="btn-secondary w-full" target="_blank">
          Előnézet (ahogy az ügyfél látja)
        </Link>
        <div className="space-y-1 text-sm text-ink-700">
          <p className="font-semibold">Hová teheted ki?</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>A Facebook-oldalad gombjához vagy egy bejegyzésbe („Mennyibe kerül? Számolja ki itt”).</li>
            <li>A Google-cégprofilodba, weboldal helyett vagy mellé.</li>
            <li>SMS-ben vagy Messengeren annak, aki árat kérdez.</li>
            <li>A QR-kódot a furgonra, névjegyre, szórólapra.</li>
          </ul>
        </div>
      </section>
    </>
  );
}
