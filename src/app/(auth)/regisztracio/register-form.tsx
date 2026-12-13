"use client";

import { useActionState } from "react";
import { register } from "../actions";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { TRADES } from "@/lib/trades";

export function RegisterForm() {
  const [state, action] = useActionState(register, undefined);
  return (
    <form action={action} className="card space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Neved" name="name" error={state?.errors?.name}>
        <input id="name" name="name" autoComplete="name" className="input" required />
      </Field>
      <Field label="E-mail cím" name="email" error={state?.errors?.email}>
        <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="input" required />
      </Field>
      <Field label="Jelszó" name="password" error={state?.errors?.password} hint="Legalább 8 karakter.">
        <input id="password" name="password" type="password" autoComplete="new-password" className="input" required />
      </Field>
      <Field label="Szakmád" name="trade" error={state?.errors?.trade} hint="Ehhez töltünk be kész árlistát.">
        <select id="trade" name="trade" className="input" defaultValue="">
          <option value="" disabled>
            Válassz…
          </option>
          {TRADES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <SubmitButton pendingText="Fiók létrehozása…">Fiók létrehozása</SubmitButton>
    </form>
  );
}
