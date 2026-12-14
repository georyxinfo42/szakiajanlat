"use client";

import { useActionState, useState } from "react";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { saveProfile } from "./actions";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { TRADES } from "@/lib/trades";
import { VAT_MODES } from "@/lib/validation";
import { ACCEPTED_LOGO_TYPES, resizeLogo } from "@/lib/logo-resize";

type ProfileUser = {
  name: string;
  companyName: string;
  taxNumber: string;
  address: string;
  phone: string;
  vatMode: string;
  vatRate: number;
  trade: string;
  logoUrl: string | null;
  email: string;
};

export function ProfileForm({ user }: { user: ProfileUser }) {
  const [state, action] = useActionState(saveProfile, undefined);
  const keepValues = useKeepFormValues(state);
  const [vatMode, setVatMode] = useState(user.vatMode);
  const [preview, setPreview] = useState<string | null>(user.logoUrl);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [resizing, setResizing] = useState(false);
  const e = state?.errors ?? {};

  return (
    <form
      onSubmit={keepValues}
      action={action}
      className="card space-y-4"
      noValidate
    >
      <FormMessage state={state} />
      <p className="text-sm text-ink-500">Belépési e-mail: {user.email}</p>
      <Field label="Neved" name="name" error={e.name}>
        <input
          id="name"
          name="name"
          defaultValue={user.name}
          className="input"
          autoComplete="name"
        />
      </Field>
      <Field label="Cégnév (ha van)" name="companyName" error={e.companyName}>
        <input
          id="companyName"
          name="companyName"
          defaultValue={user.companyName}
          className="input"
          autoComplete="organization"
        />
      </Field>
      <Field
        label="Adószám"
        name="taxNumber"
        error={e.taxNumber}
        hint="Pl. 12345678-1-12"
      >
        <input
          id="taxNumber"
          name="taxNumber"
          defaultValue={user.taxNumber}
          className="input"
          inputMode="numeric"
        />
      </Field>
      <Field label="Cím" name="address" error={e.address}>
        <input
          id="address"
          name="address"
          defaultValue={user.address}
          className="input"
          autoComplete="street-address"
        />
      </Field>
      <Field label="Telefonszám" name="phone" error={e.phone}>
        <input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={user.phone}
          className="input"
          autoComplete="tel"
        />
      </Field>
      <Field
        label="Szakma"
        name="trade"
        error={e.trade}
        hint="Új szakma választásakor betöltjük annak alap árlistáját is."
      >
        <select
          id="trade"
          name="trade"
          defaultValue={user.trade}
          className="input"
        >
          {TRADES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>

      <fieldset>
        <legend className="label">ÁFA</legend>
        <div className="grid gap-2">
          {VAT_MODES.map((m) => (
            <label
              key={m.id}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${
                vatMode === m.id
                  ? "border-brand-500 bg-brand-50"
                  : "border-slate-300 bg-white"
              }`}
            >
              <input
                type="radio"
                name="vatMode"
                value={m.id}
                checked={vatMode === m.id}
                onChange={() => setVatMode(m.id)}
                className="h-5 w-5 accent-brand-600"
              />
              <span className="text-base">{m.label}</span>
            </label>
          ))}
        </div>
        {vatMode === "OTHER" && (
          <div className="mt-3">
            <Field label="ÁFA-kulcs (%)" name="vatRate" error={e.vatRate}>
              <input
                id="vatRate"
                name="vatRate"
                inputMode="decimal"
                defaultValue={
                  user.vatMode === "OTHER" ? String(user.vatRate) : "18"
                }
                className="input"
              />
            </Field>
          </div>
        )}
        {vatMode !== "OTHER" && (
          <input type="hidden" name="vatRate" value="0" />
        )}
      </fieldset>

      <Field
        label="Logó"
        name="logo"
        error={logoError ?? e.logo}
        hint="PNG, JPG vagy WebP. Feltöltés előtt automatikusan kicsinyítjük."
      >
        <div className="flex items-center gap-4">
          {preview && !removeLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Logó előnézet"
              className="h-16 w-16 rounded-lg border border-slate-200 object-contain"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-ink-500">
              nincs
            </div>
          )}
          <input
            id="logo"
            name="logo"
            type="file"
            accept={ACCEPTED_LOGO_TYPES.join(",")}
            className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:font-semibold"
            onChange={async (ev) => {
              const input = ev.currentTarget;
              const f = input.files?.[0];
              setLogoError(null);
              if (!f) return;
              // never send the original: the input stays empty until the small version is ready
              input.value = "";
              setResizing(true);
              const res = await resizeLogo(f);
              setResizing(false);
              if ("error" in res) {
                setLogoError(res.error);
                return;
              }
              // send the small version instead of the original
              const dt = new DataTransfer();
              dt.items.add(res.file);
              input.files = dt.files;
              setRemoveLogo(false);
              setPreview(URL.createObjectURL(res.file));
            }}
          />
        </div>
        {resizing && (
          <p className="mt-1 text-sm text-ink-600" role="status">
            Kép kicsinyítése…
          </p>
        )}
        {user.logoUrl && (
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="removeLogo"
              value="1"
              checked={removeLogo}
              onChange={(ev) => setRemoveLogo(ev.target.checked)}
              className="h-5 w-5"
            />
            Logó törlése
          </label>
        )}
      </Field>

      <SubmitButton disabled={resizing}>Mentés</SubmitButton>
    </form>
  );
}
