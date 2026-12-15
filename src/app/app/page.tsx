import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { anonymizeOldLeads } from "@/lib/leads";
import { waitingNote } from "@/lib/status";
import { totalsOf } from "@/lib/quotes";
import { formatHuf } from "@/lib/format";
import { quoteReminderMessage } from "@/lib/messages";
import { customerLink, getBaseUrl } from "@/lib/url";
import { tradeLabel } from "@/lib/trades";
import { CarIcon, DocIcon, InboxIcon, ListIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { ReminderButton } from "./reminder-button";

export const metadata: Metadata = { title: "Kezdőlap" };

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const CalcIcon: Icon = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
  </svg>
);
const SlidersIcon: Icon = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </svg>
);

const tileCls =
  "relative flex min-h-[132px] flex-col justify-between rounded-[24px] p-4 transition-transform duration-150 active:scale-[0.97] sm:min-h-[150px]";

function Tile({ href, Icon, title, sub, badge }: { href: string; Icon: Icon; title: string; sub: ReactNode; badge?: number }) {
  return (
    <Link href={href} className={`${tileCls} bg-white hover:bg-[#fafaf8]`}>
      <Icon className="h-[26px] w-[26px]" />
      {badge ? (
        <span className="absolute top-3.5 right-3.5 min-w-[26px] rounded-xl bg-brand-600 px-2 text-center text-[15px] leading-[26px] font-bold">
          {badge} új
        </span>
      ) : null}
      <span>
        <b className="block text-lg leading-tight font-bold tracking-[-0.01em]">{title}</b>
        <span className="text-[15px] text-ink-500">{sub}</span>
      </span>
    </Link>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  await checkInspectionReminders(user.id);
  await anonymizeOldLeads(user.id);
  const [newLeads, unread, all, customerCount, catalogCount, calcOn, vehicleCount] = await Promise.all([
    db.lead.count({ where: { userId: user.id, readAt: null } }),
    db.notification.findMany({ where: { userId: user.id, readAt: null }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.quote.findMany({
      where: { userId: user.id },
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
      orderBy: { createdAt: "desc" },
    }),
    db.customer.count({ where: { userId: user.id } }),
    db.catalogItem.count({ where: { userId: user.id, active: true } }),
    db.calculator.count({ where: { userId: user.id, enabled: true } }),
    db.vehicle.count({ where: { userId: user.id } }),
  ]);
  const waiting = all
    .filter((q) => q.status === "SENT" || q.status === "OPENED")
    .map((q) => ({ ...q, gross: totalsOf(q).gross }))
    // oldest first: the ones waiting longest need a reminder first
    .sort((a, b) => (a.sentAt ?? a.createdAt).getTime() - (b.sentAt ?? b.createdAt).getTime());
  const waitingSum = waiting.reduce((s, q) => s + q.gross, 0);
  const late = waiting.filter((q) => waitingNote(q).late);
  const base = await getBaseUrl();
  const seller = user.companyName || user.name;
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;
  const hasTodo = late.length > 0 || unread.length > 0;

  return (
    <div>
      <h1 className="sr-only">Kezdőlap</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link href="/app/ajanlatok/uj" className={`${tileCls} col-span-2 bg-brand-600 hover:bg-[#ff8640]`}>
          <PlusIcon className="h-[38px] w-[38px]" strokeWidth={2.6} />
          <b className="display text-[26px]">Új ajánlat</b>
        </Link>
        <Link href="/app/ajanlatok" className={`${tileCls} col-span-2 bg-ink-900 text-white`}>
          <span className="text-[15px] text-[#bbb]">Válaszra vár</span>
          <span>
            <strong className="display block text-[clamp(34px,10vw,44px)] leading-none whitespace-nowrap">{formatHuf(waitingSum)}</strong>
            <span className="text-[15px] text-[#bbb]">{waiting.length} ajánlat</span>
          </span>
        </Link>
        <Tile href="/app/ajanlatok" Icon={DocIcon} title="Ajánlatok" sub={`${all.length} ajánlat`} />
        <Tile href="/app/erdeklodok" Icon={InboxIcon} title="Érdeklődők" sub="Kalkulátorból" badge={newLeads} />
        <Tile href="/app/ugyfelek" Icon={UsersIcon} title="Ügyfelek" sub={`${customerCount} ügyfél`} />
        <Tile href="/app/arlista" Icon={ListIcon} title="Árlista" sub={`${catalogCount} tétel`} />
        <Tile
          href="/app/kalkulator"
          Icon={CalcIcon}
          title="Kalkulátor"
          sub={calcOn > 0 ? <span className="status-ok">Bekapcsolva</span> : "Kikapcsolva"}
        />
        {showVehicles && <Tile href="/app/jarmuvek" Icon={CarIcon} title="Járművek" sub={`${vehicleCount} jármű`} />}
        <Tile href="/app/profil" Icon={SlidersIcon} title="Beállítások" sub={seller || tradeLabel(user.trade)} />
      </div>

      <h2 className="mx-1 mt-6 mb-2 text-[15px] font-semibold tracking-normal text-ink-500 [font-stretch:100%]">Teendő</h2>
      <ul className="hover-list" aria-label="Teendő">
        {late.map((q) => {
          const note = waitingNote(q);
          return (
            <li key={q.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <Link href={`/app/ajanlatok/${q.id}`} className="min-w-0 flex-1">
                <b className="block truncate font-semibold">{q.customer?.name ?? (q.title || q.number)}</b>
                <span className="block text-[15px] status-late">
                  {formatHuf(q.gross)}, {note.text}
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
            </li>
          );
        })}
        {unread.map((n) => (
          <li key={n.id}>
            <a href={`/app/ertesitesek/${n.id}`} className="hover-row flex items-center font-semibold">
              {n.message}
            </a>
          </li>
        ))}
        {!hasTodo && <li className="flex min-h-[60px] items-center px-4 text-ink-500">Most nincs teendőd.</li>}
        <li>
          <Link href="/app/ertesitesek" className="hover-row flex items-center font-semibold">
            Összes értesítés
          </Link>
        </li>
      </ul>
    </div>
  );
}
