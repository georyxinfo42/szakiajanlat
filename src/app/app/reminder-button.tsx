"use client";

import { useState, useTransition } from "react";
import { markReminderSent } from "./ajanlatok/actions";

/**
 * "Emlékeztető" on a long-waiting dashboard row: opens the same choices as the reminder on the
 * quote page (SMS, e-mail, call, "already told them") and records the reminder the same way.
 */
export function ReminderButton({
  quoteId,
  message,
  subject,
  phone,
  email,
}: {
  quoteId: string;
  message: string;
  subject: string;
  phone: string;
  email: string;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [, startTransition] = useTransition();
  const tel = phone.replace(/[^\d+]/g, "");
  const mark = () => {
    setDone(true);
    startTransition(async () => {
      try {
        await markReminderSent(quoteId);
      } catch (e) {
        console.warn("markReminderSent failed", e);
      }
    });
  };
  if (done)
    return (
      <p role="status" className="status-ok basis-full pb-1 text-[15px]">
        Emlékeztető elküldve.
      </p>
    );
  const choice = "flex min-h-11 items-center rounded-xl bg-white px-4 font-semibold transition-[background-color,transform] duration-150 ease-out hover:bg-ink-900 hover:text-white active:scale-95";
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`btn min-h-11 shrink-0 px-4 text-[15px] ${open ? "bg-ink-900 text-white" : "bg-brand-600 hover:bg-[#ff8640]"}`}
      >
        Emlékeztető
      </button>
      {open && (
        <div className="basis-full rounded-2xl bg-field p-3">
          <p className="px-1 pb-2 text-[15px] text-ink-700">„{message}”</p>
          <div className="flex flex-wrap gap-1.5">
            {tel && (
              <a href={`sms:${tel}?body=${encodeURIComponent(message)}`} onClick={mark} className={choice}>
                SMS
              </a>
            )}
            {email && (
              <a href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`} onClick={mark} className={choice}>
                E-mail
              </a>
            )}
            {tel && (
              <a href={`tel:${tel}`} onClick={mark} className={choice}>
                Felhívom
              </a>
            )}
            <button type="button" onClick={mark} className={choice}>
              Már szóltam
            </button>
          </div>
        </div>
      )}
    </>
  );
}
