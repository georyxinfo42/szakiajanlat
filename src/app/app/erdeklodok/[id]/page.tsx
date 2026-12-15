import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, formatQty } from "@/lib/format";
import { isTradeId, tradeLabel } from "@/lib/trades";
import { bandDisplay } from "@/lib/calculator/band";
import { TEMPLATES } from "@/lib/calculator/templates";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, parseDraftItems, parseJsonObject, type LeadStatus } from "@/lib/leads";
import { ConfirmForm, SubmitButton } from "@/components/ui";
import { deleteLead, makeQuoteFromLead, setLeadStatus } from "../actions";

export const metadata: Metadata = { title: "Érdeklődő" };

export default async function LeadPage({ params, searchParams }: PageProps<"/app/erdeklodok/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const lead = await db.lead.findFirst({ where: { id, userId: user.id } });
  if (!lead) notFound();
  if (!lead.readAt) {
    await db.lead.updateMany({ where: { id, userId: user.id, readAt: null }, data: { readAt: new Date() } });
  }

  const answers = parseJsonObject(lead.answers);
  const labels = Array.isArray(answers.labels) ? (answers.labels as { question: string; answer: string }[]) : [];
  const extra = parseJsonObject(lead.extra);
  const extraFields = isTradeId(lead.trade) ? (TEMPLATES[lead.trade].extraFields ?? []) : [];
  const draft = parseDraftItems(lead.draftItems);
  const tel = lead.phone.replace(/[^\d+]/g, "");

  return (
    <div className="space-y-4">
      {sp.hiba === "1" && (
        <p role="alert" className="status-bad">
          Nem sikerült ajánlatot készíteni. Próbáld újra.
        </p>
      )}
      <section className="space-y-1">
        <PageHeader color="ye" title={lead.name} back={{ href: "/app/erdeklodok", label: "Érdeklődők" }}>
          <p className="pm mt-2">
            {tradeLabel(lead.trade)} · {formatDateTime(lead.createdAt)}
          </p>
          <p className="pm">{[lead.city, lead.email].filter(Boolean).join(" · ")}</p>
        </PageHeader>
        <div className="panel-dark panel-pad mt-5 rounded-[20px]">
          <p className="text-[15px] text-white/70">Ezt az ársávot látta:</p>
          <p className="mt-1 text-[26px] leading-tight font-[750] tabular-nums md:text-[32px]">{bandDisplay(lead.bandMin, lead.bandMax).text}</p>
        </div>
        {tel && (
          <a href={`tel:${tel}`} className="btn-primary mt-4 w-full">
            Hívás: {lead.phone}
          </a>
        )}
      </section>

      <section className="space-y-4">
        {lead.quoteId ? (
          <Link href={`/app/ajanlatok/${lead.quoteId}`} className="btn-secondary w-full">
            Az ajánlat megnyitása
          </Link>
        ) : lead.anonymizedAt ? (
          <p className="text-ink-700">Ennek az érdeklődőnek a személyes adatait már töröltük.</p>
        ) : (
          <form action={makeQuoteFromLead}>
            <input type="hidden" name="id" value={lead.id} />
            <SubmitButton className="btn-dark w-full" pendingText="Ajánlat készül…">
              Ajánlat készítése ebből
            </SubmitButton>
          </form>
        )}
        <div>
          <p className="label">Állapot</p>
          <div className="grid grid-cols-4 overflow-clip rounded-xl border border-line-strong">
            {LEAD_STATUSES.map((s) => (
              <form key={s} action={setLeadStatus} className="[&+&]:border-l [&+&]:border-line-strong">
                <input type="hidden" name="id" value={lead.id} />
                <input type="hidden" name="status" value={s} />
                <button
                  type="submit"
                  aria-pressed={lead.status === s}
                  className={`min-h-12 w-full px-1 text-[15px] leading-tight transition-colors duration-150 ${lead.status === s ? "bg-ink-900 font-semibold text-white" : "hover:bg-field"}`}
                >
                  {LEAD_STATUS_LABELS[s as LeadStatus]}
                </button>
              </form>
            ))}
          </div>
        </div>
      </section>

      {(labels.length > 0 || extraFields.length > 0 || lead.message) && (
        <section className="panel panel-pad space-y-3">
          <h2 className="section-title">Az ügyfél válaszai</h2>
          <dl className="space-y-2">
            {labels.map((l) => (
              <div key={l.question}>
                <dt className="text-sm text-ink-500">{l.question}</dt>
                <dd className="font-semibold">{l.answer}</dd>
              </div>
            ))}
            {extraFields.map((f) =>
              typeof extra[f.id] === "string" && extra[f.id] ? (
                <div key={f.id}>
                  <dt className="text-sm text-ink-500">{f.label}</dt>
                  <dd className="font-semibold">{String(extra[f.id])}</dd>
                </div>
              ) : null,
            )}
            {lead.message && (
              <div>
                <dt className="text-sm text-ink-500">Megjegyzés</dt>
                <dd className="whitespace-pre-line">{lead.message}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {draft.length > 0 && (
        <section className="space-y-2">
          <h2 className="section-title">Becsült tételek</h2>
          <p className="text-sm text-ink-500">Az ajánlatba ezek kerülnek, a mostani áraiddal.</p>
          <ul className="rows">
            {draft.map((d) => (
              <li key={d.key} className="flex justify-between gap-3 py-2">
                <span>{d.name}</span>
                <span className="shrink-0 tabular-nums">
                  {formatQty(d.quantity)} {d.unit}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmForm action={deleteLead} message="Biztosan törlöd ezt az érdeklődőt?">
        <input type="hidden" name="id" value={lead.id} />
        <button type="submit" className="btn-ghost text-bad">
          Érdeklődő törlése
        </button>
      </ConfirmForm>
    </div>
  );
}
