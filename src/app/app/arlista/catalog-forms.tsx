"use client";

import { useActionState, useState } from "react";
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

export function NewCatalogItem({ trade }: { trade: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createCatalogItem, undefined);
  const keepValues = useKeepFormValues(state);

  if (!open) {
    return (
      <button
        type="button"
        className="btn-secondary w-full"
        onClick={() => setOpen(true)}
      >
        Új tétel
      </button>
    );
  }
  return (
    <form
      onSubmit={keepValues}
      action={action}
      className="space-y-3 border-l-[3px] border-ink-900 pl-3"
      noValidate
    >
      <h2 className="text-lg">Új tétel</h2>
      <FormMessage state={state} />
      <input type="hidden" name="trade" value={trade} />
      <ItemFields errors={state?.errors ?? {}} prefix="new" />
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setOpen(false)}
        >
          Bezár
        </button>
        <SubmitButton className="btn-primary">Hozzáadás</SubmitButton>
      </div>
    </form>
  );
}

export function CatalogItemRow({ item }: { item: Item }) {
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
        className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left hover:bg-field"
      >
        <span className="min-w-0">
          <span className="block text-base font-semibold [overflow-wrap:anywhere]">{item.name}</span>
          <span className="block text-sm text-ink-500">
            Anyag: {formatHuf(item.materialPrice)} · Munka:{" "}
            {formatHuf(item.laborPrice)}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-base font-semibold whitespace-nowrap">
            {formatHuf(item.materialPrice + item.laborPrice)}
          </span>
          <span className="block text-sm text-ink-500">/ {item.unit}</span>
        </span>
      </button>
    );
  }
  return (
    <div className="space-y-3 border-l-[3px] border-ink-900 py-3 pl-3">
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
            className="btn-secondary"
            onClick={() => setEditing(false)}
          >
            Mégse
          </button>
          <SubmitButton className="btn-primary">Mentés</SubmitButton>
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
    <form action={action} className="space-y-2 border-t border-line pt-4">
      <input type="hidden" name="trade" value={trade} />
      <p className="text-sm text-ink-500">Csak a hiányzókat adja hozzá, az áraidat nem írja át.</p>
      <SubmitButton className="btn-secondary" pendingText="Hozzáadás…">
        Alap tételek hozzáadása
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
