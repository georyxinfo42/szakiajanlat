"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { BottomAction } from "@/components/bottom-action";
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

  const share = async () => {
    try {
      await navigator.share({ title: subject, text: message, url: link });
      mark();
    } catch {
      /* user cancelled */
    }
  };

  return (
    <section className="space-y-3 border-t border-line pt-4" aria-labelledby="send-h" id="kuldes">
      <h2 id="send-h" className="text-xl">
        Küldés az ügyfélnek
      </h2>
      <div className="flex gap-2">
        <input readOnly value={link} className="input text-sm" aria-label="Ügyfél link" onFocus={(e) => e.target.select()} />
        <button type="button" className="btn-secondary shrink-0" onClick={copy}>
          {copied ? "Másolva" : "Másolás"}
        </button>
      </div>
      <div className="flex flex-wrap gap-x-4">
        <a href={smsHref} onClick={mark} className="btn-ghost">
          SMS
        </a>
        <a href={mailHref} onClick={mark} className="btn-ghost">
          E-mail
        </a>
        {canShare && (
          <button type="button" className="btn-ghost" onClick={share}>
            Viber, WhatsApp, Messenger
          </button>
        )}
      </div>
      <BottomAction>
        {canShare ? (
          <button type="button" className="btn-primary" onClick={share}>
            Link küldése
          </button>
        ) : (
          <a href={smsHref} onClick={mark} className="btn-primary">
            Link küldése
          </a>
        )}
      </BottomAction>
    </section>
  );
}
