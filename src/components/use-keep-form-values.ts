"use client";

import { useEffect, useRef, type FormEvent } from "react";

type Snapshot = { form: HTMLFormElement; values: Map<string, string[]> };

/**
 * React resets a `<form action={…}>` after every server action, so a validation error would wipe
 * everything the user typed. This puts the submitted values back when the action returns an error.
 *
 *   const keepValues = useKeepFormValues(state);
 *   <form onSubmit={keepValues} action={action}>
 */
export function useKeepFormValues(
  state: { ok?: boolean; errors?: object; message?: string } | undefined,
) {
  const snapshot = useRef<Snapshot | null>(null);

  useEffect(() => {
    const snap = snapshot.current;
    if (!snap || !state || state.ok) return;
    const { form, values: saved } = snap;
    snapshot.current = null;
    for (const el of Array.from(form.elements)) {
      if (!(
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement
      ))
        continue;
      if (
        !el.name ||
        el.type === "file" ||
        el.type === "hidden" ||
        el.type === "submit"
      )
        continue;
      const values = saved.get(el.name) ?? [];
      if (
        el instanceof HTMLInputElement &&
        (el.type === "checkbox" || el.type === "radio")
      ) {
        el.checked = values.includes(el.value);
      } else if (values.length) {
        el.value = values[0];
      }
    }
  }, [state]);

  return function keepValues(e: FormEvent<HTMLFormElement>) {
    const values = new Map<string, string[]>();
    for (const [k, v] of new FormData(e.currentTarget)) {
      if (typeof v === "string") values.set(k, [...(values.get(k) ?? []), v]);
    }
    snapshot.current = { form: e.currentTarget, values };
  };
}
