import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { anonymizeOldLeads } from "@/lib/leads";
import { waitingNote } from "@/lib/status";
import { totalsOf } from "@/lib/quotes";
import { formatDate, formatDateTime, formatHuf } from "@/lib/format";
import { quoteReminderMessage } from "@/lib/messages";
import { customerLink, getBaseUrl } from "@/lib/url";
import { isTradeId } from "@/lib/trades";
import { TEMPLATES } from "@/lib/calculator/templates";
import { bandDisplay } from "@/lib/calculator/band";
import { Icon, Mark, type IconName } from "@/components/panels";
import { SubmitButton } from "@/components/ui";
import { makeQuoteFromLead } from "./erdeklodok/actions";
import { ReminderButton } from "./reminder-button";

export const metadata: Metadata = { title: "Ajánlatok" };

const ITEMS = { select: { quantity: true, materialUnitPrice: true, laborUnitPrice: true } } as const;
const QUOTE_SELECT = {
  id: true,
  number: true,
  title: true,
  status: true,
  sentAt: true,
  openedAt: true,
  decidedAt: true,
  reminderSentAt: true,
  createdAt: true,
  updatedAt: true,
  publicToken: true,
  discountPercent: true,
  vatMode: true,
  vatRate: true,
  items: ITEMS,
  customer: { select: { name: true, phone: true, email: true } },
} as const;

const TABS = [
  ["todo", "Teendő"],
  ["sent", "Elküldve"],
  ["done", "Kész"],
] as const;
type Tab = (typeof TABS)[number][0];

/** Each state's mark, as in the sample: the same icon and colour on every list. */
const MARK: Record<string, [IconName, number | null]> = {
  lead: ["calc", 230],
  note: ["bell", 60],
  late: ["clock", 60],
  DRAFT: ["pen", null],
  SENT: ["send", 250],
  OPENED: ["eye", 250],
  ACCEPTED: ["ok", 155],
  REJECTED: ["x", 25],
};

/**
 * The quote list is the home page: the amount waiting for an answer, then three tabs. "Teendő":
 * new enquiries, unread notifications, quotes to remind about and drafts. "Elküldve": waiting for
 * the customer. "Kész": accepted or declined, with a search.
 */
