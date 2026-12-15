"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { setNewPassword } from "../actions";

export function NewPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(setNewPassword, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <Field label="Új jelszó" name="password" error={state?.errors?.password} hint="Legalább 8 karakter. Minden eszközön kilépünk.">
        <input id="password" name="password" type="password" autoComplete="new-password" className="input" required />
      </Field>
      <SubmitButton pendingText="Mentés…">Jelszó mentése</SubmitButton>
    </form>
  );
}
