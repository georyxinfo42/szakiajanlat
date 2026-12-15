"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("turnstile script"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Cloudflare Turnstile widget (explicit rendering). It adds the hidden `cf-turnstile-response`
 * field to the surrounding form; the server checks it (lib/turnstile.ts).
 */
export function Turnstile({ siteKey, resetOn }: { siteKey: string; resetOn?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadScript()
      .then(() => {
        if (alive && ref.current && window.turnstile)
          widget.current = window.turnstile.render(ref.current, { sitekey: siteKey, language: "hu" });
      })
      .catch(() => console.warn("Turnstile could not be loaded"));
    return () => {
      alive = false;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey]);
  // a token is single use: after a refused submit the widget needs a new one
  useEffect(() => {
    if (resetOn !== undefined && widget.current && window.turnstile) window.turnstile.reset(widget.current);
  }, [resetOn]);
  return <div ref={ref} className="min-h-16" />;
}
