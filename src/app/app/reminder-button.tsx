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
      <p role="status" className="ok shrink-0 text-[15px] font-semibold">
        Emlékeztető elküldve.
      </p>
    );
  const choice = "b t s";
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`b s ${open ? "p" : "t"}`}
      >
        Emlékeztető
      </button>
      {open && (
        <div className="basis-full pb-3.5">
          <p className="pb-2 text-[15px] text-[#62666d]">„{message}”</p>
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
