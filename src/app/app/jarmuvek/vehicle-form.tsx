"use client";

import { useActionState } from "react";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { createVehicle, updateVehicle } from "./actions";
import { Field, FormMessage, SubmitButton } from "@/components/ui";

type Vehicle = {
  id: string;
  plate: string;
  make: string;
  model: string;
  year: number | null;
  odometerKm: number | null;
  inspectionExpiry: string; // yyyy-mm-dd
  customerId: string | null;
};

export function VehicleForm({
  vehicle,
  customers,
  defaultCustomerId,
}: {
  vehicle?: Vehicle;
  customers: { id: string; name: string }[];
  defaultCustomerId?: string;
}) {
  const [state, action] = useActionState(
    vehicle ? updateVehicle : createVehicle,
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
      {vehicle && <input type="hidden" name="id" value={vehicle.id} />}
      <Field
        label="Rendszám"
        name="plate"
        error={e.plate}
        hint="Pl. ABC-123 vagy AA BB-123"
      >
        <input
          id="plate"
          name="plate"
          defaultValue={vehicle?.plate}
          className="input uppercase"
          autoCapitalize="characters"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Gyártmány" name="make" error={e.make}>
          <input
            id="make"
            name="make"
            defaultValue={vehicle?.make}
            className="input"
            placeholder="pl. Opel"
          />
        </Field>
        <Field label="Típus" name="model" error={e.model}>
          <input
            id="model"
            name="model"
            defaultValue={vehicle?.model}
            className="input"
            placeholder="pl. Astra"
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Évjárat" name="year" error={e.year}>
          <input
            id="year"
            name="year"
            inputMode="numeric"
            defaultValue={vehicle?.year ?? ""}
            className="input"
          />
        </Field>
        <Field label="Km-óra állás" name="odometerKm" error={e.odometerKm}>
          <input
            id="odometerKm"
            name="odometerKm"
            inputMode="numeric"
            defaultValue={vehicle?.odometerKm ?? ""}
            className="input"
          />
        </Field>
      </div>
      <Field
        label="Műszaki vizsga lejárata"
        name="inspectionExpiry"
        error={e.inspectionExpiry}
        hint="30 nappal előtte szólunk, hogy küldj emlékeztetőt."
      >
        <input
          id="inspectionExpiry"
          name="inspectionExpiry"
          type="date"
          defaultValue={vehicle?.inspectionExpiry}
          className="input"
        />
      </Field>
      <Field label="Tulajdonos (ügyfél)" name="customerId" error={e.customerId}>
        <select
          id="customerId"
          name="customerId"
          defaultValue={vehicle?.customerId ?? defaultCustomerId ?? ""}
          className="input"
        >
          <option value="">– nincs –</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <SubmitButton>{vehicle ? "Mentés" : "Jármű hozzáadása"}</SubmitButton>
    </form>
  );
}
