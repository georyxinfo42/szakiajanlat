"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import { saveCalculatorPrices } from "./actions";

export type ReviewItem = {
  id: string;
  name: string;
  unit: string;
  materialPrice: number;
  laborPrice: number;
  category: string;
};

/** The calculator's items with their price-list prices; saving writes the price list itself. */
export function PriceReview({
  trade,
  items,
  confirmed,
  canConfirm,
}: {
  trade: string;
  items: ReviewItem[];
  confirmed: boolean;
  canConfirm: boolean;
}) {
  const [state, action] = useActionState(saveCalculatorPrices, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="trade" value={trade} />
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
        {items.map((it) => (
          <li key={it.id} className="space-y-2 p-3">
            <p className="font-semibold">
              {it.name} <span className="font-normal text-ink-500">/ {it.unit}</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-sm text-ink-700">Anyag (Ft)</span>
                <input
                  name={`m_${it.id}`}
                  defaultValue={it.materialPrice}
                  inputMode="numeric"
                  className="input"
                  aria-invalid={!!state?.errors?.[it.id]}
                />
              </label>
              <label className="block">
                <span className="text-sm text-ink-700">Munkadíj (Ft)</span>
                <input
                  name={`l_${it.id}`}
                  defaultValue={it.laborPrice}
                  inputMode="numeric"
                  className="input"
                  aria-invalid={!!state?.errors?.[it.id]}
                />
              </label>
            </div>
            {state?.errors?.[it.id] && (
              <p className="field-error" role="alert">
                {state.errors[it.id]}
              </p>
            )}
          </li>
        ))}
      </ul>
      <FormMessage state={state} />
      <div className="grid gap-2 sm:grid-cols-2">
        <SubmitButton className="btn-secondary w-full" pendingText="Mentés…">
          Árak mentése
        </SubmitButton>
        <SubmitButton
          className="btn-primary w-full"
          name="confirm"
          value="1"
          pendingText="Jóváhagyás…"
          disabled={!canConfirm}
        >
          {confirmed ? "Mentés, ezek az én áraim" : "Ezek az én áraim"}
        </SubmitButton>
      </div>
    </form>
  );
}
