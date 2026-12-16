"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useBackClose } from "./use-back-close";

/** A picker from the bottom (phones) or in the middle (computers); the back button closes it. */
export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useBackClose(open, onClose);
  return (
    <dialog
      ref={ref}
      className="pick"
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && children}
    </dialog>
  );
}
