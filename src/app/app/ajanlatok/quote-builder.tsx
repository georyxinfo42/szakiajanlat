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
import { CheckIcon, PlusIcon, TrashIcon, XIcon } from "@/components/icons";
import { ListHeading, Monogram, PageHeader, PIcon, Shape } from "@/components/panels";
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
  trade,
  startStep = 1,
  autoDictate = false,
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
  /** the user's trade, for the pattern of the orange header */
  trade: string;
  startStep?: 1 | 2 | 3;
  /** "Bemondom" on the home page: open the work step with dictation running */
  autoDictate?: boolean;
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
  const [step, setStep] = useState<Step>(startStep);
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

  // sticky only on the long item list; on the short steps it would cover the last field
  const goBar = (children: ReactNode) => (
    <div className={`${step === 2 ? "go" : "mt-[18px]"} space-y-2`}>
      {message && (
        <p role="alert" className="status-bad rounded-[15px] bg-[#f4f4f1] px-4 py-3">
          {message}
        </p>
      )}
      {children}
    </div>
  );

  return (
    <div className="nar">
      <PageHeader
        color="or"
        trade={trade}
        title={STEPS[step - 1]}
        backButton={
          step > 1 ? (
            <button type="button" onClick={() => go((step - 1) as Step)} className="bk">
              <PIcon name="bk" />
              Vissza
            </button>
          ) : (
            <Link href={backHref} className="bk">
              <PIcon name="bk" />
              {backLabel}
            </Link>
          )
        }
      >
        {eyebrow && <p className="pm mt-1">{eyebrow}</p>}
        <ol className="steps" aria-label="Lépések">
          {STEPS.map((t, i) => {
            const n = (i + 1) as Step;
            return (
              <li key={t}>
                <button type="button" onClick={() => go(n)} aria-current={n === step ? "step" : undefined} aria-label={`${n}. lépés: ${t}`}>
                  <i className={n === step ? "c" : n < step ? "a" : ""} />
                </button>
              </li>
            );
          })}
        </ol>
      </PageHeader>
      {notice}

      {step === 1 && (
        <div>
          <section aria-labelledby="cust-h">
            <ListHeading id="cust-h">Ügyfeleid</ListHeading>
            {customers.length > 6 && (
              <input
                className="input mb-2"
                placeholder="Ügyfél keresése…"
                aria-label="Ügyfél keresése"
                value={customerQuery}
                onChange={(e) => setCustomerQuery(e.target.value)}
              />
            )}
            <div className="ls max-h-[460px] overflow-y-auto">
              {shownCustomers.map((c) => {
                const on = c.id === state.customerId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set("customerId", on ? "" : c.id)}
                    className={`hover-row ${on ? "bg-[#ebebe6]" : ""}`}
                  >
                    <Monogram name={c.name} />
                    <b className="g [overflow-wrap:anywhere]">{c.name}</b>
                    {on && <CheckIcon className="h-6 w-6 shrink-0 text-ok" strokeWidth={2.6} />}
                  </button>
                );
              })}
              {addingCustomer ? (
                <div className="!block">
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
                <button type="button" className="hover-row font-semibold" onClick={() => setAddingCustomer(true)}>
                  <span className="av a2" aria-hidden="true">
                    <PlusIcon className="h-5 w-5" />
                  </span>
                  Új ügyfél
                </button>
              )}
            </div>
            {customerQuery && shownCustomers.length === 0 && <p className="sm2 mx-1 mt-2">Nincs ilyen ügyfél.</p>}
            {errors.customerId && <p className="field-error">{errors.customerId}</p>}
          </section>

          {showVehicle && (
            <section aria-labelledby="veh-h">
              <ListHeading id="veh-h">Jármű</ListHeading>
              <div className="grid grid-cols-2 gap-2 rounded-[24px] bg-[#f4f4f1] p-4">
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
            <ListHeading>
              <label htmlFor="title">Munka megnevezése</label>
            </ListHeading>
            <div className="rounded-[24px] bg-[#f4f4f1] p-2">
              <input
                id="title"
                className="fi"
                placeholder="pl. Fürdőszoba felújítás"
                value={state.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </div>
            {errors.title && <p className="field-error">{errors.title}</p>}
          </section>

          {goBar(
            <button type="button" className="pbtn o f" onClick={() => go(2)}>
              <span className="truncate">{customerName ? `Tovább, ${customerName}` : "Tovább"}</span>
            </button>,
          )}
        </div>
      )}

      {step === 2 && (
        <div className="mt-3">
          <DictationPanel onAccept={addSuggestions} autoStart={autoDictate} />

          <section aria-labelledby="items-h">
            <ListHeading id="items-h">Tételek ({state.lines.length})</ListHeading>
            {errors.items && <p className="field-error mb-2">{errors.items}</p>}
            {state.lines.length === 0 ? (
              <p className="rounded-[24px] bg-[#f4f4f1] px-4 py-5 text-[#5c5c59]">Mondd be, vagy válassz az árlistából.</p>
            ) : (
              <div className="ls">
                {state.lines.map((l, i) => {
                  const t = lineTotals({ quantity: num(l.quantity), materialUnitPrice: num(l.material), laborUnitPrice: num(l.labor) });
                  const hasErr = ["name", "quantity", "materialUnitPrice", "laborUnitPrice"].some((f) => lineErr(i, f));
                  const open = openLines.has(l.key) || hasErr;
                  return (
                    <div key={l.key} className="!block space-y-2">
                      <div className="flex items-start gap-3">
                        <span className="g min-w-0">
                          <b className="[overflow-wrap:anywhere]">{l.name || "Névtelen tétel"}</b>
                          <small>
                            {formatHuf(num(l.material) + num(l.labor))} / {l.unit || "egység"}
                          </small>
                        </span>
                        <b className="r">{formatHuf(t.total)}</b>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="q">
                          <button type="button" onClick={() => bump(l, -1)} aria-label={`${l.name || "Tétel"}: kevesebb`}>
                            −
                          </button>
                          <input
                            inputMode="decimal"
                            value={l.quantity}
                            aria-label={`${l.name || "Tétel"} mennyisége`}
                            onChange={(e) => setLine(l.key, { quantity: e.target.value })}
                          />
                          <button type="button" onClick={() => bump(l, 1)} aria-label={`${l.name || "Tétel"}: több`}>
                            +
                          </button>
                          <small className="ml-1">{l.unit}</small>
                        </span>
                        <span className="flex items-center">
                          <button type="button" className="btn-ghost" aria-expanded={open} onClick={() => toggleLine(l.key)}>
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
                        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-3">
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
                            <input id={`${l.key}-u`} className="input" list="quote-units" value={l.unit} onChange={(e) => setLine(l.key, { unit: e.target.value })} />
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
                    </div>
                  );
                })}
              </div>
            )}
            <datalist id="quote-units">
              {UNITS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="pbtn" onClick={() => setPickerOpen(true)}>
                Árlistából
              </button>
              <button
                type="button"
                className="pbtn"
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
            <button type="button" className="pbtn o f" disabled={state.lines.length === 0} onClick={() => go(3)}>
              {state.lines.length ? `Tovább, ${formatHuf(totals.gross)}` : "Válassz legalább egy tételt"}
            </button>,
          )}
        </div>
      )}

      {step === 3 && (
        <div>
          <ListHeading>Ügyfél</ListHeading>
          <div className="ls">
            <button type="button" onClick={() => go(1)} className="hover-row">
              {customerName ? <Monogram name={customerName} /> : null}
              <span className="g min-w-0">
                <b className="[overflow-wrap:anywhere]">{customerName ?? "Nincs megadva"}</b>
                {(vehicleLabel || state.title) && <small>{[state.title, vehicleLabel].filter(Boolean).join(", ")}</small>}
              </span>
              <small className="underline underline-offset-4">Módosítás</small>
            </button>
          </div>
          <ListHeading>Tételek</ListHeading>
          <div className="ls" aria-label="Összesítés">
            {state.lines.map((l) => {
              const t = lineTotals({ quantity: num(l.quantity), materialUnitPrice: num(l.material), laborUnitPrice: num(l.labor) });
              return (
                <div key={l.key}>
                  <span className="g min-w-0">
                    <b className="[overflow-wrap:anywhere]">{l.name || "Névtelen tétel"}</b>
                    <small>
                      {l.quantity} {l.unit} × {formatHuf(num(l.material) + num(l.labor))}
                    </small>
                  </span>
                  <b className="r">{formatHuf(t.total)}</b>
                </div>
              );
            })}
            <Row label="Anyagköltség" value={formatHuf(totals.materialTotal)} />
            <Row label="Munkadíj" value={formatHuf(totals.laborTotal)} />
            {totals.discount > 0 && <Row label={`Kedvezmény (${totals.discountPercent}%)`} value={`−${formatHuf(totals.discount)}`} />}
            <Row label="Nettó összesen" value={formatHuf(totals.net)} />
            <Row label={vatLabel(vat.mode, vat.rate)} value={vat.mode === "AAM" ? "nincs" : formatHuf(totals.vat)} />
          </div>
          <section className="pn c-nv mt-3">
            <Shape color="nv" size={130} />
            <h2>Fizetendő</h2>
            <strong className="pbig block text-[clamp(32px,10vw,42px)] [overflow-wrap:anywhere]">{formatHuf(totals.gross)}</strong>
          </section>

          <details
            className="dt"
            open={moreOpen || !!errors.discountPercent || !!errors.validUntil || !!errors.notes}
            onToggle={(e) => setMoreOpen(e.currentTarget.open)}
          >
            <summary>Kedvezmény, határidő, megjegyzés</summary>
            <div className="space-y-4 px-4 pb-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="discount" className="text-[15px] font-semibold">
                    Kedvezmény (%)
                  </label>
                  <input
                    id="discount"
                    className="fi mt-1.5"
                    inputMode="decimal"
                    value={state.discountPercent}
                    onChange={(e) => set("discountPercent", e.target.value)}
                  />
                  {errors.discountPercent && <p className="field-error">{errors.discountPercent}</p>}
                </div>
                <div>
                  <label htmlFor="valid" className="text-[15px] font-semibold">
                    Érvényes eddig
                  </label>
                  <input id="valid" type="date" className="fi mt-1.5" value={state.validUntil} onChange={(e) => set("validUntil", e.target.value)} />
                  {errors.validUntil && <p className="field-error">{errors.validUntil}</p>}
                </div>
              </div>
              <div>
                <label htmlFor="notes" className="text-[15px] font-semibold">
                  Megjegyzés az ügyfélnek
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  className="fi mt-1.5"
                  placeholder="pl. Az anyagot a megrendelő biztosítja. Kezdés egyeztetés szerint."
                  value={state.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
                {errors.notes && <p className="field-error">{errors.notes}</p>}
              </div>
            </div>
          </details>

          <p className="sm2 mx-1 mt-4">Mentés után küldheted el az ügyfélnek, linkben vagy PDF-ben.</p>

          {goBar(
            <button type="button" className="pbtn o f" onClick={submit} disabled={pending}>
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
    <div className="!min-h-[48px] text-[15px] text-[#5c5c59]">
      <span className="g">{label}</span>
      <span className="r">{value}</span>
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
