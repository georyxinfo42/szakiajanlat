"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { markQuoteSent } from "../actions";

const noopSubscribe = () => () => {};

/**
 * Share the customer link via copy / SMS / e-mail / native share.
 * Every channel marks the quote as SENT first.
 */
export function SendPanel({
  quoteId,
  link,
  message,
  subject,
  phone,
  email,
}: {
  quoteId: string;
  link: string;
  message: string;
  subject: string;
  phone: string;
  email: string;
}) {
  const [copied, setCopied] = useState(false);
  const [, startTransition] = useTransition();
  const canShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  // best effort: the link itself already works, a failed status update must not break sending
  const mark = () =>
    startTransition(async () => {
      try {
        await markQuoteSent(quoteId);
      } catch (e) {
        console.warn("markQuoteSent failed", e);
      }
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Másold ki a linket:", link);
    }
    mark();
  };

  const smsHref = `sms:${phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(message)}`;
  const mailHref = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;

  return (
    <section className="card space-y-3" aria-labelledby="send-h">
      <h2 id="send-h" className="text-lg font-semibold">
        Küldés az ügyfélnek
      </h2>
      <p className="text-sm text-ink-700">
        Az ügyfél a linken megnézi az ajánlatot, és egy gombnyomással elfogadja vagy elutasítja.
      </p>
      <div className="flex gap-2">
        <input readOnly value={link} className="input text-sm" aria-label="Ügyfél link" onFocus={(e) => e.target.select()} />
        <button type="button" className="btn-secondary shrink-0" onClick={copy}>
          {copied ? "Másolva ✓" : "Másol"}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a href={smsHref} onClick={mark} className="btn-primary">
          SMS
        </a>
        <a href={mailHref} onClick={mark} className="btn-primary">
          E-mail
        </a>
        {canShare && (
          <button
            type="button"
            className="btn-secondary col-span-2"
            onClick={async () => {
              try {
                await navigator.share({ title: subject, text: message, url: link });
                mark();
              } catch {
                /* user cancelled */
              }
            }}
          >
            Megosztás (Viber, WhatsApp, Messenger…)
          </button>
        )}
      </div>
    </section>
  );
}
