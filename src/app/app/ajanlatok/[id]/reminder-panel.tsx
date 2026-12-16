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
      <p role="status" className="ok font-semibold">
        Emlékeztető elküldve. 3 nap múlva újra szólunk, ha addig sem válaszol.
      </p>
    );
  }
  return (
    <section className="card mt space-y-2 py-4" aria-labelledby="rem-h">
      <h2 id="rem-h" className="section-title acc">
        {daysWaiting} napja nincs válasz. Emlékeztető:
      </h2>
      <p className="text-[15px] text-[#62666d]">„{message}”</p>
      <div className="flex flex-wrap gap-2">
        {phone && (
          <a href={`sms:${phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(message)}`} onClick={mark} className="b t s">
            SMS
          </a>
        )}
        {email && (
          <a
            href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
            onClick={mark}
            className="b t s"
          >
            E-mail
          </a>
        )}
        {phone && (
          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} onClick={mark} className="b t s">
            Felhívom
          </a>
        )}
        <button type="button" onClick={mark} className="b t s">
          Már szóltam
        </button>
      </div>
    </section>
  );
}
