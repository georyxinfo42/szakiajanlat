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

  return (
    <div className="space-y-5">
      <BackLink href="/app/ajanlatok" label="Ajánlatok" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {pdfQuote.seller.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pdfQuote.seller.logoUrl}
              alt={`${seller} logója`}
              className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
            />
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{q.number}</h1>
            {q.title && <p className="text-base text-ink-700">{q.title}</p>}
          </div>
        </div>
        <StatusBadge status={q.status} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link
          href={`/app/ajanlatok/${q.id}/szerkesztes`}
          className="btn-secondary"
        >
          Szerkesztés
        </Link>
        <PdfButton
          quote={pdfQuote}
          fileName={pdfFileName(q.number)}
          mode="open"
        >
          PDF megnyitása
        </PdfButton>
        <PdfButton quote={pdfQuote} fileName={pdfFileName(q.number)}>
          PDF letöltése
        </PdfButton>
        <form action={duplicateQuoteAction}>
          <input type="hidden" name="id" value={q.id} />
          <SubmitButton className="btn-secondary w-full" pendingText="Másolás…">
            Másolat készítése
          </SubmitButton>
        </form>
      </div>

      {q.customerComment && (
        <div
          className={`rounded-xl px-4 py-3 text-base ${
            q.status === "REJECTED"
              ? "bg-red-50 text-red-900"
              : "bg-green-50 text-green-900"
          }`}
        >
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
        subject={`Árajánlat ${q.number}${q.title ? ` – ${q.title}` : ""}`}
        message={quoteShareMessage({
          customerName: q.customer?.name,
          title: q.title,
          link,
          seller,
        })}
        phone={q.customer?.phone ?? ""}
        email={q.customer?.email ?? ""}
      />

      <section className="card space-y-2">
        <h2 className="text-sm font-semibold text-ink-500 uppercase">Ügyfél</h2>
        {q.customer ? (
          <Link href={`/app/ugyfelek/${q.customer.id}`} className="block">
            <span className="block text-base font-semibold underline">
              {q.customer.name}
            </span>
            <span className="block text-sm text-ink-700">
              {[q.customer.phone, q.customer.email, q.customer.address]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </Link>
        ) : (
          <p className="text-ink-700">Nincs ügyfél megadva.</p>
        )}
        {q.vehicle && (
          <div className="border-t border-slate-200 pt-2">
            <VehicleInfo vehicle={q.vehicle} odometerKm={q.odometerKm} />
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="text-sm font-semibold text-ink-500 uppercase">
          Tételek
        </h2>
        <QuoteItemsList items={q.items} />
      </section>

      <section className="card">
        <QuoteTotalsBox totals={totals} vatMode={q.vatMode} />
      </section>

      <section className="card space-y-1 text-base">
        <p>
          <span className="text-ink-500">Kelt:</span> {formatDate(q.createdAt)}
        </p>
        {q.validUntil && (
          <p>
            <span className="text-ink-500">Érvényes:</span>{" "}
            {formatDate(q.validUntil)}
          </p>
        )}
        {q.notes && <p className="pt-2 whitespace-pre-line">{q.notes}</p>}
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-semibold text-ink-500 uppercase">
          Előzmények
        </h2>
        <ol className="space-y-1 text-base">
          {history.map((h) => (
            <li key={h.label} className="flex justify-between gap-3">
              <span>{h.label}</span>
              <span className="text-ink-500">{formatDateTime(h.at)}</span>
            </li>
          ))}
        </ol>
        <form
          action={setQuoteStatus}
          className="flex gap-2 border-t border-slate-200 pt-3"
        >
          <input type="hidden" name="id" value={q.id} />
          <label htmlFor="status" className="sr-only">
            Állapot
          </label>
          <select
            id="status"
            name="status"
            defaultValue={q.status}
            className="input"
          >
            {QUOTE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {statusLabel(st)}
              </option>
            ))}
          </select>
          <SubmitButton className="btn-secondary shrink-0" pendingText="…">
            Beállít
          </SubmitButton>
        </form>
        <p className="text-sm text-ink-500">
          Ha az ügyfél telefonon válaszolt, itt kézzel is átállíthatod.
        </p>
      </section>

      <ConfirmForm
        action={deleteQuote}
        message={`Biztosan törlöd a(z) ${q.number} ajánlatot?`}
      >
        <input type="hidden" name="id" value={q.id} />
        <SubmitButton className="btn-danger w-full" pendingText="Törlés…">
          Ajánlat törlése
        </SubmitButton>
      </ConfirmForm>
    </div>
  );
}
