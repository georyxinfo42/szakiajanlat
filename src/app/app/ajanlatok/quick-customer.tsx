"use client";

import { useState, useTransition } from "react";
import { createCustomerQuick } from "../ugyfelek/actions";
import { Spinner } from "@/components/ui";

/** Inline "new customer" form inside the quote builder: the unsaved quote stays on screen. */
export function QuickCustomerForm({
  onCreated,
  onCancel,
  initialName = "",
}: {
  onCreated: (c: { id: string; name: string }) => void;
  onCancel: () => void;
  /** what was typed in the picker's search box */
  initialName?: string;
}) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () => {
    setMessage(null);
    startTransition(async () => {
      try {
        const res = await createCustomerQuick({ name, phone });
        if (res.ok) onCreated(res.customer);
        else {
          setErrors(res.errors ?? {});
          setMessage(res.message ?? null);
        }
      } catch {
        setMessage("Nem sikerült menteni. Ellenőrizd az internetkapcsolatot.");
      }
    });
  };

  return (
    <div className="mt-2 space-y-3 rounded-[18px] bg-[#eaf5f0] p-4" role="group" aria-label="Új ügyfél">
      <div>
        <label htmlFor="qc-name" className="label">
          Új ügyfél neve
        </label>
        <input
          id="qc-name"
          className="fi"
          autoComplete="off"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            }
          }}
        />
        {errors.name && <p className="field-error">{errors.name}</p>}
      </div>
      <div>
        <label htmlFor="qc-phone" className="label">
          Telefon (nem kötelező)
        </label>
        <input
          id="qc-phone"
          className="fi"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        {errors.phone && <p className="field-error">{errors.phone}</p>}
      </div>
      {message && (
        <p role="alert" className="field-error">
          {message}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="b t !bg-white" onClick={onCancel} disabled={pending}>
          Mégse
        </button>
        <button type="button" className="b p" onClick={save} disabled={pending}>
          {pending ? <Spinner /> : null} Ügyfél mentése
        </button>
      </div>
    </div>
  );
}
