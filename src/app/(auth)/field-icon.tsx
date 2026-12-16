"use client";

import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/panels";

/** A field as in the sample: label above, the icon inside the box. */
export function IconField({
  label,
  icon,
  id,
  error,
  hint,
  children,
}: {
  label: string;
  icon: IconName;
  id: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="fl">
        {label}
      </label>
      <span className="inp">
        <Icon name={icon} />
        {children}
      </span>
      {hint && !error && <p className="mt-1 text-sm text-[#5a665f]">{hint}</p>}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Password field with the eye button that shows what was typed. */
export function PasswordField({ label, error, hint, autoComplete }: { label: string; error?: string; hint?: string; autoComplete: string }) {
  const [shown, setShown] = useState(false);
  return (
    <IconField label={label} icon="lk" id="password" error={error} hint={hint}>
      <input
        id="password"
        name="password"
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        required
      />
      <button type="button" onClick={() => setShown((s) => !s)} aria-label={shown ? "Jelszó elrejtése" : "Jelszó mutatása"} aria-pressed={shown}>
        <Icon name="eye" />
      </button>
    </IconField>
  );
}
