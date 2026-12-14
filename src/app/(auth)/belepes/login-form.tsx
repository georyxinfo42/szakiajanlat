"use client";

import { useActionState } from "react";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { login } from "../actions";
import { Field, FormMessage, SubmitButton } from "@/components/ui";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  const keepValues = useKeepFormValues(state);
  return (
    <form
      onSubmit={keepValues}
      action={action}
      className="card space-y-4"
      noValidate
    >
      <FormMessage state={state} />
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
      <Field label="Jelszó" name="password" error={state?.errors?.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="input"
          required
        />
      </Field>
      <SubmitButton pendingText="Belépés…">Belépés</SubmitButton>
    </form>
  );
}
