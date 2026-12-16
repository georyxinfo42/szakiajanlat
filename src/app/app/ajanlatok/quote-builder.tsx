"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveQuote, type QuotePayload } from "./actions";
import { quoteTotals, lineTotals, vatLabel } from "@/lib/calc";
import { formatHuf, parseHuNumber } from "@/lib/format";
import { UNITS } from "@/lib/units";
import { Spinner } from "@/components/ui";
import { TrashIcon } from "@/components/icons";
import { GroupMark, Icon, Mark, Monogram } from "@/components/panels";
import { DictationPanel, type SuggestedItem } from "./dictation-panel";
import { QuickCustomerForm } from "./quick-customer";
import { useUnsavedGuard } from "@/components/use-unsaved-guard";
import { useBackClose } from "@/components/use-back-close";
import { Sheet } from "@/components/sheet";
import { QuickVehicleForm } from "./quick-vehicle";

export type CatalogOption = {
  id: string;
  name: string;
  unit: string;
  materialPrice: number;
  laborPrice: number;
  trade: string;
  /** the picker's group title ("Burkolás", or "Burkoló: Burkolás" with more trades) */
  group: string;
  /** the price-list group itself, for its mark */
  category: string;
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

const LEAVE = "Az ajánlat nincs elmentve. Biztosan bezárod? A módosítások elvesznek.";

/**
 * New quote and editing: one sheet over the page, the total and "Küldés" fixed at the bottom.
 * "Küldés" saves the quote and opens the sending options on its page.
 */
export function QuoteBuilder({
  initial,
  catalog,
  customers: initialCustomers,
  vehicles: initialVehicles,
  vat,
  showVehicle,
  backHref,
  heading,
  isDraft,
  notice,
  autoDictate = false,
}: {
  initial: BuilderInitial;
  catalog: CatalogOption[];
  customers: { id: string; name: string }[];
  vehicles: { id: string; label: string; customerId: string | null; odometerKm: number | null }[];
  vat: { mode: string; rate: number };
  showVehicle: boolean;
  /** where closing the sheet leads */
  backHref: string;
  heading: string;
  /** a new quote or a draft: the second button saves it as a draft */
  isDraft: boolean;
  notice?: ReactNode;
  /** "Bemondom": open with dictation running */
  autoDictate?: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [customers, setCustomers] = useState(initialCustomers);
  const dirty = state !== initial;
  // any edit replaces the state object, so identity tells whether there are unsaved changes
  const guard = useUnsavedGuard(dirty);
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [picker, setPicker] = useState<"items" | "customer" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState<"send" | "draft" | null>(null);
  const [openLines, setOpenLines] = useState<Set<string>>(() => new Set());
  const [moreOpen, setMoreOpen] = useState(false);

  // the phone's back button closes the sheet, asking first if something would be lost
  useBackClose(true, () => {
    if (dirty && !window.confirm(LEAVE)) return false;
    guard.allowLeave();
    window.history.back();
  });

  const set = <K extends keyof BuilderInitial>(k: K, v: BuilderInitial[K]) => setState((s) => ({ ...s, [k]: v }));
  const setLine = (key: string, patch: Partial<Line>) =>
    setState((s) => ({ ...s, lines: s.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) }));
  const removeLine = (key: string) => setState((s) => ({ ...s, lines: s.lines.filter((l) => l.key !== key) }));
  const addLines = (lines: Line[]) => setState((s) => ({ ...s, lines: [...s.lines, ...lines] }));

  const toggleCatalog = (c: CatalogOption) =>
    setState((s) =>
      s.lines.some((l) => l.catalogItemId === c.id)
        ? { ...s, lines: s.lines.filter((l) => l.catalogItemId !== c.id) }
        : {
            ...s,
            lines: [
              ...s.lines,
              {
                key: newKey(),
                name: c.name,
                unit: c.unit,
                quantity: "1",
                material: String(c.materialPrice),
                labor: String(c.laborPrice),
                catalogItemId: c.id,
              },
            ],
          },
    );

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

  const addCustom = () => {
    const key = newKey();
    addLines([{ key, name: "", unit: "db", quantity: "1", material: "0", labor: "0", catalogItemId: null }]);
    setOpenLines((s) => new Set(s).add(key));
  };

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

  const submit = (mode: "send" | "draft") => {
    setMessage(null);
    setErrors({});
    setSaving(mode);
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
          router.replace(mode === "send" ? `/app/ajanlatok/${res.id}?kuldes=1` : `/app/ajanlatok/${res.id}`);
          router.refresh();
        } else {
          setMessage(res.message);
          const errs = res.errors ?? {};
          setErrors(errs);
          if (errs.discountPercent || errs.validUntil || errs.notes) setMoreOpen(true);
        }
      } catch {
        setMessage("Nem sikerült menteni. Ellenőrizd az internetkapcsolatot, és próbáld újra.");
      }
    });
  };

  const lineErr = (i: number, f: string) => errors[`items.${i}.${f}`];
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
  const categoryOf = new Map(catalog.map((c) => [c.id, c.category]));

  return (
    <div className="docw">
      <div className="doc" role="dialog" aria-modal="true" aria-labelledby="qb-h">
        <div className="bar">
          <h2 id="qb-h">{heading}</h2>
          <Link href={backHref} className="x" aria-label="Bezárás">
            <Icon name="x" />
          </Link>
        </div>
        <div className="in">
          {notice}
          <DictationPanel onAccept={addSuggestions} autoStart={autoDictate} />

          <h3 className="lab">Ügyfél</h3>
          <div className="card !mt-0">
            <button type="button" className="ln" onClick={() => setPicker("customer")}>
              {customerName ? <Monogram name={customerName} /> : <Mark icon="up" hue={165} />}
              <span className="g">
                <b className={customerName ? "" : "add"}>{customerName ?? "Ügyfél kiválasztása"}</b>
              </span>
              {customerName ? <small>Csere</small> : <Icon name="ch" className="ch" />}
            </button>
          </div>
          {errors.customerId && <p className="field-error">{errors.customerId}</p>}

          <label htmlFor="title" className="lab block">
            Munka megnevezése
          </label>
          <input
            id="title"
            className="fi"
            placeholder="pl. Fürdőszoba felújítás"
            value={state.title}
            onChange={(e) => set("title", e.target.value)}
          />
          {errors.title && <p className="field-error">{errors.title}</p>}

          {showVehicle && (
            <>
              <h3 className="lab">Jármű</h3>
              <div className="card !mt-0 grid grid-cols-2 gap-2 !py-3.5">
                <div className="col-span-2 flex items-center gap-3">
                  <Mark icon="car" hue={255} />
                  <label htmlFor="vehicle" className="sr-only">
                    Jármű
                  </label>
                  <select id="vehicle" className="fi" value={state.vehicleId} onChange={(e) => onVehicleChange(e.target.value)}>
                    <option value="">Nincs</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label htmlFor="odo" className="sr-only">
                    Km-óra állás
                  </label>
                  <input
                    id="odo"
                    className="fi"
                    inputMode="numeric"
                    placeholder="Km-óra állás"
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
                  <button type="button" className="add col-span-2 inline-flex min-h-11 items-center" onClick={() => setAddingVehicle(true)}>
                    <Icon name="plus" className="mr-1.5" />
                    Új jármű
                  </button>
                )}
              </div>
            </>
          )}

          <h3 className="lab">Tételek</h3>
          {errors.items && <p className="field-error">{errors.items}</p>}
          <div className="card !mt-0">
            {state.lines.map((l, i) => {
              const t = lineTotals({ quantity: num(l.quantity), materialUnitPrice: num(l.material), laborUnitPrice: num(l.labor) });
              const hasErr = ["name", "quantity", "materialUnitPrice", "laborUnitPrice"].some((f) => lineErr(i, f));
              const open = openLines.has(l.key) || hasErr;
              const label = l.name || "Tétel";
              return (
                <div key={l.key} className="border-b border-[#e3e8e5] py-3">
                  <div className="flex items-center gap-3">
                    <GroupMark group={(l.catalogItemId && categoryOf.get(l.catalogItemId)) || ""} />
                    <span className="min-w-0 flex-1">
                      <b className="block text-[17px] leading-[1.25] font-[680] [overflow-wrap:anywhere]">{l.name || "Névtelen tétel"}</b>
                      <small className="block text-[15px] text-[#5a665f]">
                        {formatHuf(num(l.material) + num(l.labor))} / {l.unit || "egység"}
                      </small>
                    </span>
                    <b className="text-[17px] whitespace-nowrap">{formatHuf(t.total)}</b>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 pl-[57px]">
                    <span className="q">
                      <button type="button" onClick={() => bump(l, -1)} aria-label={`${label}: kevesebb`}>
                        −
                      </button>
                      <input
                        inputMode="decimal"
                        value={l.quantity}
                        aria-label={`${label} mennyisége (${l.unit})`}
                        onChange={(e) => setLine(l.key, { quantity: e.target.value })}
                      />
                      <button type="button" onClick={() => bump(l, 1)} aria-label={`${label}: több`}>
                        +
                      </button>
                    </span>
                    <small className="text-[15px] text-[#5a665f]">{l.unit}</small>
                    <span className="ml-auto flex items-center">
                      <button type="button" className="btn-ghost no-underline" aria-expanded={open} onClick={() => toggleLine(l.key)}>
                        {open ? "Kész" : "Ár átírása"}
                      </button>
                      <button type="button" className="btn-ghost px-3 !text-[#b42318] no-underline" onClick={() => removeLine(l.key)} aria-label={`${label} törlése`}>
                        <TrashIcon />
                      </button>
                    </span>
                  </div>
                  {lineErr(i, "quantity") && <p className="field-error">{lineErr(i, "quantity")}</p>}
                  {open && (
                    <div className="mt-2 grid grid-cols-2 gap-2 rounded-[14px] bg-[#f5f7f6] p-3">
                      <div className="col-span-2">
                        <label className="label" htmlFor={`${l.key}-name`}>
                          Tétel neve
                        </label>
                        <input id={`${l.key}-name`} className="fi font-semibold" value={l.name} onChange={(e) => setLine(l.key, { name: e.target.value })} />
                        {lineErr(i, "name") && <p className="field-error">{lineErr(i, "name")}</p>}
                      </div>
                      <div className="col-span-2">
                        <label className="label" htmlFor={`${l.key}-u`}>
                          Egység
                        </label>
                        <input id={`${l.key}-u`} className="fi" list="quote-units" value={l.unit} onChange={(e) => setLine(l.key, { unit: e.target.value })} />
                      </div>
                      <div>
                        <label className="label" htmlFor={`${l.key}-m`}>
                          Anyag / egység (Ft)
                        </label>
                        <input id={`${l.key}-m`} className="fi" inputMode="numeric" value={l.material} onChange={(e) => setLine(l.key, { material: e.target.value })} />
                        {lineErr(i, "materialUnitPrice") && <p className="field-error">{lineErr(i, "materialUnitPrice")}</p>}
                      </div>
                      <div>
                        <label className="label" htmlFor={`${l.key}-l`}>
                          Munkadíj / egység (Ft)
                        </label>
                        <input id={`${l.key}-l`} className="fi" inputMode="numeric" value={l.labor} onChange={(e) => setLine(l.key, { labor: e.target.value })} />
                        {lineErr(i, "laborUnitPrice") && <p className="field-error">{lineErr(i, "laborUnitPrice")}</p>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <button type="button" className="ln" onClick={() => setPicker("items")}>
              <Mark icon="plus" hue={165} />
              <b className="g add">Tétel hozzáadása</b>
            </button>
            <button type="button" className="ln" onClick={addCustom}>
              <Mark icon="pen" />
              <b className="g add">Egyedi tétel</b>
            </button>
          </div>
          <datalist id="quote-units">
            {UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>

          {state.lines.length > 0 && (
            <dl className="mt-2 px-1 text-[15px] text-[#5a665f]">
              <Row label="Anyagköltség" value={formatHuf(totals.materialTotal)} />
              <Row label="Munkadíj" value={formatHuf(totals.laborTotal)} />
              {totals.discount > 0 && <Row label={`Kedvezmény (${totals.discountPercent}%)`} value={`−${formatHuf(totals.discount)}`} />}
              <Row label="Nettó összesen" value={formatHuf(totals.net)} />
              <Row label={vatLabel(vat.mode, vat.rate)} value={vat.mode === "AAM" ? "nincs" : formatHuf(totals.vat)} />
            </dl>
          )}

          <details className="card !pb-4" open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
            <summary className="flex items-center gap-3 !text-[#14201b]">
              <Mark icon="pen" />
              Kedvezmény, határidő, megjegyzés
            </summary>
            <div className="grid grid-cols-2 gap-2">
              <label>
                Kedvezmény (%)
                <input
                  className="fi mt-1.5"
                  inputMode="decimal"
                  value={state.discountPercent}
                  onChange={(e) => set("discountPercent", e.target.value)}
                />
                {errors.discountPercent && <span className="field-error block">{errors.discountPercent}</span>}
              </label>
              <label>
                Érvényes eddig
                <input type="date" className="fi mt-1.5" value={state.validUntil} onChange={(e) => set("validUntil", e.target.value)} />
                {errors.validUntil && <span className="field-error block">{errors.validUntil}</span>}
              </label>
            </div>
            <label>
              Megjegyzés az ügyfélnek
              <textarea
                rows={3}
                className="fi mt-1.5"
                placeholder="pl. Az anyagot a megrendelő biztosítja. Kezdés egyeztetés szerint."
                value={state.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
              {errors.notes && <span className="field-error block">{errors.notes}</span>}
            </label>
          </details>

          <button type="button" className="b t f mt-4" onClick={() => submit("draft")} disabled={pending || state.lines.length === 0}>
            {pending && saving === "draft" ? (
              <>
                <Spinner /> Mentés…
              </>
            ) : isDraft ? (
              "Mentés piszkozatként"
            ) : (
              "Mentés küldés nélkül"
            )}
          </button>
        </div>

        <div className="foot">
          {message && (
            <p role="alert" className="bad basis-full font-semibold">
              {message}
            </p>
          )}
          <span className="g">
            <small>Fizetendő</small>
            <strong>{formatHuf(totals.gross)}</strong>
          </span>
          <button type="button" className="b p" onClick={() => submit("send")} disabled={pending || state.lines.length === 0}>
            {pending && saving === "send" ? (
              <>
                <Spinner /> Mentés…
              </>
            ) : (
              "Küldés"
            )}
          </button>
        </div>
      </div>

      <Sheet open={picker === "items"} onClose={() => setPicker(null)} label="Tétel választása">
        <ItemPicker catalog={catalog} lines={state.lines} total={totals.gross} onToggle={toggleCatalog} onClose={() => setPicker(null)} />
      </Sheet>
      <Sheet open={picker === "customer"} onClose={() => setPicker(null)} label="Ügyfél választása">
        <CustomerPicker
          customers={customers}
          selected={state.customerId}
          onClose={() => setPicker(null)}
          onSelect={(id) => {
            set("customerId", id);
            setPicker(null);
          }}
          onCreated={(c) => {
            setCustomers((list) => [...list, c].sort((a, b) => a.name.localeCompare(b.name, "hu")));
            set("customerId", c.id);
            setPicker(null);
          }}
        />
      </Sheet>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap">{value}</dd>
    </div>
  );
}

function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="sr !mb-0">
      <Icon name="se" />
      <input type="search" placeholder={label} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** "Mit csinálsz?": the groups as tiles (with how many are chosen), a group's items, or the search hits. */
function ItemPicker({
  catalog,
  lines,
  total,
  onToggle,
  onClose,
}: {
  catalog: CatalogOption[];
  lines: Line[];
  total: number;
  onToggle: (c: CatalogOption) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const needle = q.trim().toLowerCase();
  const groups: { title: string; category: string; items: CatalogOption[] }[] = [];
  for (const c of catalog) {
    const last = groups.at(-1);
    if (last?.title === c.group) last.items.push(c);
    else groups.push({ title: c.group, category: c.category, items: [c] });
  }
  const added = new Set(lines.map((l) => l.catalogItemId));
  const open = groups.find((g) => g.title === group);
  const shown = needle ? catalog.filter((c) => c.name.toLowerCase().includes(needle)) : (open?.items ?? []);
  useEffect(() => {
    if (group) document.querySelector(".pick .ch2 [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [group]);
  return (
    <>
      <div className="bar flex-wrap !pb-3">
        {open && !needle && (
          <button type="button" className="x -ml-3" onClick={() => setGroup(null)} aria-label="Vissza a csoportokhoz">
            <Icon name="bk" />
          </button>
        )}
        <h2>{open && !needle ? open.title : "Mit csinálsz?"}</h2>
        <div className="basis-full pr-2">
          <SearchBox value={q} onChange={setQ} label="Keresés az áraid között" />
        </div>
      </div>
      <div className="in">
        {open && !needle && (
          <div className="ch2 mt-3" role="group" aria-label="Csoportok">
            {groups.map((g) => (
              <button key={g.title} type="button" aria-pressed={g === open} onClick={() => setGroup(g.title)}>
                <GroupMark group={g.category} />
                {g.title}
              </button>
            ))}
          </div>
        )}
        {!open && !needle ? (
          groups.length === 0 ? (
            <p className="py-4 text-center">
              Még nincs árad.{" "}
              <Link href="/app/arlista" className="font-semibold text-[#0b6b4b] underline">
                Áraim
              </Link>
            </p>
          ) : (
            <div className="ti2">
              {groups.map((g) => {
                const n = g.items.filter((c) => added.has(c.id)).length;
                return (
                  <button key={g.title} type="button" className="tl" onClick={() => setGroup(g.title)}>
                    <GroupMark group={g.category} />
                    {n > 0 && <span className="bd">{n}</span>}
                    <span>
                      <b>{g.title}</b>
                      <small>{g.items.length} tétel</small>
                    </span>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <div className="card">
            {shown.length === 0 && (
              <p className="ln">
                Nincs találat.{" "}
                <Link href="/app/arlista" className="font-semibold text-[#0b6b4b] underline">
                  Áraim
                </Link>
              </p>
            )}
            {shown.map((c) => {
              const on = added.has(c.id);
              return (
                <button key={c.id} type="button" className="ln" aria-pressed={on} onClick={() => onToggle(c)}>
                  {on ? <Mark icon="ok" hue={155} /> : needle ? <GroupMark group={c.category} /> : <Mark icon="plus" />}
                  <span className="g">
                    <b>{c.name}</b>
                    {on && <small className="ok">Hozzáadva</small>}
                  </span>
                  <span className="r">
                    <b>{formatHuf(c.materialPrice + c.laborPrice)}</b>
                    <small>/ {c.unit}</small>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="foot">
        <span className="g">
          <small>Eddig</small>
          <strong>{formatHuf(total)}</strong>
        </span>
        <button type="button" className="b p" onClick={onClose}>
          Kész
        </button>
      </div>
    </>
  );
}

function CustomerPicker({
  customers,
  selected,
  onSelect,
  onCreated,
  onClose,
}: {
  customers: { id: string; name: string }[];
  selected: string;
  onSelect: (id: string) => void;
  onCreated: (c: { id: string; name: string }) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const needle = q.trim().toLowerCase();
  const shown = needle ? customers.filter((c) => c.name.toLowerCase().includes(needle)) : customers;
  return (
    <>
      <div className="bar flex-wrap !pb-3">
        <h2>Ki az ügyfél?</h2>
        <button type="button" className="x" onClick={onClose} aria-label="Bezárás">
          <Icon name="x" />
        </button>
        {customers.length > 0 && (
          <div className="basis-full pr-2">
            <SearchBox value={q} onChange={setQ} label="Ügyfél keresése" />
          </div>
        )}
      </div>
      <div className="in">
        <div className="card">
          {adding ? (
            <div className="py-3">
              <QuickCustomerForm initialName={q.trim()} onCancel={() => setAdding(false)} onCreated={onCreated} />
            </div>
          ) : (
            <button type="button" className="ln" onClick={() => setAdding(true)}>
              <Mark icon="up" hue={165} />
              <b className="g add [overflow-wrap:anywhere]">Új ügyfél{q.trim() ? `: ${q.trim()}` : ""}</b>
            </button>
          )}
          {shown.map((c) => (
            <button key={c.id} type="button" className="ln" aria-pressed={c.id === selected} onClick={() => onSelect(c.id)}>
              <Monogram name={c.name} />
              <b className="g">{c.name}</b>
              {c.id === selected && <small className="acc font-semibold">Kiválasztva</small>}
            </button>
          ))}
          {selected && (
            <button type="button" className="ln text-[#5a665f]" onClick={() => onSelect("")}>
              <Mark icon="x" />
              <span className="g">Ügyfél nélkül</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
