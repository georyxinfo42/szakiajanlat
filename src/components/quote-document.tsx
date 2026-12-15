import { lineTotals, vatLabel, type QuoteTotals } from "@/lib/calc";
import { formatDate, formatHuf, formatQty } from "@/lib/format";

type Item = { id: string; name: string; unit: string; quantity: number; materialUnitPrice: number; laborUnitPrice: number };

export function QuoteItemsList({ items }: { items: Item[] }) {
  return (
    <ul>
      {items.map((it) => {
        const t = lineTotals(it);
        const both = it.materialUnitPrice > 0 && it.laborUnitPrice > 0;
        return (
          <li key={it.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-t border-line py-3">
            <b className="font-semibold [overflow-wrap:anywhere]">{it.name}</b>
            <b className="font-semibold whitespace-nowrap">{formatHuf(t.total)}</b>
            <span className="col-span-2 text-[15px] text-ink-500">
              {formatQty(it.quantity)}&nbsp;{it.unit} × {formatHuf(it.materialUnitPrice + it.laborUnitPrice)}
              {both && ` (anyag ${formatHuf(it.materialUnitPrice)}, munka ${formatHuf(it.laborUnitPrice)})`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function QuoteTotalsBox({ totals, vatMode }: { totals: QuoteTotals; vatMode: string }) {
  const row = (label: string, value: string) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 text-ink-500">
      <span>{label}</span>
      <span className="whitespace-nowrap">{value}</span>
    </div>
  );
  return (
    <div className="text-base">
      {row("Anyagköltség", formatHuf(totals.materialTotal))}
      {row("Munkadíj", formatHuf(totals.laborTotal))}
      {totals.discount > 0 &&
        row(`Kedvezmény (${String(totals.discountPercent).replace(".", ",")}%)`, `−${formatHuf(totals.discount)}`)}
      {row("Nettó összesen", formatHuf(totals.net))}
      {row(vatLabel(vatMode, totals.vatRate), vatMode === "AAM" ? "nincs" : formatHuf(totals.vat))}
      <p className="total text-lg">
        <span>Fizetendő</span>
        <b className="big text-[28px]">{formatHuf(totals.gross)}</b>
      </p>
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
