import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { anonymizeOldLeads } from "@/lib/leads";
import { waitingNote } from "@/lib/status";
import { totalsOf } from "@/lib/quotes";
import { formatDateTime, formatHuf } from "@/lib/format";
import { quoteReminderMessage } from "@/lib/messages";
import { customerLink, getBaseUrl } from "@/lib/url";
import { isTradeId } from "@/lib/trades";
import { TEMPLATES, estimate } from "@/lib/calculator/templates";
import { bandDisplay } from "@/lib/calculator/band";
import { calculatorHealth, customerVatRate, loadCalculatorItems, priceMap } from "@/lib/calculator/setup";
import { initials, PIcon, Shape, TradePattern } from "@/components/panels";
import { ReminderButton } from "./reminder-button";
import { HomeCalc } from "./home-calc";

export const metadata: Metadata = { title: "Kezdőlap" };

/** The slider of the calculator panel: bands for the template's first quantity question. */
async function calculatorPreview(user: Awaited<ReturnType<typeof requireUser>>) {
  const calc = await db.calculator.findFirst({
    where: { userId: user.id, enabled: true },
    orderBy: { updatedAt: "desc" },
  });
  if (!calc || !isTradeId(calc.trade)) return null;
  const rows = await loadCalculatorItems(calc.id, calc.trade);
  if (calculatorHealth(calc.trade, rows).missing.length) return null;
  const t = TEMPLATES[calc.trade];
  const prices = priceMap(rows);
  const vat = customerVatRate(user);
  const band = (a: Record<string, string>) => {
    const e = estimate(t, a, (k) => prices[k] ?? 0, vat);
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

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <>
      <p className="mt-3 mb-4 max-w-[30ch] text-[17px] font-semibold">{text}</p>
      <Link href={href} className="pbtn">
        {cta}
      </Link>
    </>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  await checkInspectionReminders(user.id);
  await anonymizeOldLeads(user.id);
  const [newLeads, lead, unreadCount, unread, waitingRaw, quoteCount, customers, customerCount, catalog, catalogCount, vehicleCount, calc] =
    await Promise.all([
      db.lead.count({ where: { userId: user.id, readAt: null } }),
      db.lead
        .findFirst({ where: { userId: user.id, readAt: null, anonymizedAt: null }, orderBy: { createdAt: "desc" } })
        .then((l) => l ?? db.lead.findFirst({ where: { userId: user.id, anonymizedAt: null }, orderBy: { createdAt: "desc" } })),
      db.notification.count({ where: { userId: user.id, readAt: null } }),
      db.notification.findMany({ where: { userId: user.id, readAt: null }, orderBy: { createdAt: "desc" }, take: 3 }),
      db.quote.findMany({
        where: { userId: user.id, status: { in: ["SENT", "OPENED"] } },
        select: {
          id: true,
          number: true,
          title: true,
          status: true,
          sentAt: true,
          openedAt: true,
          reminderSentAt: true,
          createdAt: true,
          publicToken: true,
          discountPercent: true,
          vatMode: true,
          vatRate: true,
          items: { select: { quantity: true, materialUnitPrice: true, laborUnitPrice: true } },
          customer: { select: { name: true, phone: true, email: true } },
        },
      }),
      db.quote.count({ where: { userId: user.id } }),
      db.customer.findMany({ where: { userId: user.id }, select: { name: true }, orderBy: { createdAt: "desc" }, take: 3 }),
      db.customer.count({ where: { userId: user.id } }),
      db.catalogItem.findMany({
        where: { userId: user.id, active: true },
        select: { name: true, unit: true, materialPrice: true, laborPrice: true, trade: true },
        orderBy: { name: "asc" },
      }),
      db.catalogItem.count({ where: { userId: user.id, active: true } }),
      db.vehicle.count({ where: { userId: user.id } }),
      calculatorPreview(user),
    ]);
  const waiting = waitingRaw
    .map((q) => ({ ...q, gross: totalsOf(q).gross, note: waitingNote(q) }))
    // the ones needing a reminder first, then the longest waiting
    .sort((a, b) => Number(b.note.late) - Number(a.note.late) || (a.sentAt ?? a.createdAt).getTime() - (b.sentAt ?? b.createdAt).getTime());
  const waitingSum = waiting.reduce((s, q) => s + q.gross, 0);
  const priceItems = [...catalog.filter((c) => c.trade === user.trade), ...catalog.filter((c) => c.trade !== user.trade)].slice(0, 2);
  const base = await getBaseUrl();
  const seller = user.companyName || user.name;
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;

  return (
    <div className="home">
      <section className="pn c-or hero w2">
        <TradePattern trade={user.trade} />
        <h1 className="pbig">
          Új
          <br />
          ajánlat
        </h1>
        <div>
          <Link href="/app/ajanlatok/uj?diktal=1" className="pbtn">
            <PIcon name="mic" />
            Bemondom
          </Link>
          <Link href="/app/ajanlatok/uj" className="pbtn w">
            Beírom
          </Link>
        </div>
      </section>

      <section className="pn c-nv w2">
        <Shape color="nv" size={190} />
        <h2>
          <Link href="/app/ajanlatok" className="stretch">
            Válaszra vár
          </Link>
        </h2>
        {waiting.length > 0 ? (
          <>
            <strong className="pbig sum">{formatHuf(waitingSum)}</strong>
            <ul>
              {waiting.slice(0, 2).map((q) => (
                <li key={q.id}>
                  <Link href={`/app/ajanlatok/${q.id}`} className="min-w-0">
                    <b className="block truncate">{q.customer?.name ?? (q.title || q.number)}</b>
                    <span className="pm">
                      {formatHuf(q.gross)}, {q.note.text.toLowerCase()}
                    </span>
                  </Link>
                  {q.note.late && (
                    <ReminderButton
                      quoteId={q.id}
                      message={quoteReminderMessage({
                        customerName: q.customer?.name,
                        number: q.number,
                        link: customerLink(base, q.publicToken),
                        seller,
                      })}
                      subject={`Emlékeztető: árajánlat ${q.number}`}
                      phone={q.customer?.phone ?? ""}
                      email={q.customer?.email ?? ""}
                    />
                  )}
                </li>
              ))}
            </ul>
            {waiting.length > 2 && (
              <p className="pm relative mt-1">
                és még {waiting.length - 2} ajánlat
              </p>
            )}
          </>
        ) : quoteCount === 0 ? (
          <>
            <p className="mt-3 mb-4 max-w-[30ch] text-[17px] font-semibold">Itt látod, mennyi pénz vár az ügyfeleid válaszára.</p>
            <Link href="/app/ajanlatok/uj" className="pbtn o">
              Első ajánlat
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 mb-4 max-w-[30ch] text-[17px] font-semibold">Most egyik ajánlatod sem vár válaszra.</p>
            <Link href="/app/ajanlatok" className="pbtn w">
              Ajánlatok
            </Link>
          </>
        )}
      </section>

      <section className="pn c-ye w2">
        <Shape color="ye" size={165} />
        {newLeads > 0 && <span className="dot">{newLeads} új</span>}
        <h2>
          <Link href="/app/erdeklodok" className="stretch">
            Érdeklődők
          </Link>
        </h2>
        {lead ? (
          <>
            <p className="pbig lt">{lead.name}</p>
            <p className="pm">
              {[isTradeId(lead.trade) ? TEMPLATES[lead.trade].quoteTitle : "", lead.city, formatDateTime(lead.createdAt)].filter(Boolean).join(", ")}
            </p>
            <Link href={`/app/erdeklodok/${lead.id}`} className="pbtn f mt-5">
              Ajánlat neki
            </Link>
          </>
        ) : (
          <Empty text="Ha valaki kitölti a kalkulátorodat, itt jelenik meg." href="/app/kalkulator" cta="Kalkulátor" />
        )}
      </section>

      <section className="pn c-bl w2">
        <Shape color="bl" size={140} />
        <h2>
          <Link href="/app/kalkulator" className="stretch">
            Kalkulátor
          </Link>
        </h2>
        {calc ? (
          <HomeCalc {...calc} />
        ) : (
          <Empty text="Egy link, ahol az ügyfél a te áraidból látja, kb. mennyibe kerül a munka." href="/app/kalkulator" cta="Beállítom" />
        )}
      </section>

      <section className="pn c-pi w2s">
        <Shape color="pi" size={120} />
        <h2>
          <Link href="/app/ugyfelek" className="stretch">
            Ügyfelek
          </Link>
        </h2>
        {customerCount > 0 ? (
          <>
            <div className="avs">
              {customers.map((c, i) => (
                <span key={i} className={`av a${i}`} aria-hidden="true">
                  {initials(c.name)}
                </span>
              ))}
            </div>
            <p className="pm">{customerCount} ügyfél</p>
          </>
        ) : (
          <Empty text="Még nincs ügyfeled." href="/app/ugyfelek/uj" cta="Új ügyfél" />
        )}
      </section>

      <section className="pn c-gr w2s">
        <Shape color="gr" size={110} />
        <h2>
          <Link href="/app/arlista" className="stretch">
            Árlista
          </Link>
        </h2>
        {catalogCount > 0 ? (
          <>
            <div className="mini">
              {priceItems.map((c) => (
                <p key={c.name}>
                  {c.name}
                  <b>
                    {formatHuf(c.materialPrice + c.laborPrice)} / {c.unit}
                  </b>
                </p>
              ))}
            </div>
            <p className="pm mt-1">{catalogCount} tétel</p>
          </>
        ) : (
          <Empty text="Még üres az árlistád." href="/app/arlista" cta="Árlista" />
        )}
      </section>

      <section className={`pn c-gy ${showVehicles ? "w2s" : "w2"}`}>
        <Shape color="gy" size={110} />
        {unreadCount > 0 && <span className="dot">{unreadCount} új</span>}
        <h2>
          <Link href="/app/ertesitesek" className="stretch">
            Értesítések
          </Link>
        </h2>
        {unread.length > 0 ? (
          <div className="mini">
            {unread.map((n) => (
              <p key={n.id} className="relative z-[1]">
                <a href={`/app/ertesitesek/${n.id}`} className="block truncate font-semibold">
                  {n.message}
                </a>
              </p>
            ))}
          </div>
        ) : (
          <Empty text="Itt látod, ha valaki megnyitja vagy elfogadja az ajánlatodat." href="/app/ertesitesek" cta="Értesítések" />
        )}
      </section>

      {showVehicles && (
        <section className="pn c-gy w2s">
          <Shape color="gy" size={110} />
          <h2>
            <Link href="/app/jarmuvek" className="stretch">
              Járművek
            </Link>
          </h2>
          {vehicleCount > 0 ? (
            <p className="pbig lt">{vehicleCount} jármű</p>
          ) : (
            <Empty text="Itt tartod számon az autókat és a műszaki vizsgát." href="/app/jarmuvek/uj" cta="Új jármű" />
          )}
        </section>
      )}
    </div>
  );
}