export default async function QuotesHomePage({ searchParams }: PageProps<"/app">) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t[0] === sp.f) ? (sp.f as Tab) : "todo";
  const q = tab === "done" && typeof sp.q === "string" ? sp.q.trim() : "";
  await checkInspectionReminders(user.id);
  await anonymizeOldLeads(user.id);
  const closedWhere = { userId: user.id, status: { in: ["ACCEPTED", "REJECTED"] } };
  const [leads, notifications, open, closed, closedCount] = await Promise.all([
    db.lead.findMany({
      where: { userId: user.id, readAt: null, anonymizedAt: null },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    db.notification.findMany({ where: { userId: user.id, readAt: null }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.quote.findMany({
      where: { userId: user.id, status: { in: ["DRAFT", "SENT", "OPENED"] } },
      select: QUOTE_SELECT,
      orderBy: { createdAt: "desc" },
    }),
    tab === "done"
      ? db.quote.findMany({
          where: {
            ...closedWhere,
            ...(q ? { OR: [{ number: { contains: q } }, { title: { contains: q } }, { customer: { name: { contains: q } } }] } : {}),
          },
          select: QUOTE_SELECT,
          orderBy: [{ decidedAt: "desc" }, { updatedAt: "desc" }],
          take: 50,
        })
      : Promise.resolve([]),
    db.quote.count({ where: closedWhere }),
  ]);
  const withTotals = <T extends Parameters<typeof totalsOf>[0]>(x: T) => ({ ...x, gross: totalsOf(x).gross });
  const drafts = open.filter((x) => x.status === "DRAFT").map(withTotals);
  const waiting = open
    .filter((x) => x.status !== "DRAFT")
    .map((x) => ({ ...withTotals(x), note: waitingNote(x) }))
    .sort((a, b) => (a.sentAt ?? a.createdAt).getTime() - (b.sentAt ?? b.createdAt).getTime());
  const late = waiting.filter((x) => x.note.late);
  const onCustomer = waiting.filter((x) => !x.note.late);
  const waitingSum = waiting.reduce((s, x) => s + x.gross, 0);
  const base = await getBaseUrl();
  const seller = user.companyName || user.name;
  const counts: Record<Tab, number> = {
    todo: leads.length + late.length + drafts.length + notifications.length,
    sent: onCustomer.length,
    done: closedCount,
  };
  const name = (x: { customer: { name: string } | null; title: string; number: string }) => x.customer?.name ?? (x.title || x.number);
  const work = (x: { customer: { name: string } | null; title: string; number: string }) =>
    x.customer ? x.title || x.number : x.number;
  const empty = <p className="ln text-[#5a665f]">Itt most nincs semmi.</p>;

  return (
    <>
      <h1 className="sr-only">Ajánlatok</h1>
      <div className="sum">
        <span>
          Válaszra vár<strong>{formatHuf(waitingSum)}</strong>
        </span>
        <span>{waiting.length} ajánlat</span>
      </div>

      <nav className="sw" aria-label="Ajánlatok szűrése">
        {TABS.map(([k, label]) => (
          <Link key={k} href={k === "todo" ? "/app" : `/app?f=${k}`} aria-current={k === tab ? "page" : undefined}>
            <span>
              {label}
              <b>{counts[k]}</b>
            </span>
          </Link>
        ))}
      </nav>

      {tab === "todo" && (
        <section className="card" aria-label="Teendő">
          {counts.todo === 0 && empty}
          {leads.map((l) => (
            <div key={l.id} className="lw">
              <Link href={`/app/erdeklodok/${l.id}`} className="ln">
                <Mark icon={MARK.lead[0]} hue={MARK.lead[1]} />
                <span className="g">
                  <b>{l.name}</b>
                  <small>{[isTradeId(l.trade) ? TEMPLATES[l.trade].quoteTitle : "", l.city].filter(Boolean).join(", ")}</small>
                  <small>Árat kért, {formatDateTime(l.createdAt)}</small>
                </span>
                <span className="r">
                  <b>{bandDisplay(l.bandMin, l.bandMax).text}</b>
                </span>
              </Link>
              {l.quoteId ? (
                <Link href={`/app/ajanlatok/${l.quoteId}`} className="b t s">
                  Megnyitás
                </Link>
              ) : (
                <form action={makeQuoteFromLead}>
                  <input type="hidden" name="id" value={l.id} />
                  <SubmitButton className="b t s" pendingText="…">
                    Ajánlat
                  </SubmitButton>
                </form>
              )}
            </div>
          ))}
          {notifications.map((n) => (
            <a key={n.id} href={`/app/ertesitesek/${n.id}`} className="ln">
              <Mark icon={MARK.note[0]} hue={MARK.note[1]} />
              <span className="g">
                <b>{n.message}</b>
                <small>{formatDateTime(n.createdAt)}</small>
              </span>
              <Icon name="ch" className="ch" />
            </a>
          ))}
          {late.map((x) => (
            <div key={x.id} className="lw flex flex-wrap items-center gap-x-2">
              <QuoteRow id={x.id} mark="late" name={name(x)} work={work(x)} gross={x.gross} note={`${x.note.text}, nem válaszolt`} />
              <ReminderButton
                quoteId={x.id}
                message={quoteReminderMessage({
                  customerName: x.customer?.name,
                  number: x.number,
                  link: customerLink(base, x.publicToken),
                  seller,
                })}
                subject={`Emlékeztető: árajánlat ${x.number}`}
                phone={x.customer?.phone ?? ""}
                email={x.customer?.email ?? ""}
              />
            </div>
          ))}
          {drafts.map((x) => (
            <div key={x.id} className="lw">
              <QuoteRow id={x.id} mark="DRAFT" name={name(x)} work={work(x)} gross={x.gross} note="Nincs elküldve" />
              <Link href={`/app/ajanlatok/${x.id}/szerkesztes`} className="b t s">
                Folytatás
              </Link>
            </div>
          ))}
        </section>
      )}

      {tab === "sent" && (
        <section className="card" aria-label="Elküldve">
          {onCustomer.length === 0 && empty}
          {onCustomer.map((x) => (
            <QuoteRow key={x.id} id={x.id} mark={x.status} name={name(x)} work={work(x)} gross={x.gross} note={x.note.text} />
          ))}
        </section>
      )}

      {tab === "done" && (
        <>
          <form className="sr mt-3.5" role="search">
            <Icon name="se" />
            <input type="hidden" name="f" value="done" />
            <input name="q" type="search" defaultValue={q} placeholder="Ügyfél, munka vagy szám" aria-label="Keresés a kész ajánlatok között" />
          </form>
          <section className="card !mt-0" aria-label="Kész">
            {closed.length === 0 && <p className="ln text-[#5a665f]">{q ? "Nincs találat." : "Itt most nincs semmi."}</p>}
            {closed.map((x) => {
              const ok = x.status === "ACCEPTED";
              return (
                <QuoteRow
                  key={x.id}
                  id={x.id}
                  mark={x.status}
                  name={name(x)}
                  work={work(x)}
                  gross={withTotals(x).gross}
                  note={`${ok ? "Elfogadta" : "Nem kérte"}${x.decidedAt ? `, ${formatDate(x.decidedAt)}` : ""}`}
                  tone={ok ? "ok" : "bad"}
                />
              );
            })}
          </section>
          <p className="mt-5 px-1">
            <Link href="/app/ajanlatok" className="inline-flex min-h-11 items-center font-semibold text-[#0b6b4b]">
              Összes ajánlat, szűrés állapot szerint
            </Link>
          </p>
        </>
      )}
    </>
  );
}

function QuoteRow({
  id,
  mark,
  name,
  work,
  gross,
  note,
  tone = "",
}: {
  id: string;
  mark: string;
  name: string;
  work: string;
  gross: number;
  note: string;
  tone?: string;
}) {
  const [icon, hue] = MARK[mark] ?? MARK.SENT;
  return (
    <Link href={`/app/ajanlatok/${id}`} className="ln">
      <Mark icon={icon} hue={hue} />
      <span className="g">
        <b>{name}</b>
        <small>{work}</small>
        <small className={tone}>{note}</small>
      </span>
      <span className="r">
        <b>{formatHuf(gross)}</b>
      </span>
    </Link>
  );
}
