"use client";

import Link from "next/link";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { useActionState } from "react";
import { register } from "../actions";
import { FormMessage, SubmitButton } from "@/components/ui";
import { IconField, PasswordField } from "../field-icon";
import { TRADES } from "@/lib/trades";

export function RegisterForm({ trade = "" }: { trade?: string }) {
  const [state, action] = useActionState(register, undefined);
  const keepValues = useKeepFormValues(state);
  return (
    <form
      onSubmit={keepValues}
      action={action}
      className="mt-2"
      noValidate
    >
      <FormMessage state={state} />
      <IconField label="Szakmád" icon="wr" id="trade" error={state?.errors?.trade} hint="Ehhez töltünk be kész árlistát.">
        <select id="trade" name="trade" defaultValue={trade} aria-invalid={state?.errors?.trade ? true : undefined}>
          <option value="" disabled>
            Válassz…
          </option>
          {TRADES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </IconField>
      <IconField label="Neved" icon="up" id="name" error={state?.errors?.name}>
        <input id="name" name="name" autoComplete="name" aria-invalid={state?.errors?.name ? true : undefined} required />
      </IconField>
      <IconField label="E-mail" icon="ml" id="email" error={state?.errors?.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={state?.errors?.email ? true : undefined}
          required
        />
      </IconField>
      <PasswordField label="Jelszó" error={state?.errors?.password} hint="Legalább 8 karakter." autoComplete="new-password" />
      <div className="mt-5">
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
            className="mt-0.5 h-6 w-6 shrink-0 accent-[#0b6b4b]"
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
      <SubmitButton className="b p f mt-5" pendingText="Fiók létrehozása…">
        Fiók létrehozása
      </SubmitButton>
    </form>
  );
}
