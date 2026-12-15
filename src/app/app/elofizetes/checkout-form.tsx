"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { BottomAction } from "@/components/bottom-action";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { startCheckout } from "./actions";

export type PlanChoice = { id: string; name: string; gross: string; features: string };
export type BillingDefaults = { name: string; postalCode: string; city: string; address: string; taxNumber: string; email: string };

export function CheckoutForm({ plans, defaults, isTest }: { plans: PlanChoice[]; defaults: BillingDefaults; isTest: boolean }) {
  const [state, action] = useActionState(startCheckout, undefined);
  const keepValues = useKeepFormValues(state);
  const e = state?.errors ?? {};
  return (
    <form action={action} onSubmit={keepValues} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <fieldset>
        <legend className="label">Csomag</legend>
        <div className="seg-col">
          {plans.map((p, i) => (
            <label key={p.id} className="grid-cols-[1fr_auto] gap-x-3 py-3!">
              <input type="radio" name="plan" value={p.id} defaultChecked={i === plans.length - 1} />
              <span className="text-base font-semibold">{p.name}</span>
              <span className="text-base font-semibold tabular-nums whitespace-nowrap">{p.gross}</span>
              <span className="col-span-2 text-sm opacity-80">{p.features}</span>
            </label>
          ))}
        </div>
        {e.plan && <p className="field-error">{e.plan}</p>}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="label mb-2 text-lg">Számlázási adatok</legend>
        <Field label="Név vagy cégnév" name="name" error={e.name}>
          <input id="name" name="name" defaultValue={defaults.name} autoComplete="organization" className="input" required />
        </Field>
        <Field label="Adószám" name="taxNumber" error={e.taxNumber}>
          <input id="taxNumber" name="taxNumber" defaultValue={defaults.taxNumber} inputMode="numeric" placeholder="12345678-1-42" className="input" required />
        </Field>
        <div className="grid grid-cols-[6.5rem_1fr] gap-3">
          <Field label="Irsz." name="postalCode" error={e.postalCode}>
            <input id="postalCode" name="postalCode" defaultValue={defaults.postalCode} inputMode="numeric" autoComplete="postal-code" maxLength={4} className="input" required />
          </Field>
          <Field label="Település" name="city" error={e.city}>
            <input id="city" name="city" defaultValue={defaults.city} autoComplete="address-level2" className="input" required />
          </Field>
        </div>
        <Field label="Utca, házszám" name="address" error={e.address}>
          <input id="address" name="address" defaultValue={defaults.address} autoComplete="street-address" className="input" required />
        </Field>
        <Field label="E-mail a számlához" name="email" error={e.email}>
          <input id="email" name="email" type="email" defaultValue={defaults.email} autoComplete="email" inputMode="email" className="input" required />
        </Field>
      </fieldset>

      <div>
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" name="accept" className="mt-1 h-5 w-5 shrink-0 accent-ink-900" />
          <span>
            Vállalkozásként vásárolok, elfogadom az{" "}
            <Link href="/aszf" target="_blank" className="underline underline-offset-4">
              ÁSZF-et
            </Link>
            .
          </span>
        </label>
        {e.accept && <p className="field-error">{e.accept}</p>}
      </div>
      {isTest && <p className="text-sm text-ink-500">Teszt mód: nem terhel kártyát.</p>}
      <BottomAction>
        <SubmitButton className="btn-primary" pendingText="Átirányítás…">
          Tovább a fizetéshez
        </SubmitButton>
      </BottomAction>
    </form>
  );
}
