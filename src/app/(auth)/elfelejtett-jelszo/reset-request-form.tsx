"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/ui";
import { Turnstile } from "@/components/turnstile";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { requestReset } from "../actions";

export function ResetRequestForm({ turnstileSiteKey }: { turnstileSiteKey: string | null }) {
  const [state, action] = useActionState(requestReset, undefined);
  const keepValues = useKeepFormValues(state);
  if (state?.done)
    return (
      <p role="status" className="text-lg">
        Ha van fiók ezzel a címmel, elküldtük rá a linket. 1 óráig érvényes.
      </p>
    );
  return (
    <form action={action} onSubmit={keepValues} className="space-y-4" noValidate>
      <Field label="E-mail cím" name="email" error={state?.errors?.email}>
        <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="input" required />
      </Field>
      {turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} resetOn={state} />}
      {state?.message && (
        <p role="alert" className="status-bad">
          {state.message}
        </p>
      )}
      <SubmitButton pendingText="Küldés…">Link küldése</SubmitButton>
    </form>
  );
}
