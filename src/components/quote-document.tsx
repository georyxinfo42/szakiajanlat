import { lineTotals, vatLabel, type QuoteTotals } from "@/lib/calc";
import { formatDate, formatHuf, formatQty } from "@/lib/format";

type Item = { id: string; name: string; unit: string; quantity: number; materialUnitPrice: number; laborUnitPrice: number };

export function QuoteItemsList({ items }: { items: Item[] }) {
  return (
    <ul className="divide-y divide-slate-200">
      {items.map((it) => {
        const t = lineTotals(it);
        return (
          <li key={it.id} className="py-3">
            <div className="flex justify-between gap-3">
              <span className="text-base font-semibold">{it.name}</span>
              <span className="shrink-0 text-base font-bold">{formatHuf(t.total)}</span>
            </div>
            <p className="text-sm text-ink-500">
              {formatQty(it.quantity)} {it.unit}
              {it.materialUnitPrice > 0 && ` · anyag ${formatHuf(it.materialUnitPrice)}/${it.unit}`}
              {it.laborUnitPrice > 0 && ` · munkadíj ${formatHuf(it.laborUnitPrice)}/${it.unit}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function QuoteTotalsBox({ totals, vatMode }: { totals: QuoteTotals; vatMode: string }) {
  const row = (label: string, value: string) => (
    <div className="flex justify-between gap-4">
      <span className="text-ink-700">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
  return (
    <div className="space-y-1 text-base">
      {row("Anyagköltség", formatHuf(totals.materialTotal))}
      {row("Munkadíj", formatHuf(totals.laborTotal))}
      {totals.discount > 0 &&
        row(`Kedvezmény (${String(totals.discountPercent).replace(".", ",")}%)`, `−${formatHuf(totals.discount)}`)}
      {row("Nettó összesen", formatHuf(totals.net))}
      {row(vatLabel(vatMode, totals.vatRate), vatMode === "AAM" ? "nincs" : formatHuf(totals.vat))}
      <div className="mt-2 flex items-baseline justify-between border-t border-slate-200 pt-2">
        <span className="text-lg font-semibold">Fizetendő</span>
        <span className="text-2xl font-extrabold text-brand-700">{formatHuf(totals.gross)}</span>
      </div>
    </div>
  );
}

export function VehicleInfo({
  vehicle,
  odometerKm,
}: {
  vehicle: { plate: string; make: string; model: string; year: number | null; inspectionExpiry: Date | null } | null;
  odometerKm: number | null;
}) {
  if (!vehicle) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
      <dt className="text-ink-500">Rendszám</dt>
      <dd className="font-semibold">{vehicle.plate}</dd>
      {(vehicle.make || vehicle.model) && (
        <>
          <dt className="text-ink-500">Gyártmány, típus</dt>
          <dd>{[vehicle.make, vehicle.model].filter(Boolean).join(" ")}</dd>
        </>
      )}
      {vehicle.year && (
        <>
          <dt className="text-ink-500">Évjárat</dt>
          <dd>{vehicle.year}</dd>
        </>
      )}
      {odometerKm != null && (
        <>
          <dt className="text-ink-500">Km-óra állás</dt>
          <dd>{formatQty(odometerKm)} km</dd>
        </>
      )}
      {vehicle.inspectionExpiry && (
        <>
          <dt className="text-ink-500">Műszaki vizsga lejárata</dt>
          <dd>{formatDate(vehicle.inspectionExpiry)}</dd>
        </>
      )}
    </dl>
  );
}
