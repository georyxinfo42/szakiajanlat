"use client";

import { useState, useTransition } from "react";
import { createVehicleQuick } from "../jarmuvek/actions";
import { Spinner } from "@/components/ui";

export type QuickVehicle = { id: string; label: string; customerId: string | null; odometerKm: number | null };

/** Inline "new vehicle" form inside the quote builder; the vehicle is linked to the selected customer. */
export function QuickVehicleForm({
  customerId,
  onCreated,
  onCancel,
}: {
  customerId: string;
  onCreated: (v: QuickVehicle) => void;
  onCancel: () => void;
}) {
  const [plate, setPlate] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () => {
    setMessage(null);
    startTransition(async () => {
      try {
        const res = await createVehicleQuick({ plate, make, model, customerId: customerId || "" });
        if (res.ok) onCreated(res.vehicle);
        else setErrors(res.errors);
      } catch {
        setMessage("Nem sikerült menteni. Ellenőrizd az internetkapcsolatot.");
      }
    });
  };

  return (
    <div className="col-span-2 space-y-3 rounded-xl border border-brand-100 bg-brand-50 p-3" role="group" aria-label="Új jármű">
      <div>
        <label htmlFor="qv-plate" className="label">
          Rendszám
        </label>
        <input
          id="qv-plate"
          className="input uppercase"
          autoComplete="off"
          autoCapitalize="characters"
          autoFocus
          value={plate}
          onChange={(e) => setPlate(e.target.value)}
        />
        {errors.plate && <p className="field-error">{errors.plate}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="qv-make" className="label">
            Gyártmány
          </label>
          <input id="qv-make" className="input" autoComplete="off" value={make} onChange={(e) => setMake(e.target.value)} />
        </div>
        <div>
          <label htmlFor="qv-model" className="label">
            Típus
          </label>
          <input id="qv-model" className="input" autoComplete="off" value={model} onChange={(e) => setModel(e.target.value)} />
        </div>
      </div>
      {errors.customerId && <p className="field-error">{errors.customerId}</p>}
      {message && (
        <p role="alert" className="text-sm text-red-700">
          {message}
        </p>
      )}
      <p className="text-sm text-ink-500">
        {customerId ? "A kiválasztott ügyfélhez kerül." : "Tipp: előbb válassz ügyfelet, és hozzá kerül a jármű."} A többi adatot
        (évjárat, műszaki) később a Járműveknél adhatod meg.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={pending}>
          Mégse
        </button>
        <button type="button" className="btn-primary" onClick={save} disabled={pending}>
          {pending ? <Spinner /> : null} Jármű mentése
        </button>
      </div>
    </div>
  );
}
