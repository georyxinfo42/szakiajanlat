import type { Metadata } from "next";
import { GroupHeading, PageHeader } from "@/components/panels";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOwnQuote, toPdfQuote, totalsOf } from "@/lib/quotes";
import { pdfFileName } from "@/lib/pdf/file-name";
import { PdfButton } from "@/components/pdf-button";
import { formatDate, formatDateTime, formatHuf } from "@/lib/format";
import { customerLink, getBaseUrl } from "@/lib/url";
import { quoteReminderMessage, quoteShareMessage } from "@/lib/messages";
import { daysSince, needsReminder } from "@/lib/status";
import { QUOTE_STATUSES, statusLabel } from "@/lib/quote-number";
import { ConfirmForm, SubmitButton } from "@/components/ui";
import { StatusBadge } from "@/components/status-badge";
import {
  QuoteItemsList,
  QuoteTotalsBox,
  VehicleInfo,
} from "@/components/quote-document";
import { deleteQuote, duplicateQuoteAction, setQuoteStatus } from "../actions";
import { SendPanel, SendSheet } from "./send-panel";
import { ReminderPanel } from "./reminder-panel";

export const metadata: Metadata = { title: "Ajánlat" };

export default async function QuotePage({
  params,
  searchParams,
}: PageProps<"/app/ajanlatok/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sendNow = (await searchParams).kuldes === "1";
  const q = await getOwnQuote(user.id, id);
  if (!q) notFound();
  const pdfQuote = toPdfQuote(q, user);
  const totals = totalsOf(q);
  const link = customerLink(await getBaseUrl(), q.publicToken);
  const seller = user.companyName || user.name;
  const history = [
    { label: "Létrehozva", at: q.createdAt },
    { label: "Elküldve", at: q.sentAt },
    { label: "Ügyfél megnyitotta", at: q.openedAt },
    {
      label: q.status === "REJECTED" ? "Elutasítva" : "Elfogadva",
      at: q.decidedAt,
    },
  ].filter((h) => h.at);

  const lastEvent = history.at(-1)!;

  const sendProps = {
    quoteId: q.id,
    link,
    subject: `Árajánlat ${q.number}${q.title ? `: ${q.title}` : ""}`,
    message: quoteShareMessage({
      customerName: q.customer?.name,
      title: q.title,
      link,
      seller,
    }),
    phone: q.customer?.phone ?? "",
    email: q.customer?.email ?? "",
  };

  return (
    <>
      <PageHeader lift title={q.customer?.name ?? (q.title || "Árajánlat")} back={{ href: "/app", label: "Ajánlatok" }}>
        <strong>{formatHuf(totals.gross)}</strong>
        <p>
          {q.number} · {statusLabel(q.status)}
        </p>
      </PageHeader>

      <section aria-labelledby="quote-h" className="card lift pt-4 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="quote-h" className="text-[19px] font-[750] [overflow-wrap:anywhere]">
              {q.title || "Árajánlat"}
            </h2>
            <StatusBadge status={q.status} />
            {q.customer ? (
              <Link href={`/app/ugyfelek/${q.customer.id}`} className="mt-1 block text-[#62666d] underline-offset-4 [overflow-wrap:anywhere] hover:underline">
                {[q.customer.name, q.customer.address].filter(Boolean).join(", ")}
              </Link>
            ) : (
              <p className="mt-1 text-[#62666d]">Nincs ügyfél megadva.</p>
            )}
          </div>
          {pdfQuote.seller.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pdfQuote.seller.logoUrl} alt={`${seller} logója`} className="h-12 w-12 shrink-0 object-contain" />
          )}
        </div>
        {q.vehicle && (
          <div className="mt-3">
            <VehicleInfo vehicle={q.vehicle} odometerKm={q.odometerKm} />
          </div>
        )}
        <div className="mt-4">
          <QuoteItemsList items={q.items} />
          <QuoteTotalsBox totals={totals} vatMode={q.vatMode} />
        </div>
        <p className="mt-4 text-[15px] text-[#62666d]">
          {lastEvent.label}: {formatDateTime(lastEvent.at)}
          {q.validUntil && ` · Érvényes: ${formatDate(q.validUntil)}`}
        </p>
        {q.notes && <p className="mt-3 whitespace-pre-line">{q.notes}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link href={`/app/ajanlatok/${q.id}/szerkesztes`} className="b t">
            Módosítás
          </Link>
          <Link href={`/app/ajanlatok/${q.id}?kuldes=1`} className="b p" scroll={false}>
            Küldés
          </Link>
        </div>
      </section>

      {q.customerComment && (
        <div className="notice mt rounded-[18px]">
          <p className={`text-sm font-semibold ${q.status === "REJECTED" ? "bad" : "ok"}`}>Az ügyfél megjegyzése:</p>
          <p className="whitespace-pre-line">{q.customerComment}</p>
        </div>
      )}

      {needsReminder(q) && (
        <ReminderPanel
          quoteId={q.id}
          daysWaiting={daysSince(q.sentAt ?? q.createdAt)}
          message={quoteReminderMessage({
            customerName: q.customer?.name,
            number: q.number,
            link,
            seller,
          })}
          subject={`Emlékeztető: árajánlat ${q.number}`}
          phone={q.customer?.phone ?? ""}
          email={q.customer?.email ?? ""}
        />
      )}

      <GroupHeading>Küldés az ügyfélnek</GroupHeading>
      <SendPanel {...sendProps} />

      <GroupHeading>PDF</GroupHeading>
      <section className="card grid grid-cols-2 gap-2 py-4">
        <PdfButton quote={pdfQuote} fileName={pdfFileName(q.number)} mode="open">
          PDF megnyitása
        </PdfButton>
        <PdfButton quote={pdfQuote} fileName={pdfFileName(q.number)}>
          PDF letöltése
        </PdfButton>
      </section>

      <GroupHeading id="hist-h">Előzmények</GroupHeading>
      <section className="card pb-4" aria-labelledby="hist-h">
        <ol>
          {history.map((h) => (
            <li key={h.label} className="flex justify-between gap-3 border-b border-[#e6e7ea] py-2.5">
              <span>{h.label}</span>
              <span className="text-right text-[#62666d]">{formatDateTime(h.at)}</span>
            </li>
          ))}
        </ol>
        <form action={setQuoteStatus} className="mt-3">
          <input type="hidden" name="id" value={q.id} />
          <label htmlFor="status" className="label">
            Állapot kézzel, ha telefonon válaszolt
          </label>
          <div className="flex gap-2">
            <select id="status" name="status" defaultValue={q.status} className="fi">
              {QUOTE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {statusLabel(st)}
                </option>
              ))}
            </select>
            <SubmitButton className="b t shrink-0" pendingText="…">
              Beállít
            </SubmitButton>
          </div>
        </form>
      </section>

      <div className="mt flex flex-wrap justify-between gap-3">
        <form action={duplicateQuoteAction}>
          <input type="hidden" name="id" value={q.id} />
          <SubmitButton className="btn-ghost" pendingText="Másolás…">
            Másolat készítése
          </SubmitButton>
        </form>
        <ConfirmForm action={deleteQuote} message={`Biztosan törlöd a(z) ${q.number} ajánlatot?`}>
          <input type="hidden" name="id" value={q.id} />
          <SubmitButton className="btn-ghost text-bad" pendingText="Törlés…">
            Ajánlat törlése
          </SubmitButton>
        </ConfirmForm>
      </div>

      {sendNow && <SendSheet {...sendProps} />}
    </>
  );
}
