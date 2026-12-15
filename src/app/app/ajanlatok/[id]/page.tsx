import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOwnQuote, toPdfQuote, totalsOf } from "@/lib/quotes";
import { pdfFileName } from "@/lib/pdf/file-name";
import { PdfButton } from "@/components/pdf-button";
import { formatDate, formatDateTime } from "@/lib/format";
import { customerLink, getBaseUrl } from "@/lib/url";
import { quoteReminderMessage, quoteShareMessage } from "@/lib/messages";
import { daysSince, needsReminder } from "@/lib/status";
import { QUOTE_STATUSES, statusLabel } from "@/lib/quote-number";
import { BackLink } from "@/components/back-link";
import { ConfirmForm, SubmitButton } from "@/components/ui";
import { StatusBadge } from "@/components/status-badge";
import {
  QuoteItemsList,
  QuoteTotalsBox,
  VehicleInfo,
} from "@/components/quote-document";
import { deleteQuote, duplicateQuoteAction, setQuoteStatus } from "../actions";
import { SendPanel } from "./send-panel";
import { ReminderPanel } from "./reminder-panel";

export const metadata: Metadata = { title: "Ajánlat" };

export default async function QuotePage({
  params,
}: PageProps<"/app/ajanlatok/[id]">) {
  const user = await requireUser();
  const { id } = await params;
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <BackLink href="/app/ajanlatok" label="Ajánlatok" />
        <Link href={`/app/ajanlatok/${q.id}/szerkesztes`} className="btn-ghost">
          Szerkesztés
        </Link>
      </div>

      <section aria-labelledby="quote-h">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">
              {q.number} · <StatusBadge status={q.status} />
            </p>
            <h1 id="quote-h" className="mt-1 text-2xl [overflow-wrap:anywhere]">
              {q.title || "Árajánlat"}
            </h1>
            {q.customer ? (
              <Link href={`/app/ugyfelek/${q.customer.id}`} className="text-ink-500 underline-offset-4 hover:underline">
                {[q.customer.name, q.customer.address].filter(Boolean).join(", ")}
              </Link>
            ) : (
              <p className="text-ink-500">Nincs ügyfél megadva.</p>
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
        <p className="mt-4 text-[15px] text-ink-500">
          {lastEvent.label}: {formatDateTime(lastEvent.at)}
          {q.validUntil && ` · Érvényes: ${formatDate(q.validUntil)}`}
        </p>
        {q.notes && <p className="mt-3 whitespace-pre-line">{q.notes}</p>}
      </section>

      {q.customerComment && (
        <div className={`notice ${q.status === "REJECTED" ? "border-bad" : "border-ok"}`}>
          <p className="text-sm font-semibold">Az ügyfél megjegyzése:</p>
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

      <SendPanel
        quoteId={q.id}
        link={link}
        subject={`Árajánlat ${q.number}${q.title ? `: ${q.title}` : ""}`}
        message={quoteShareMessage({
          customerName: q.customer?.name,
          title: q.title,
          link,
          seller,
        })}
        phone={q.customer?.phone ?? ""}
        email={q.customer?.email ?? ""}
      />

      <section className="space-y-2 border-t border-line pt-4">
        <h2 className="text-xl">PDF</h2>
        <div className="grid grid-cols-2 gap-2">
          <PdfButton quote={pdfQuote} fileName={pdfFileName(q.number)} mode="open">
            PDF megnyitása
          </PdfButton>
          <PdfButton quote={pdfQuote} fileName={pdfFileName(q.number)}>
            PDF letöltése
          </PdfButton>
        </div>
      </section>

      <section className="space-y-3 border-t border-line pt-4" aria-labelledby="hist-h">
        <h2 id="hist-h" className="text-xl">
          Előzmények
        </h2>
        <ol className="rows">
          {history.map((h) => (
            <li key={h.label} className="flex justify-between gap-3 py-2.5">
              <span>{h.label}</span>
              <span className="text-ink-500">{formatDateTime(h.at)}</span>
            </li>
          ))}
        </ol>
        <form action={setQuoteStatus}>
          <input type="hidden" name="id" value={q.id} />
          <label htmlFor="status" className="label">
            Állapot kézzel, ha telefonon válaszolt
          </label>
          <div className="flex gap-2">
            <select id="status" name="status" defaultValue={q.status} className="input">
              {QUOTE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {statusLabel(st)}
                </option>
              ))}
            </select>
            <SubmitButton className="btn-secondary shrink-0" pendingText="…">
              Beállít
            </SubmitButton>
          </div>
        </form>
      </section>

      <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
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
    </div>
  );
}
