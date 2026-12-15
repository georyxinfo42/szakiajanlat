"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** Copy / share / SMS the public calculator link, plus a QR code (generated in the browser). */
export function SharePanel({ link, sellerName }: { link: string; sellerName: string }) {
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<{ svg: string; png: string } | null>(null);
  const canShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );
  const text = `Nézze meg, mennyibe kerülne a munka: ${link}`;

  useEffect(() => {
    let alive = true;
    // loaded only here, so the QR library never reaches other pages or the server
    import("qrcode").then(async (QR) => {
      const opts = { margin: 2, width: 512, errorCorrectionLevel: "M" as const };
      const [svg, png] = await Promise.all([QR.toString(link, opts), QR.toDataURL(link, opts)]);
      if (alive) setQr({ svg, png });
    });
    return () => {
      alive = false;
    };
  }, [link]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Másold ki a linket:", link);
    }
  };

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="label">A kalkulátorod linkje</span>
        <input readOnly value={link} className="input text-sm" onFocus={(e) => e.currentTarget.select()} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={copy} className="btn-primary">
          {copied ? "Másolva" : "Link másolása"}
        </button>
        {canShare ? (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigator.share({ title: `${sellerName} árkalkulátor`, text, url: link }).catch(() => {})}
          >
            Megosztás
          </button>
        ) : (
          <a className="btn-secondary" href={`sms:?body=${encodeURIComponent(text)}`}>
            SMS
          </a>
        )}
      </div>
      <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-3">
        {qr ? (
          <>
            <div
              className="h-44 w-44 [&>svg]:h-full [&>svg]:w-full"
              role="img"
              aria-label="QR-kód a kalkulátor linkjével"
              dangerouslySetInnerHTML={{ __html: qr.svg }}
            />
            <a href={qr.png} download="kalkulator-qr.png" className="btn-ghost min-h-11 text-sm">
              QR-kód letöltése (PNG)
            </a>
          </>
        ) : (
          <div className="h-44 w-44 animate-pulse rounded-lg bg-slate-100" aria-hidden />
        )}
      </div>
    </div>
  );
}
