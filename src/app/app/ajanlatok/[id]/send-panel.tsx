"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sheet } from "@/components/sheet";
import { Icon } from "@/components/panels";
import { markQuoteSent } from "../actions";

type SendProps = {
  quoteId: string;
  link: string;
  message: string;
  subject: string;
  phone: string;
  email: string;
};

/** Right after "Küldés" in the quote sheet: the sending options open over the saved quote. */
export function SendSheet(props: SendProps) {
  const [open, setOpen] = useState(true);
  const router = useRouter();
  const path = usePathname();
  const close = () => {
    setOpen(false);
    // drop ?kuldes=1, so a reload does not open it again
    router.replace(path, { scroll: false });
  };
  return (
    <Sheet open={open} onClose={close} label="Küldés az ügyfélnek">
      <div className="bar">
        <h2>Küldés az ügyfélnek</h2>
        <button type="button" className="x" onClick={close} aria-label="Bezárás">
          <Icon name="x" />
        </button>
      </div>
      <div className="in">
        <SendOptions {...props} />
      </div>
    </Sheet>
  );
}

const noopSubscribe = () => () => {};

/**
 * Share the customer link via copy / SMS / e-mail / native share.
 * Every channel marks the quote as SENT first.
 */
export function SendPanel(props: SendProps) {
  return (
    <section className="card space-y-3 py-4" aria-label="Küldés az ügyfélnek" id="kuldes">
      <SendOptions {...props} />
    </section>
  );
}

function SendOptions({ quoteId, link, message, subject, phone, email }: SendProps) {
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
    <div className="space-y-3">
      {canShare ? (
        <button type="button" className="b p f" onClick={share}>
          Link küldése
        </button>
      ) : (
        <a href={smsHref} onClick={mark} className="b p f">
          Link küldése
        </a>
      )}
      <div className="grid grid-cols-2 gap-2">
        <a href={smsHref} onClick={mark} className="b t">
          SMS
        </a>
        <a href={mailHref} onClick={mark} className="b t">
          E-mail
        </a>
        {canShare && (
          <button type="button" className="b t col-span-2 !whitespace-normal" onClick={share}>
            Viber, WhatsApp, Messenger
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <input readOnly value={link} className="fi text-sm" aria-label="Ügyfél link" onFocus={(e) => e.target.select()} />
        <button type="button" className="b t shrink-0" onClick={copy}>
          {copied ? "Másolva" : "Másolás"}
        </button>
      </div>
    </div>
  );
}
