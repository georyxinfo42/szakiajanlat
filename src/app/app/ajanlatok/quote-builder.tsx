"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveQuote, type QuotePayload } from "./actions";
import { quoteTotals, lineTotals, vatLabel } from "@/lib/calc";
import { formatHuf, parseHuNumber } from "@/lib/format";
import { UNITS } from "@/lib/units";
import { tradeLabel } from "@/lib/trades";
import { Spinner } from "@/components/ui";
import { CheckIcon, ChevronLeftIcon, PlusIcon, TrashIcon, XIcon } from "@/components/icons";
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

type Step = 1 | 2 | 3;
const STEPS = ["Kinek lesz?", "Mi a munka?", "Így kapja meg"] as const;
const backCls =
  "-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 text-base font-semibold text-ink-900 underline-offset-4 hover:underline";
const groupH = "mx-1 mb-2 text-[15px] font-semibold tracking-normal text-ink-500 [font-stretch:100%]";
const whiteBtn =
  "btn min-h-[54px] w-full rounded-2xl bg-white hover:bg-[#fafaf8]";
const stepBtn =
  "h-11 w-11 rounded-xl bg-field text-center text-[22px] font-bold transition-transform duration-150 active:scale-95";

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
  backHref,
  backLabel,
  eyebrow,
  notice,
}: {
  initial: BuilderInitial;
  catalog: CatalogOption[];
  customers: { id: string; name: string }[];
  vehicles: { id: string; label: string; customerId: string | null; odometerKm: number | null }[];
  vat: { mode: string; rate: number };
  showVehicle: boolean;
  /** where the back button of the first step leads */
  backHref: string;
  backLabel: string;
  eyebrow?: string;
  notice?: ReactNode;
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
  // all three steps live in this one component, so going back and forth keeps every value
  const [step, setStep] = useState<Step>(1);
  const [openLines, setOpenLines] = useState<Set<string>>(() => new Set());
  const [customerQuery, setCustomerQuery] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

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
          const errs = res.errors ?? {};
          setErrors(errs);
          // show the step where the problem is
          const keys = Object.keys(errs);
          if (keys.some((k) => k.startsWith("items"))) setStep(2);
          else if (keys.some((k) => ["customerId", "title", "vehicleId", "odometerKm"].includes(k))) setStep(1);
        }
      } catch {
        setMessage("Nem sikerült menteni. Ellenőrizd az internetkapcsolatot, és próbáld újra.");
      }
    });
  };

  const lineErr = (i: number, f: string) => errors[`items.${i}.${f}`];
  const go = (n: Step) => {
    setStep(n);
    window.scrollTo({ top: 0 });
  };
  const toggleLine = (key: string) =>
    setOpenLines((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const bump = (l: Line, d: number) => {
    const n = Math.max(0, Math.round((num(l.quantity) + d) * 100) / 100);
    setLine(l.key, { quantity: String(n).replace(".", ",") });
  };
  const customerName = customers.find((c) => c.id === state.customerId)?.name;
  const vehicleLabel = vehicles.find((v) => v.id === state.vehicleId)?.label;
  const shownCustomers = customerQuery
    ? customers.filter((c) => c.name.toLowerCase().includes(customerQuery.toLowerCase()))
    : customers;

  const goBar = (children: ReactNode) => (
    <div className="sticky bottom-[calc(88px+env(safe-area-inset-bottom))] z-10 mt-6 space-y-2">
      {message && (
        <p role="alert" className="status-bad rounded-xl bg-white px-4 py-3">
          {message}
        </p>
      )}
      {children}
    </div>
  );

  return (
    <div>
      {step > 1 ? (
        <button type="button" onClick={() => go((step - 1) as Step)} className={backCls}>
          <ChevronLeftIcon className="h-5 w-5" />
          Vissza
        </button>
      ) : (
        <Link href={backHref} className={backCls}>
          <ChevronLeftIcon className="h-5 w-5" />
          {backLabel}
        </Link>
      )}
      <ol className="mt-3.5 mb-4 flex gap-1.5" aria-label="Lépések">
        {STEPS.map((t, i) => {
          const n = (i + 1) as Step;
          return (
            <li key={t} className="flex-1">
              <button
                type="button"
                onClick={() => go(n)}
                aria-current={n === step ? "step" : undefined}
                aria-label={`${n}. lépés: ${t}`}
                className="block w-full py-2"
              >
                <span className={`block h-1.5 rounded-full transition-colors duration-200 ${n <= step ? "bg-brand-600" : "bg-[#d3d3ce]"}`} />
              </button>
            </li>
          );
        })}
      </ol>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="page-title">{STEPS[step - 1]}</h1>
      {notice}

      {step === 1 && (
        <div className="mt-6 space-y-6">
          <section aria-labelledby="cust-h">
            <h2 id="cust-h" className={groupH}>
              Ügyfél
            </h2>
            {customers.length > 6 && (
              <input
                className="input mb-2"
                placeholder="Ügyfél keresése…"
                aria-label="Ügyfél keresése"
                value={customerQuery}
                onChange={(e) => setCustomerQuery(e.target.value)}
              />
            )}
            {customers.length > 0 && (
              <ul className="hover-list max-h-[420px] overflow-y-auto" aria-label="Ügyfelek">
                {shownCustomers.map((c) => {
                  const on = c.id === state.customerId;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => set("customerId", on ? "" : c.id)}
                        className={`hover-row flex w-full items-center justify-between gap-3 text-left ${on ? "bg-field" : ""}`}
                      >
                        <b className="font-semibold">{c.name}</b>
                        {on && <CheckIcon className="h-6 w-6 shrink-0 text-ok" strokeWidth={2.6} />}
                      </button>
                    </li>
                  );
                })}
                {shownCustomers.length === 0 && <li className="flex min-h-[60px] items-center px-4 text-ink-500">Nincs ilyen ügyfél.</li>}
              </ul>
            )}
            {addingCustomer ? (
              <div className="mt-2 rounded-[22px] bg-white p-2">
                <QuickCustomerForm
                  onCancel={() => setAddingCustomer(false)}
                  onCreated={(c) => {
                    setCustomers((list) => [...list, c].sort((a, b) => a.name.localeCompare(b.name, "hu")));
                    set("customerId", c.id);
                    setAddingCustomer(false);
                  }}
                />
              </div>
            ) : (
              <button type="button" className={`${whiteBtn} mt-2`} onClick={() => setAddingCustomer(true)}>
                <PlusIcon className="h-5 w-5" />
                Új ügyfél
              </button>
            )}
            {errors.customerId && <p className="field-error">{errors.customerId}</p>}
          </section>

          {showVehicle && (
            <section aria-labelledby="veh-h">
              <h2 id="veh-h" className={groupH}>
                Jármű
              </h2>
              <div className="grid grid-cols-2 gap-2 rounded-[22px] bg-white p-4">
                <div>
                  <label htmlFor="vehicle" className="label">
                    Jármű
                  </label>
                  <select id="vehicle" className="input" value={state.vehicleId} onChange={(e) => onVehicleChange(e.target.value)}>
                    <option value="">Nincs</option>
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
                  <div className="col-span-2">
                    <QuickVehicleForm
                      customerId={state.customerId}
                      onCancel={() => setAddingVehicle(false)}
                      onCreated={(v) => {
                        setVehicles((list) => [...list, v]);
                        setState((s) => ({ ...s, vehicleId: v.id }));
                        setAddingVehicle(false);
                      }}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="col-span-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                    onClick={() => setAddingVehicle(true)}
                  >
                    Új jármű
                  </button>
                )}
              </div>
            </section>
          )}

          <section>
            <h2 className={groupH}>
              <label htmlFor="title">Munka megnevezése</label>
            </h2>
            <input
              id="title"
              className="input"
              placeholder="pl. Fürdőszoba felújítás"
              value={state.title}
              onChange={(e) => set("title", e.target.value)}
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </section>

          {goBar(
            <button type="button" className="btn-primary min-h-[54px] w-full rounded-2xl" onClick={() => go(2)}>
              {customerName ? `Tovább, ${customerName}` : "Tovább"}
            </button>,
          )}
        </div>
      )}

      {step === 2 && (
        <div className="mt-6 space-y-6">
          <DictationPanel onAccept={addSuggestions} />

          <section aria-labelledby="items-h">
            <h2 id="items-h" className={groupH}>
              Tételek ({state.lines.length})
            </h2>
            {errors.items && <p className="field-error mb-2">{errors.items}</p>}
            {state.lines.length === 0 ? (
              <p className="rounded-[22px] bg-white px-4 py-4 text-ink-500">Diktáld be, vagy válassz az árlistából.</p>
            ) : (
              <ul className="hover-list">
                {state.lines.map((l, i) => {
                  const t = lineTotals({ quantity: num(l.quantity), materialUnitPrice: num(l.material), laborUnitPrice: num(l.labor) });
                  const hasErr = ["name", "quantity", "materialUnitPrice", "laborUnitPrice"].some((f) => lineErr(i, f));
                  const open = openLines.has(l.key) || hasErr;
                  return (
                    <li key={l.key} className="space-y-3 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <b className="block font-semibold [overflow-wrap:anywhere]">{l.name || "Névtelen tétel"}</b>
                          <span className="block text-[15px] text-ink-500">
                            {formatHuf(num(l.material) + num(l.labor))} / {l.unit || "egység"}
                          </span>
                        </span>
                        <b className="shrink-0 whitespace-nowrap">{formatHuf(t.total)}</b>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1">
                          <button type="button" className={stepBtn} onClick={() => bump(l, -1)} aria-label={`${l.name || "Tétel"}: kevesebb`}>
                            −
                          </button>
                          <input
                            className="h-11 w-16 rounded-lg bg-transparent text-center font-bold"
                            inputMode="decimal"
                            value={l.quantity}
                            aria-label={`${l.name || "Tétel"} mennyisége`}
                            onChange={(e) => setLine(l.key, { quantity: e.target.value })}
                          />
                          <button type="button" className={stepBtn} onClick={() => bump(l, 1)} aria-label={`${l.name || "Tétel"}: több`}>
                            +
                          </button>
                          <span className="ml-1 text-[15px] text-ink-500">{l.unit}</span>
                        </span>
                        <span className="flex items-center">
                          <button
                            type="button"
                            className="btn-ghost"
                            aria-expanded={open}
                            onClick={() => toggleLine(l.key)}
                          >
                            {open ? "Kész" : "Ár átírása"}
                          </button>
                          <button
                            type="button"
                            className="btn-ghost px-3 text-bad no-underline"
                            onClick={() => removeLine(l.key)}
                            aria-label={`${l.name || "Tétel"} törlése`}
                          >
                            <TrashIcon />
                          </button>
                        </span>
                      </div>
                      {lineErr(i, "quantity") && <p className="field-error">{lineErr(i, "quantity")}</p>}
                      {open && (
                        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-field p-3">
                          <div className="col-span-2">
                            <label className="label" htmlFor={`${l.key}-name`}>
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
                          <div className="col-span-2">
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
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <datalist id="quote-units">
              {UNITS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" className={whiteBtn} onClick={() => setPickerOpen(true)}>
                Árlistából
              </button>
              <button
                type="button"
                className={whiteBtn}
                onClick={() => {
                  const key = newKey();
                  addLines([{ key, name: "", unit: "db", quantity: "1", material: "0", labor: "0", catalogItemId: null }]);
                  setOpenLines((s) => new Set(s).add(key));
                }}
              >
                Egyedi tétel
              </button>
            </div>
          </section>

          {goBar(
            <button
              type="button"
              className="btn-primary min-h-[54px] w-full rounded-2xl"
              disabled={state.lines.length === 0}
              onClick={() => go(3)}
            >
              {state.lines.length ? `Tovább, ${formatHuf(totals.gross)}` : "Adj hozzá legalább egy tételt"}
            </button>,
          )}
        </div>
      )}

      {step === 3 && (
        <div className="mt-6">
          <div className="rounded-[22px] bg-white px-4" aria-label="Összesítés">
            <button type="button" onClick={() => go(1)} className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3 text-left">
              <span className="min-w-0">
                <span className="block text-[15px] text-ink-500">Ügyfél</span>
                <b className="block font-semibold">{customerName ?? "Nincs megadva"}</b>
                {vehicleLabel && <span className="block text-[15px] text-ink-500">{vehicleLabel}</span>}
              </span>
              <span className="shrink-0 text-[15px] text-ink-500 underline underline-offset-4">Módosítás</span>
            </button>
            {state.title && (
              <div className="border-t border-line py-3">
                <span className="block text-[15px] text-ink-500">Munka</span>
                <b className="block font-semibold">{state.title}</b>
              </div>
            )}
            {state.lines.map((l) => {
              const t = lineTotals({ quantity: num(l.quantity), materialUnitPrice: num(l.material), laborUnitPrice: num(l.labor) });
              return (
                <div key={l.key} className="flex items-center justify-between gap-3 border-t border-line py-3">
                  <span className="min-w-0">
                    <b className="block font-semibold [overflow-wrap:anywhere]">{l.name || "Névtelen tétel"}</b>
                    <span className="block text-[15px] text-ink-500">
                      {l.quantity} {l.unit} × {formatHuf(num(l.material) + num(l.labor))}
                    </span>
                  </span>
                  <b className="shrink-0 whitespace-nowrap">{formatHuf(t.total)}</b>
                </div>
              );
            })}
            <Row label="Anyagköltség" value={formatHuf(totals.materialTotal)} />
            <Row label="Munkadíj" value={formatHuf(totals.laborTotal)} />
            {totals.discount > 0 && <Row label={`Kedvezmény (${totals.discountPercent}%)`} value={`−${formatHuf(totals.discount)}`} />}
            <Row label="Nettó összesen" value={formatHuf(totals.net)} />
            <Row label={vatLabel(vat.mode, vat.rate)} value={vat.mode === "AAM" ? "nincs" : formatHuf(totals.vat)} />
            <p className="total pb-4 text-lg">
              <span>Fizetendő</span>
              <b className="big text-[28px]">{formatHuf(totals.gross)}</b>
            </p>
          </div>

          <details
            className="mt-3 rounded-[22px] bg-white"
            open={moreOpen || !!errors.discountPercent || !!errors.validUntil || !!errors.notes}
            onToggle={(e) => setMoreOpen(e.currentTarget.open)}
          >
            <summary className="flex min-h-[60px] cursor-pointer items-center px-4 font-semibold">Kedvezmény, határidő, megjegyzés</summary>
            <div className="space-y-4 px-4 pb-4">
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
                  {errors.validUntil && <p className="field-error">{errors.validUntil}</p>}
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
                {errors.notes && <p className="field-error">{errors.notes}</p>}
              </div>
            </div>
          </details>

          <p className="mx-1 mt-4 text-[15px] text-ink-500">Mentés után küldheted el az ügyfélnek, linkben vagy PDF-ben.</p>

          {goBar(
            <button type="button" className="btn-primary min-h-[54px] w-full rounded-2xl" onClick={submit} disabled={pending}>
              {pending ? (
                <>
                  <Spinner /> Mentés…
                </>
              ) : (
                "Ajánlat mentése"
              )}
            </button>,
          )}
        </div>
      )}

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
    <div className="flex justify-between gap-4 border-t border-line py-2.5 text-ink-500">
      <span>{label}</span>
      <span className="whitespace-nowrap">{value}</span>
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
      <div className="flex items-center gap-2 border-b border-line p-3">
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
            {trades.length > 1 && <h3 className="mb-1 text-base">{tradeLabel(t)}</h3>}
            <ul>
              {filtered
                .filter((c) => c.trade === t)
                .map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="-mx-3 flex min-h-14 w-[calc(100%+1.5rem)] items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left transition-colors duration-150 hover:bg-field"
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
