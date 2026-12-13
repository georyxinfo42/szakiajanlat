"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveQuote, type QuotePayload } from "./actions";
import { quoteTotals, lineTotals, vatLabel } from "@/lib/calc";
import { formatHuf, parseHuNumber } from "@/lib/format";
import { UNITS } from "@/lib/catalog-defaults";
import { tradeLabel } from "@/lib/trades";
import { Spinner } from "@/components/ui";
import { PlusIcon, TrashIcon, XIcon } from "@/components/icons";
import { DictationPanel, type SuggestedItem } from "./dictation-panel";
import { QuickCustomerForm } from "./quick-customer";
import { useUnsavedGuard } from "@/components/use-unsaved-guard";
import { QuickVehicleForm } from "./quick-vehicle";

export type CatalogOption = {
  id: string;
  name: string;
  unit: string;
  materialPrice: number;
  laborPrice: number;
  trade: string;
};

export type Line = {
  key: string;
  name: string;
  unit: string;
  quantity: string;
  material: string;
  labor: string;
  catalogItemId: string | null;
};

export type BuilderInitial = {
  id: string | null;
  title: string;
  customerId: string;
  vehicleId: string;
  odometerKm: string;
  discountPercent: string;
  validUntil: string;
  notes: string;
  lines: Line[];
};

let keySeq = 0;
export const newKey = () => `l${Date.now().toString(36)}${(keySeq++).toString(36)}`;

const num = (s: string) => {
  const n = parseHuNumber(s);
  return Number.isFinite(n) ? n : 0;
};

