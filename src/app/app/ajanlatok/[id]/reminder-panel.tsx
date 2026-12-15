"use client";

import { useState, useTransition } from "react";
import { markReminderSent } from "../actions";

export function ReminderPanel({
  quoteId,
  daysWaiting,
  message,
  phone,
  email,
  subject,
}: {
  quoteId: string;
  daysWaiting: number;
  message: string;
  phone: string;
  email: string;
  subject: string;
}) {
  const [done, setDone] = useState(false);
  const [, startTransition] = useTransition();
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
  if (done) {
    return (
      <p role="status" className="status-ok">
        Emlékeztető elküldve. 3 nap múlva újra szólunk, ha addig sem válaszol.
      </p>
    );
  }
  return (
    <section className="panel-pad space-y-2 rounded-[24px] bg-brand-600 text-ink-900" aria-labelledby="rem-h">
      <h2 id="rem-h" className="section-title">
        {daysWaiting} napja nincs válasz. Emlékeztető:
      </h2>
      <p className="text-[15px]">„{message}”</p>
      <div className="flex flex-wrap gap-x-4">
        {phone && (
          <a href={`sms:${phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(message)}`} onClick={mark} className="btn-ghost">
            SMS
          </a>
        )}
        {email && (
          <a
            href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
            onClick={mark}
            className="btn-ghost"
          >
            E-mail
          </a>
        )}
        {phone && (
          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} onClick={mark} className="btn-ghost">
            Felhívom
          </a>
        )}
        <button type="button" onClick={mark} className="btn-ghost">
          Már szóltam
        </button>
      </div>
    </section>
  );
}
