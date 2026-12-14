import type { Metadata } from "next";
import { LegalLinks } from "@/components/legal";
import { notFound } from "next/navigation";
import { getPublicQuote, isExpired } from "@/lib/public-quote";
import { toPdfQuote, totalsOf } from "@/lib/quotes";
import { pdfFileName } from "@/lib/pdf/file-name";
import { PdfButton } from "@/components/pdf-button";
import { logoUrl } from "@/lib/logo";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  QuoteItemsList,
  QuoteTotalsBox,
  VehicleInfo,
} from "@/components/quote-document";
import { DecisionPanel } from "./decision-panel";
import { OpenTracker } from "./open-tracker";

export const metadata: Metadata = {
  title: "Árajánlat",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function CustomerQuotePage({
  params,
}: PageProps<"/a/[token]">) {
  const { token } = await params;
  const q = await getPublicQuote(token);
  if (!q) notFound();
  const seller = q.user;
  const sellerName = seller.companyName || seller.name;
  const totals = totalsOf(q);
  const logo = logoUrl(seller.logoKey);
  const expired = isExpired(q.validUntil);
  const decided = q.status === "ACCEPTED" || q.status === "REJECTED";

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-6">
      <OpenTracker token={token} />
      <header className="card flex items-center gap-4">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt={`${sellerName} logója`}
            className="h-14 w-14 shrink-0 rounded-lg object-contain"
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{sellerName}</p>
          {seller.companyName && seller.name && (
            <p className="text-sm text-ink-700">{seller.name}</p>
          )}
          {seller.taxNumber && (
            <p className="text-sm text-ink-500">Adószám: {seller.taxNumber}</p>
          )}
        </div>
        {seller.phone && (
          <a
            href={`tel:${seller.phone.replace(/[^\d+]/g, "")}`}
            className="btn-secondary shrink-0 px-4"
          >
            Hívás
          </a>
        )}
      </header>

      <section className="card space-y-1">
        <p className="text-sm font-semibold tracking-wide text-brand-700 uppercase">
          Árajánlat · {q.number}
        </p>
        <h1 className="text-2xl font-bold">{q.title || "Árajánlat"}</h1>
        {q.customer && (
          <p className="text-base text-ink-700">Részére: {q.customer.name}</p>
        )}
        <p className="text-sm text-ink-500">
          Kelt: {formatDate(q.createdAt)}
          {q.validUntil && ` · Érvényes: ${formatDate(q.validUntil)}`}
        </p>
      </section>

      {q.vehicle && (
        <section className="card">
          <VehicleInfo vehicle={q.vehicle} odometerKm={q.odometerKm} />
        </section>
      )}

      <section className="card">
        <h2 className="text-sm font-semibold text-ink-500 uppercase">
          Tételek
        </h2>
        <QuoteItemsList items={q.items} />
      </section>

      <section className="card">
        <QuoteTotalsBox totals={totals} vatMode={q.vatMode} />
      </section>

      {q.notes && (
        <section className="card">
          <h2 className="text-sm font-semibold text-ink-500 uppercase">
            Megjegyzés
          </h2>
          <p className="whitespace-pre-line">{q.notes}</p>
        </section>
      )}

      <PdfButton
        quote={toPdfQuote(q, seller)}
        fileName={pdfFileName(q.number)}
        className="btn-secondary w-full"
      >
        PDF letöltése
      </PdfButton>

      {decided ? (
        <section
          className={`card text-center ${q.status === "ACCEPTED" ? "border-green-300 bg-green-50" : "border-red-200 bg-red-50"}`}
          role="status"
        >
          <p className="text-xl font-bold">
            {q.status === "ACCEPTED"
              ? "Ön elfogadta az ajánlatot."
              : "Ön elutasította az ajánlatot."}
          </p>
          <p className="text-ink-700">{formatDateTime(q.decidedAt)}</p>
          {q.status === "ACCEPTED" && (
            <p className="mt-2">
              {sellerName} hamarosan felveszi Önnel a kapcsolatot.
            </p>
          )}
        </section>
      ) : expired ? (
        <section
          className="card border-amber-300 bg-amber-50 text-center"
          role="status"
        >
          <p className="text-lg font-semibold">
            Az ajánlat érvényessége lejárt ({formatDate(q.validUntil)}).
          </p>
          <p>
            Kérjen új ajánlatot{seller.phone ? ` a ${seller.phone} számon` : ""}
            .
          </p>
        </section>
      ) : (
        <DecisionPanel token={token} />
      )}

      <p className="pt-4 text-center text-xs text-ink-500">
        Készült a SzakiAjánlat alkalmazással.
      </p>
      <LegalLinks className="justify-center text-xs" />
    </main>
  );
}