export function QuoteBuilder({
  initial,
  catalog,
  customers: initialCustomers,
  vehicles: initialVehicles,
  vat,
  showVehicle,
}: {
  initial: BuilderInitial;
  catalog: CatalogOption[];
  customers: { id: string; name: string }[];
  vehicles: { id: string; label: string; customerId: string | null; odometerKm: number | null }[];
  vat: { mode: string; rate: number };
  showVehicle: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [customers, setCustomers] = useState(initialCustomers);
  const [addingCustomer, setAddingCustomer] = useState(false);
  // any edit replaces the state object, so identity tells whether there are unsaved changes
  const guard = useUnsavedGuard(state !== initial);
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof BuilderInitial>(k: K, v: BuilderInitial[K]) => setState((s) => ({ ...s, [k]: v }));
  const setLine = (key: string, patch: Partial<Line>) =>
    setState((s) => ({ ...s, lines: s.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) }));
  const removeLine = (key: string) => setState((s) => ({ ...s, lines: s.lines.filter((l) => l.key !== key) }));
  const addLines = (lines: Line[]) => setState((s) => ({ ...s, lines: [...s.lines, ...lines] }));

  const addFromCatalog = (c: CatalogOption, quantity = "1") =>
    addLines([
      {
        key: newKey(),
        name: c.name,
        unit: c.unit,
        quantity,
        material: String(c.materialPrice),
        labor: String(c.laborPrice),
        catalogItemId: c.id,
      },
    ]);

  const addSuggestions = (items: SuggestedItem[]) =>
    addLines(
      items.map((s) => ({
        key: newKey(),
        name: s.name,
        unit: s.unit,
        quantity: String(s.quantity).replace(".", ","),
        material: String(s.materialUnitPrice),
        labor: String(s.laborUnitPrice),
        catalogItemId: s.catalogItemId,
      })),
    );

  const vatRate = vat.mode === "AAM" ? 0 : vat.rate;
  const totals = useMemo(
    () =>
      quoteTotals(
        state.lines.map((l) => ({
          quantity: num(l.quantity),
          materialUnitPrice: num(l.material),
          laborUnitPrice: num(l.labor),
        })),
        num(state.discountPercent),
        vatRate,
      ),
    [state.lines, state.discountPercent, vatRate],
  );

  const onVehicleChange = (vehicleId: string) => {
    const v = vehicles.find((x) => x.id === vehicleId);
    setState((s) => ({
      ...s,
      vehicleId,
      customerId: v?.customerId && !s.customerId ? v.customerId : s.customerId,
      odometerKm: v?.odometerKm != null && !s.odometerKm ? String(v.odometerKm) : s.odometerKm,
    }));
  };

  const submit = () => {
    setMessage(null);
    setErrors({});
    const payload: QuotePayload = {
      id: state.id,
      title: state.title,
      customerId: state.customerId || null,
      vehicleId: state.vehicleId || null,
      odometerKm: state.odometerKm.trim() ? Math.round(num(state.odometerKm)) : null,
      discountPercent: state.discountPercent.trim() ? parseHuNumber(state.discountPercent) : 0,
      validUntil: state.validUntil,
      notes: state.notes,
      items: state.lines.map((l) => ({
        name: l.name,
        unit: l.unit,
        quantity: parseHuNumber(l.quantity),
        materialUnitPrice: l.material.trim() ? parseHuNumber(l.material) : 0,
        laborUnitPrice: l.labor.trim() ? parseHuNumber(l.labor) : 0,
        catalogItemId: l.catalogItemId,
      })),
    };
    startTransition(async () => {
      try {
        const res = await saveQuote(payload);
        if (res.ok) {
          guard.allowLeave();
          router.push(`/app/ajanlatok/${res.id}`);
          router.refresh();
        } else {
          setMessage(res.message);
          setErrors(res.errors ?? {});
        }
      } catch {
        setMessage("Nem sikerült menteni. Ellenőrizd az internetkapcsolatot, és próbáld újra.");
      }
    });
  };

  const lineErr = (i: number, f: string) => errors[`items.${i}.${f}`];

  return (
    <div className="space-y-5">
      <DictationPanel onAccept={addSuggestions} />

      <section className="card space-y-4">
        <div>
          <label htmlFor="title" className="label">
            Munka megnevezése
          </label>
          <input
            id="title"
            className="input"
            placeholder="pl. Fürdőszoba felújítás"
            value={state.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="customer" className="label">
            Ügyfél
          </label>
          <div className="flex gap-2">
            <select
              id="customer"
              className="input"
              value={state.customerId}
              onChange={(e) => set("customerId", e.target.value)}
            >
              <option value="">– válassz ügyfelet –</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-secondary shrink-0 px-4"
              aria-label="Új ügyfél"
              aria-expanded={addingCustomer}
              onClick={() => setAddingCustomer((v) => !v)}
            >
              <PlusIcon />
            </button>
          </div>
          {addingCustomer && (
            <QuickCustomerForm
              onCancel={() => setAddingCustomer(false)}
              onCreated={(c) => {
                setCustomers((list) => [...list, c].sort((a, b) => a.name.localeCompare(b.name, "hu")));
                set("customerId", c.id);
                setAddingCustomer(false);
              }}
            />
          )}
        </div>
        {showVehicle && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="vehicle" className="label">
                Jármű
              </label>
              <select id="vehicle" className="input" value={state.vehicleId} onChange={(e) => onVehicleChange(e.target.value)}>
                <option value="">– nincs –</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="odo" className="label">
                Km-óra állás
              </label>
              <input
                id="odo"
                className="input"
                inputMode="numeric"
                value={state.odometerKm}
                disabled={!state.vehicleId}
                onChange={(e) => set("odometerKm", e.target.value)}
              />
            </div>
            {addingVehicle ? (
              <QuickVehicleForm
                customerId={state.customerId}
                onCancel={() => setAddingVehicle(false)}
                onCreated={(v) => {
                  setVehicles((list) => [...list, v]);
                  setState((s) => ({ ...s, vehicleId: v.id }));
                  setAddingVehicle(false);
                }}
              />
            ) : (
              <button
                type="button"
                className="col-span-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline"
                onClick={() => setAddingVehicle(true)}
              >
                + Új jármű felvétele
              </button>
            )}
          </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="items-h">
        <div className="flex items-center justify-between">
          <h2 id="items-h" className="text-lg font-semibold">
            Tételek ({state.lines.length})
          </h2>
        </div>
        {errors.items && <p className="field-error">{errors.items}</p>}
        {state.lines.length === 0 && (
          <div className="card border-dashed text-center text-ink-700">
            Még nincs tétel. Diktáld be a munkát, vagy válassz az árlistádból.
          </div>
        )}
        {state.lines.map((l, i) => {
          const t = lineTotals({ quantity: num(l.quantity), materialUnitPrice: num(l.material), laborUnitPrice: num(l.labor) });
          return (
            <div key={l.key} className="card space-y-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="sr-only" htmlFor={`${l.key}-name`}>
                    Tétel neve
                  </label>
                  <input
                    id={`${l.key}-name`}
                    className="input font-semibold"
                    value={l.name}
                    placeholder="Tétel neve"
                    onChange={(e) => setLine(l.key, { name: e.target.value })}
                  />
                  {lineErr(i, "name") && <p className="field-error">{lineErr(i, "name")}</p>}
                </div>
                <button
                  type="button"
                  className="btn-ghost shrink-0 px-3 text-red-700"
                  onClick={() => removeLine(l.key)}
                  aria-label={`${l.name || "Tétel"} törlése`}
                >
                  <TrashIcon />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor={`${l.key}-q`}>
                    Mennyiség
                  </label>
                  <input
                    id={`${l.key}-q`}
                    className="input"
                    inputMode="decimal"
                    value={l.quantity}
                    onChange={(e) => setLine(l.key, { quantity: e.target.value })}
                  />
                  {lineErr(i, "quantity") && <p className="field-error">{lineErr(i, "quantity")}</p>}
                </div>
                <div>
                  <label className="label" htmlFor={`${l.key}-u`}>
                    Egység
                  </label>
                  <input
                    id={`${l.key}-u`}
                    className="input"
                    list="quote-units"
                    value={l.unit}
                    onChange={(e) => setLine(l.key, { unit: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label" htmlFor={`${l.key}-m`}>
                    Anyag / egység (Ft)
                  </label>
                  <input
                    id={`${l.key}-m`}
                    className="input"
                    inputMode="numeric"
                    value={l.material}
                    onChange={(e) => setLine(l.key, { material: e.target.value })}
                  />
                  {lineErr(i, "materialUnitPrice") && <p className="field-error">{lineErr(i, "materialUnitPrice")}</p>}
                </div>
                <div>
                  <label className="label" htmlFor={`${l.key}-l`}>
                    Munkadíj / egység (Ft)
                  </label>
                  <input
                    id={`${l.key}-l`}
                    className="input"
                    inputMode="numeric"
                    value={l.labor}
                    onChange={(e) => setLine(l.key, { labor: e.target.value })}
                  />
                  {lineErr(i, "laborUnitPrice") && <p className="field-error">{lineErr(i, "laborUnitPrice")}</p>}
                </div>
              </div>
              <p className="text-right text-base">
                Összesen: <strong>{formatHuf(t.total)}</strong>
              </p>
            </div>
          );
        })}
        <datalist id="quote-units">
          {UNITS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-secondary" onClick={() => setPickerOpen(true)}>
            + Árlistából
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              addLines([{ key: newKey(), name: "", unit: "db", quantity: "1", material: "0", labor: "0", catalogItemId: null }])
            }
          >
            + Egyedi tétel
          </button>
        </div>
      </section>

      <section className="card space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="discount" className="label">
              Kedvezmény (%)
            </label>
            <input
              id="discount"
              className="input"
              inputMode="decimal"
              value={state.discountPercent}
              onChange={(e) => set("discountPercent", e.target.value)}
            />
            {errors.discountPercent && <p className="field-error">{errors.discountPercent}</p>}
          </div>
          <div>
            <label htmlFor="valid" className="label">
              Érvényes eddig
            </label>
            <input
              id="valid"
              type="date"
              className="input"
              value={state.validUntil}
              onChange={(e) => set("validUntil", e.target.value)}
            />
          </div>
        </div>
        <div>
          <label htmlFor="notes" className="label">
            Megjegyzés az ügyfélnek
          </label>
          <textarea
            id="notes"
            rows={3}
            className="input py-3"
            placeholder="pl. Az anyagot a megrendelő biztosítja. Kezdés egyeztetés szerint."
            value={state.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </div>
      </section>

      <section className="card space-y-1 text-base" aria-label="Összesítés">
        <Row label="Anyagköltség" value={formatHuf(totals.materialTotal)} />
        <Row label="Munkadíj" value={formatHuf(totals.laborTotal)} />
        {totals.discount > 0 && <Row label={`Kedvezmény (${totals.discountPercent}%)`} value={`−${formatHuf(totals.discount)}`} />}
        <Row label="Nettó összesen" value={formatHuf(totals.net)} />
        <Row label={vatLabel(vat.mode, vat.rate)} value={vat.mode === "AAM" ? "–" : formatHuf(totals.vat)} />
        <div className="mt-2 flex items-baseline justify-between border-t border-slate-200 pt-2">
          <span className="text-lg font-semibold">Fizetendő</span>
          <span className="text-2xl font-extrabold text-brand-700">{formatHuf(totals.gross)}</span>
        </div>
      </section>

      {message && (
        <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700">
          {message}
        </div>
      )}

      <div className="sticky bottom-20 z-10 md:bottom-4">
        <button type="button" className="btn-primary w-full text-lg shadow-lg" onClick={submit} disabled={pending}>
          {pending ? (
            <>
              <Spinner /> Mentés…
            </>
          ) : (
            "Ajánlat mentése"
          )}
        </button>
      </div>

      {pickerOpen && (
        <CatalogPicker
          catalog={catalog}
          onClose={() => setPickerOpen(false)}
          onPick={(c) => {
            addFromCatalog(c);
            setPickerOpen(false);
          }}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-ink-700">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function CatalogPicker({
  catalog,
  onPick,
  onClose,
}: {
  catalog: CatalogOption[];
  onPick: (c: CatalogOption) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const filtered = catalog.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  const trades = Array.from(new Set(filtered.map((c) => c.trade)));
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white" role="dialog" aria-modal="true" aria-label="Tétel választása">
      <div className="flex items-center gap-2 border-b border-slate-200 p-3">
        <input
          autoFocus
          className="input"
          placeholder="Keresés az árlistában…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Keresés az árlistában"
        />
        <button type="button" className="btn-ghost shrink-0 px-3" onClick={onClose} aria-label="Bezárás">
          <XIcon />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {filtered.length === 0 && (
          <p className="p-4 text-center text-ink-700">
            Nincs találat. <Link href="/app/arlista" className="font-semibold underline">Árlista szerkesztése</Link>
          </p>
        )}
        {trades.map((t) => (
          <div key={t} className="mb-4">
            {trades.length > 1 && <h3 className="mb-2 text-sm font-semibold text-ink-500 uppercase">{tradeLabel(t)}</h3>}
            <ul className="space-y-2">
              {filtered
                .filter((c) => c.trade === t)
                .map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-brand-500"
                      onClick={() => onPick(c)}
                    >
                      <span className="text-base font-semibold">{c.name}</span>
                      <span className="shrink-0 text-sm text-ink-700">
                        {formatHuf(c.materialPrice + c.laborPrice)}/{c.unit}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
