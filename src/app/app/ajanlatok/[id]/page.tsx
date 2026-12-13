import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOwnQuote, totalsOf } from "@/lib/quotes";
import { formatDate } from "@/lib/format";
import { BackLink } from "@/components/back-link";
import { ConfirmForm, SubmitButton } from "@/components/ui";
import { StatusBadge } from "@/components/status-badge";
import { QuoteItemsList, QuoteTotalsBox, VehicleInfo } from "@/components/quote-document";
import { deleteQuote, duplicateQuoteAction } from "../actions";

export const metadata: Metadata = { title: "Ajánlat" };

export default async function QuotePage({ params }: PageProps<"/app/ajanlatok/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const q = await getOwnQuote(user.id, id);
  if (!q) notFound();
  const totals = totalsOf(q);

  return (
    <div className="space-y-5">
      <BackLink href="/app/ajanlatok" label="Ajánlatok" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{q.number}</h1>
          {q.title && <p className="text-base text-ink-700">{q.title}</p>}
        </div>
        <StatusBadge status={q.status} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link href={`/app/ajanlatok/${q.id}/szerkesztes`} className="btn-secondary">
          Szerkesztés
        </Link>
        <a href={`/app/ajanlatok/${q.id}/pdf`} target="_blank" rel="noopener" className="btn-secondary">
          PDF megnyitása
        </a>
        <a href={`/app/ajanlatok/${q.id}/pdf?letoltes=1`} className="btn-secondary">
          PDF letöltése
        </a>
        <form action={duplicateQuoteAction}>
          <input type="hidden" name="id" value={q.id} />
          <SubmitButton className="btn-secondary w-full" pendingText="Másolás…">
            Másolat készítése
          </SubmitButton>
        </form>
      </div>

      <section className="card space-y-2">
        <h2 className="text-sm font-semibold text-ink-500 uppercase">Ügyfél</h2>
        {q.customer ? (
          <Link href={`/app/ugyfelek/${q.customer.id}`} className="block">
            <span className="block text-base font-semibold underline">{q.customer.name}</span>
            <span className="block text-sm text-ink-700">
              {[q.customer.phone, q.customer.email, q.customer.address].filter(Boolean).join(" · ")}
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
        <h2 className="text-sm font-semibold text-ink-500 uppercase">Tételek</h2>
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
            <span className="text-ink-500">Érvényes:</span> {formatDate(q.validUntil)}
          </p>
        )}
        {q.notes && <p className="pt-2 whitespace-pre-line">{q.notes}</p>}
      </section>

      <ConfirmForm action={deleteQuote} message={`Biztosan törlöd a(z) ${q.number} ajánlatot?`}>
        <input type="hidden" name="id" value={q.id} />
        <SubmitButton className="btn-danger w-full" pendingText="Törlés…">
          Ajánlat törlése
        </SubmitButton>
      </ConfirmForm>
    </div>
  );
}
