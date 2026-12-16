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
import { AppLogo, GroupHeading, Icon, Monogram } from "@/components/panels";
import { SubmitButton } from "@/components/ui";
import { BetaBadge } from "@/components/beta-badge";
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

/** The quote list is the home page: what needs you, what waits for the customer, what is closed. */
export default async function QuotesHomePage() {
  const user = await requireUser();
  await checkInspectionReminders(user.id);
  await anonymizeOldLeads(user.id);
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
    db.quote.findMany({
      where: { userId: user.id, status: { in: ["ACCEPTED", "REJECTED"] } },
      select: QUOTE_SELECT,
      orderBy: [{ decidedAt: "desc" }, { updatedAt: "desc" }],
      take: 5,
    }),
    db.quote.count({ where: { userId: user.id, status: { in: ["ACCEPTED", "REJECTED"] } } }),
  ]);
  const withTotals = <T extends Parameters<typeof totalsOf>[0]>(q: T) => ({ ...q, gross: totalsOf(q).gross });
  const drafts = open.filter((q) => q.status === "DRAFT").map(withTotals);
  const waiting = open
    .filter((q) => q.status !== "DRAFT")
    .map((q) => ({ ...withTotals(q), note: waitingNote(q) }))
    .sort((a, b) => (a.sentAt ?? a.createdAt).getTime() - (b.sentAt ?? b.createdAt).getTime());
  const late = waiting.filter((q) => q.note.late);
  const onCustomer = waiting.filter((q) => !q.note.late);
  const waitingSum = waiting.reduce((s, q) => s + q.gross, 0);
  const base = await getBaseUrl();
  const seller = user.companyName || user.name;
  const todo = leads.length + late.length + drafts.length + notifications.length;
  const name = (q: { customer: { name: string } | null; title: string; number: string }) => q.customer?.name ?? (q.title || q.number);
  const work = (q: { customer: { name: string } | null; title: string; number: string }) =>
    q.customer ? q.title || q.number : q.number;

  return (
    <>
      <div className="hero">
        <div className="top lgo">
          <AppLogo badge={<BetaBadge className="!text-white/80" />} />
        </div>
        <h1>Válaszra vár</h1>
        <strong>{formatHuf(waitingSum)}</strong>
        {waiting.length > 0 && <p>{waiting.length} ajánlat</p>}
      </div>

      <section className="card lift" aria-labelledby="todo-h">
        {todo === 0 ? (
          <>
            <GroupHeading id="todo-h">Most nincs teendőd</GroupHeading>
            <p className="sub pb-3.5">Ha valaki válaszol vagy árat kér, itt látod.</p>
          </>
        ) : (
          <>
            <GroupHeading id="todo-h" count={todo}>
              Rád vár
            </GroupHeading>
            {leads.map((l) => (
              <div key={l.id} className="act">
                <Link href={`/app/erdeklodok/${l.id}`} className="ln">
                  <Monogram name={l.name} />
                  <span className="g">
                    <b>{l.name}</b>
                    <small>{[isTradeId(l.trade) ? TEMPLATES[l.trade].quoteTitle : "", l.city].filter(Boolean).join(", ")}</small>
                    <small className="font-[650] text-[#15171a]">{bandDisplay(l.bandMin, l.bandMax).text}</small>
                    <small>Árat kért, {formatDateTime(l.createdAt)}</small>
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
            {late.map((q) => (
              <div key={q.id} className="act flex-wrap">
                <Link href={`/app/ajanlatok/${q.id}`} className="ln">
                  <Monogram name={name(q)} />
                  <span className="g">
                    <b>{name(q)}</b>
                    <small>{work(q)}</small>
                    <small className="font-[650] text-[#15171a]">{formatHuf(q.gross)}</small>
                    <small>{q.note.text}, nem válaszolt</small>
                  </span>
                </Link>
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
              </div>
            ))}
            {drafts.map((q) => (
              <div key={q.id} className="act">
                <Link href={`/app/ajanlatok/${q.id}`} className="ln">
                  <Monogram name={name(q)} />
                  <span className="g">
                    <b>{name(q)}</b>
                    <small>{work(q)}</small>
                    {q.gross > 0 && <small className="font-[650] text-[#15171a]">{formatHuf(q.gross)}</small>}
                    <small>Nincs elküldve</small>
                  </span>
                </Link>
                <Link href={`/app/ajanlatok/${q.id}/szerkesztes`} className="b t s">
                  Folytatás
                </Link>
              </div>
            ))}
            {notifications.map((n) => (
              <div key={n.id} className="act">
                <a href={`/app/ertesitesek/${n.id}`} className="ln">
                  <span className="g">
                    <b className="!text-base">{n.message}</b>
                    <small>{formatDateTime(n.createdAt)}</small>
                  </span>
                </a>
                <a href={`/app/ertesitesek/${n.id}`} className="b t s">
                  Megnézem
                </a>
              </div>
            ))}
          </>
        )}
      </section>

      {onCustomer.length > 0 && (
        <>
          <GroupHeading count={onCustomer.length}>Ügyfélre vár</GroupHeading>
          <section className="card">
            {onCustomer.map((q) => (
              <QuoteRow key={q.id} href={`/app/ajanlatok/${q.id}`} name={name(q)} work={work(q)} gross={q.gross} note={q.note.text} />
            ))}
          </section>
        </>
      )}

      {closedCount > 0 && (
        <>
          <GroupHeading count={closedCount}>Lezárva</GroupHeading>
          <section className="card">
            {closed.map((q) => {
              const g = withTotals(q).gross;
              const ok = q.status === "ACCEPTED";
              return (
                <QuoteRow
                  key={q.id}
                  href={`/app/ajanlatok/${q.id}`}
                  name={name(q)}
                  work={work(q)}
                  gross={g}
                  note={`${ok ? "Elfogadta" : "Nem kérte"}${q.decidedAt ? `, ${formatDate(q.decidedAt)}` : ""}`}
                  tone={ok ? "ok" : "bad"}
                />
              );
            })}
            <Link href="/app/ajanlatok" className="ln font-bold text-[#1d4ed8]">
              <span className="g">Összes ajánlat, keresés</span>
              <Icon name="ch" className="ch" />
            </Link>
          </section>
        </>
      )}

      {closedCount === 0 && open.length > 0 && (
        <p className="mt-6 px-1">
          <Link href="/app/ajanlatok" className="font-semibold text-[#1d4ed8] underline underline-offset-4">
            Összes ajánlat, keresés
          </Link>
        </p>
      )}
    </>
  );
}

function QuoteRow({
  href,
  name,
  work,
  gross,
  note,
  tone = "",
}: {
  href: string;
  name: string;
  work: string;
  gross: number;
  note: string;
  tone?: string;
}) {
  return (
    <Link href={href} className="ln">
      <Monogram name={name} />
      <span className="g">
        <b>{name}</b>
        <small>{work}</small>
        <small className={tone}>{note}</small>
      </span>
      <span className="r">
        <b>{formatHuf(gross)}</b>
      </span>
      <Icon name="ch" className="ch" />
    </Link>
  );
}
