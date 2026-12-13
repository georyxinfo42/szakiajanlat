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
      <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-green-800">
        Emlékeztető elküldve. 3 nap múlva újra szólunk, ha addig sem válaszol.
      </p>
    );
  }
  return (
    <section className="card space-y-3 border-amber-300 bg-amber-50" aria-labelledby="rem-h">
      <h2 id="rem-h" className="text-lg font-semibold text-amber-900">
        {daysWaiting} napja nincs válasz – küldj emlékeztetőt!
      </h2>
      <p className="text-sm text-amber-900">„{message}”</p>
      <div className="grid grid-cols-2 gap-2">
        {phone && (
          <a href={`sms:${phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(message)}`} onClick={mark} className="btn-primary">
            SMS
          </a>
        )}
        {email && (
          <a
            href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
            onClick={mark}
            className="btn-primary"
          >
            E-mail
          </a>
        )}
        {phone && (
          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} onClick={mark} className="btn-secondary">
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
