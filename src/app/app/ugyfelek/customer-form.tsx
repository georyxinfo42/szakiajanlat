"use client";

import { useActionState } from "react";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { createCustomer, updateCustomer } from "./actions";
import { Field, FormMessage, SubmitButton } from "@/components/ui";

type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
};

export function CustomerForm({ customer }: { customer?: Customer }) {
  const [state, action] = useActionState(
    customer ? updateCustomer : createCustomer,
    undefined,
  );
  const keepValues = useKeepFormValues(state);
  const e = state?.errors ?? {};
  return (
    <form
      onSubmit={keepValues}
      action={action}
      className="card space-y-4"
      noValidate
    >
      <FormMessage state={state} />
      {customer && <input type="hidden" name="id" value={customer.id} />}
      <Field label="Név" name="name" error={e.name}>
        <input
          id="name"
          name="name"
          defaultValue={customer?.name}
          className="input"
          autoComplete="off"
        />
      </Field>
      <Field label="Telefonszám" name="phone" error={e.phone}>
        <input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={customer?.phone}
          className="input"
        />
      </Field>
      <Field label="E-mail" name="email" error={e.email}>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          defaultValue={customer?.email}
          className="input"
        />
      </Field>
      <Field label="Cím (munkavégzés helye)" name="address" error={e.address}>
        <input
          id="address"
          name="address"
          defaultValue={customer?.address}
          className="input"
        />
      </Field>
      <Field label="Megjegyzés" name="notes" error={e.notes}>
        <textarea
          id="notes"
          name="notes"
          defaultValue={customer?.notes}
          rows={3}
          className="input py-3"
        />
      </Field>
      <SubmitButton>{customer ? "Mentés" : "Ügyfél létrehozása"}</SubmitButton>
    </form>
  );
}
