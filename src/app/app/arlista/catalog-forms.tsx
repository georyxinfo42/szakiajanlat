"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import {
  addDefaultItems,
  createCatalogItem,
  deleteCatalogItem,
  updateCatalogItem,
} from "./actions";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { formatHuf } from "@/lib/format";
import { UNITS } from "@/lib/units";
import type { FormState } from "@/lib/form";
import { GroupMark, Icon, Mark } from "@/components/panels";

type Item = {
  id: string;
  name: string;
  unit: string;
  materialPrice: number;
  laborPrice: number;
  keywords: string;
  trade: string;
};

function ItemFields({
  item,
  errors,
  prefix,
}: {
  item?: Partial<Item>;
  errors: Record<string, string>;
  prefix: string;
}) {
  return (
    <>
      <Field label="Tétel neve" name={`${prefix}-name`} error={errors.name}>
        <input
          id={`${prefix}-name`}
          name="name"
          defaultValue={item?.name}
          className="input"
        />
      </Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Egység" name={`${prefix}-unit`} error={errors.unit}>
          <input
            id={`${prefix}-unit`}
            name="unit"
            defaultValue={item?.unit ?? "m²"}
            list="units"
            className="input"
          />
        </Field>
        <Field
          label="Anyag (Ft)"
          name={`${prefix}-mat`}
          error={errors.materialPrice}
        >
          <input
            id={`${prefix}-mat`}
            name="materialPrice"
            inputMode="numeric"
            defaultValue={item?.materialPrice ?? 0}
            className="input"
          />
        </Field>
        <Field
          label="Munkadíj (Ft)"
          name={`${prefix}-lab`}
          error={errors.laborPrice}
        >
          <input
            id={`${prefix}-lab`}
            name="laborPrice"
            inputMode="numeric"
            defaultValue={item?.laborPrice ?? 0}
            className="input"
          />
        </Field>
      </div>
      <Field
        label="Kulcsszavak (diktáláshoz)"
        name={`${prefix}-kw`}
        error={errors.keywords}
        hint="Vesszővel elválasztva, pl.: csempe, csempézés"
      >
        <input
          id={`${prefix}-kw`}
          name="keywords"
          defaultValue={item?.keywords}
          className="input"
        />
      </Field>
      <datalist id="units">
        {UNITS.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
    </>
  );
}

/** "Új tétel" inside a group: the new item goes into that group (none = "Saját tételek"). */
export function NewCatalogItem({ trade, group = "" }: { trade: string; group?: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createCatalogItem, undefined);
  const keepValues = useKeepFormValues(state);

  if (!open) {
    return (
      <button type="button" className="card ln add !mt-3.5 !px-3.5" onClick={() => setOpen(true)}>
        <Mark icon="plus" hue={165} />
        <span className="g">Új tétel</span>
      </button>
    );
  }
  return (
    <form
      onSubmit={keepValues}
      action={action}
      className="card space-y-3 py-4"
      noValidate
    >
      <h2 className="section-title">Új tétel</h2>
      <FormMessage state={state} />
      <input type="hidden" name="trade" value={trade} />
      <input type="hidden" name="category" value={group} />
      <ItemFields errors={state?.errors ?? {}} prefix="new" />
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setOpen(false)}
        >
          Bezár
        </button>
        <SubmitButton className="b p">Hozzáadás</SubmitButton>
      </div>
    </form>
  );
}

/** One price: tap to edit it in place. The material / labour split is shown only while editing. */
export function CatalogItemRow({ item, group }: { item: Item; group: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action] = useActionState(
    async (prev: FormState, fd: FormData) => {
      const res = await updateCatalogItem(prev, fd);
      if (res?.ok) setEditing(false);
      return res;
    },
    undefined,
  );
  const keepValues = useKeepFormValues(state);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="ln"
        aria-label={`${item.name}, szerkesztés`}
      >
        <GroupMark group={group} />
        <span className="g">
          <b>{item.name}</b>
        </span>
        <span className="r">
          <b>{formatHuf(item.materialPrice + item.laborPrice)}</b>
          <small>/ {item.unit}</small>
        </span>
      </button>
    );
  }
  return (
    <div className="-mx-3.5 space-y-3 border-b border-[#e3e8e5] bg-[#f5f7f6] p-4">
      <form
        onSubmit={keepValues}
        action={action}
        className="space-y-3"
        noValidate
      >
        <FormMessage state={state} />
        <input type="hidden" name="id" value={item.id} />
        <input type="hidden" name="trade" value={item.trade} />
        <ItemFields item={item} errors={state?.errors ?? {}} prefix={item.id} />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="b t"
            onClick={() => setEditing(false)}
          >
            Mégse
          </button>
          <SubmitButton className="b p">Mentés</SubmitButton>
        </div>
      </form>
      <form
        action={deleteCatalogItem}
        onSubmit={(e) => {
          if (!confirm(`Biztosan törlöd: „${item.name}”?`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={item.id} />
        <SubmitButton className="btn-ghost text-bad" pendingText="Törlés…">
          Tétel törlése
        </SubmitButton>
      </form>
    </div>
  );
}

/** Existing users: adds the default items they do not have yet, never touching their own prices. */
export function AddDefaultItems({ trade }: { trade: string }) {
  const [state, action] = useActionState(addDefaultItems, undefined);
  return (
    <form action={action} className="card space-y-3 py-4">
      <input type="hidden" name="trade" value={trade} />
      <p className="text-sm text-ink-500">Csak a hiányzókat adja hozzá, az áraidat nem írja át.</p>
      <SubmitButton className="btn-secondary" pendingText="Hozzáadás…">
        Alap tételek hozzáadása
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

/** Search over every item of the trade; while it is empty, the page below it shows. */
export function PriceSearch({ items, children }: { items: { item: Item; group: string }[]; children: ReactNode }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const found = needle ? items.filter((x) => x.item.name.toLowerCase().includes(needle)) : [];
  return (
    <>
      <label className="sr">
        <Icon name="se" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Keresés az összes tételben" aria-label="Keresés" />
      </label>
      {needle ? (
        <div className="card" aria-live="polite">
          {found.length === 0 && <p className="ln text-[#5a665f]">Nincs ilyen tétel.</p>}
          {found.map((x) => (
            <CatalogItemRow key={x.item.id} item={x.item} group={x.group} />
          ))}
        </div>
      ) : (
        children
      )}
    </>
  );
}

/** Brings the chosen group's chip into view (the chips scroll sideways). */
export function ChipFocus() {
  useEffect(() => {
    document.querySelector(".ch2 [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);
  return null;
}
