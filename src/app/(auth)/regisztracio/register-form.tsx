"use client";

import Link from "next/link";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { useActionState } from "react";
import { register } from "../actions";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { TRADES } from "@/lib/trades";

export function RegisterForm() {
  const [state, action] = useActionState(register, undefined);
  const keepValues = useKeepFormValues(state);
  return (
    <form
      onSubmit={keepValues}
      action={action}
      className="space-y-4"
      noValidate
    >
      <FormMessage state={state} />
      <Field label="Neved" name="name" error={state?.errors?.name}>
        <input
          id="name"
          name="name"
          autoComplete="name"
          className="input"
          required
        />
      </Field>
      <Field label="E-mail cím" name="email" error={state?.errors?.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          className="input"
          required
        />
      </Field>
      <Field
        label="Jelszó"
        name="password"
        error={state?.errors?.password}
        hint="Legalább 8 karakter."
      >
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          className="input"
          required
        />
      </Field>
      <Field
        label="Szakmád"
        name="trade"
        error={state?.errors?.trade}
        hint="Ehhez töltünk be kész árlistát."
      >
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
      <div>
        <label htmlFor="accept" className="flex min-h-11 items-start gap-3 text-base">
          <input
            id="accept"
            name="accept"
            type="checkbox"
            required
            aria-invalid={state?.errors?.accept ? true : undefined}
            aria-describedby={
              state?.errors?.accept ? "accept-error" : undefined
            }
            className="mt-0.5 h-6 w-6 shrink-0 accent-ink-900"
          />
          <span>
            Elfogadom az{" "}
            <Link
              href="/aszf"
              target="_blank"
              className="font-semibold underline underline-offset-4"
            >
              ÁSZF-et
            </Link>{" "}
            és az{" "}
            <Link
              href="/adatkezeles"
              target="_blank"
              className="font-semibold underline underline-offset-4"
            >
              Adatkezelési tájékoztatót
            </Link>
            .
          </span>
        </label>
        {state?.errors?.accept && (
          <p id="accept-error" className="field-error">
            {state.errors.accept}
          </p>
        )}
      </div>
      <SubmitButton pendingText="Fiók létrehozása…">
        Fiók létrehozása
      </SubmitButton>
    </form>
  );
}
