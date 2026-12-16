"use client";

import { useActionState } from "react";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { login } from "../actions";
import { FormMessage, SubmitButton } from "@/components/ui";
import { IconField, PasswordField } from "../field-icon";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  const keepValues = useKeepFormValues(state);
  return (
    <form onSubmit={keepValues} action={action} className="mt-2" noValidate>
      <FormMessage state={state} />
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
      <PasswordField label="Jelszó" error={state?.errors?.password} autoComplete="current-password" />
      <SubmitButton className="b p f mt-[22px]" pendingText="Belépés…">
        Belépés
      </SubmitButton>
    </form>
  );
}
