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
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-5">
      <OpenTracker token={token} />
      <header className="flex items-center gap-3 border-b border-line pb-3">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={`${sellerName} logója`} className="h-12 w-12 shrink-0 object-contain" />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="font-bold [overflow-wrap:anywhere]">{sellerName}</p>
          <p className="text-sm text-ink-500">
            {seller.companyName && seller.name}
            {seller.companyName && seller.name && seller.taxNumber && " · "}
            {seller.taxNumber && <span className="whitespace-nowrap">Adószám: {seller.taxNumber}</span>}
          </p>
        </div>
        {seller.phone && (
          <a href={`tel:${seller.phone.replace(/[^\d+]/g, "")}`} className="btn-ghost shrink-0">
            Hívás
          </a>
        )}
      </header>

      <section aria-labelledby="quote-h">
        <p className="flex justify-between gap-3 text-sm text-ink-500">
          <span>Árajánlat</span>
          <span>{q.number}</span>
        </p>
        <h1 id="quote-h" className="mt-1 text-2xl [overflow-wrap:anywhere]">
          {q.title || "Árajánlat"}
        </h1>
        <p className="text-ink-500">
          {q.customer ? `Részére: ${q.customer.name} · ` : ""}Kelt: {formatDate(q.createdAt)}
          {q.validUntil && ` · Érvényes: ${formatDate(q.validUntil)}`}
        </p>
        {q.vehicle && (
          <div className="mt-3">
            <VehicleInfo vehicle={q.vehicle} odometerKm={q.odometerKm} />
          </div>
        )}
        <div className="mt-4">
          <QuoteItemsList items={q.items} />
          <QuoteTotalsBox totals={totals} vatMode={q.vatMode} />
        </div>
        {q.notes && <p className="mt-4 whitespace-pre-line">{q.notes}</p>}
      </section>

      {decided ? (
        <section role="status" className="space-y-1 border-t-[3px] border-ink-900 pt-3">
          <p className={`text-xl font-bold ${q.status === "ACCEPTED" ? "text-ok" : "text-bad"}`}>
            {q.status === "ACCEPTED" ? "Ön elfogadta az ajánlatot." : "Ön elutasította az ajánlatot."}
          </p>
          <p className="text-ink-500">{formatDateTime(q.decidedAt)}</p>
          {q.status === "ACCEPTED" && <p>{sellerName} hamarosan felveszi Önnel a kapcsolatot.</p>}
        </section>
      ) : expired ? (
        <section role="status" className="space-y-1 border-t-[3px] border-ink-900 pt-3">
          <p className="text-lg font-semibold text-brand-700">Az ajánlat érvényessége lejárt ({formatDate(q.validUntil)}).</p>
          <p>Kérjen új ajánlatot{seller.phone ? ` a ${seller.phone} számon` : ""}.</p>
        </section>
      ) : (
        <DecisionPanel token={token} />
      )}

      <PdfButton quote={toPdfQuote(q, seller)} fileName={pdfFileName(q.number)} className="btn-ghost">
        PDF letöltése
      </PdfButton>

      <footer className="space-y-1 border-t border-line pt-3">
        <p className="text-sm text-ink-500">Készült a SzakiAjánlat alkalmazással.</p>
        <LegalLinks />
      </footer>
    </main>
  );
}
