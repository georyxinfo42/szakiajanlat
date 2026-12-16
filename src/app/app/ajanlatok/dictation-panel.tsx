"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { parseDictation } from "./actions";
import { formatHuf, parseHuNumber } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { CheckIcon, MicIcon } from "@/components/icons";

export type SuggestedItem = {
  name: string;
  unit: string;
  quantity: number;
  materialUnitPrice: number;
  laborUnitPrice: number;
  catalogItemId: string | null;
};

// Minimal Web Speech API typings (not in every TS DOM lib version)
type SpeechRecognitionResultLike = { isFinal: boolean; 0: { transcript: string } };
type SpeechRecognitionEventLike = { resultIndex: number; results: ArrayLike<SpeechRecognitionResultLike> };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noopSubscribe = () => () => {};

type Suggestion = SuggestedItem & { key: string; selected: boolean; qtyText: string; sourceText: string };

const ERRORS: Record<string, string> = {
  "not-allowed": "A mikrofon használata nincs engedélyezve. Engedélyezd a böngészőben, vagy írd be a szöveget.",
  "no-speech": "Nem hallottunk semmit. Próbáld újra, vagy írd be a szöveget.",
  network: "A beszédfelismeréshez internet kell. Írd be a szöveget kézzel.",
};

export function DictationPanel({ onAccept, autoStart = false }: { onAccept: (items: SuggestedItem[]) => void; autoStart?: boolean }) {
  const speechSupported = useSyncExternalStore(noopSubscribe, () => getRecognitionCtor() !== null, () => false);
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [unmatched, setUnmatched] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  // closed: one "Bemondom a munkát" button; opens on a tap or with autoStart
  const [open, setOpen] = useState(autoStart);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => () => recRef.current?.stop(), []);
  const micRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  // "Bemondom" on the home page: start listening at once (or the text box, where speech is missing)
  useEffect(() => {
    if (!autoStart) return;
    const t = setTimeout(() => {
      if (micRef.current) micRef.current.click();
      else textRef.current?.focus();
    }, 0);
    return () => clearTimeout(t);
  }, [autoStart]);

  const startListening = () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    setError(null);
    const rec = new Ctor();
    rec.lang = "hu-HU";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interimText += r[0].transcript;
      }
      if (finalText) setText((t) => (t ? `${t.trimEnd()} ${finalText.trim()}` : finalText.trim()));
      setInterim(interimText);
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted") setError(ERRORS[e.error] ?? "A beszédfelismerés nem sikerült. Írd be a szöveget.");
    };
    rec.onend = () => {
      setListening(false);
      setInterim("");
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("A beszédfelismerés nem indítható. Írd be a szöveget.");
    }
  };

  const stopListening = () => recRef.current?.stop();

  const recognize = () => {
    stopListening();
    setError(null);
    startTransition(async () => {
      try {
        const res = await parseDictation(text);
        if (!res.ok) {
          setError(res.message);
          return;
        }
        setSuggestions(
          res.items.map((it, i) => ({
            ...it,
            key: `s${i}${Date.now()}`,
            selected: true,
            qtyText: String(it.quantity).replace(".", ","),
          })),
        );
        setUnmatched(res.unmatched);
        if (res.items.length === 0) setError("Nem találtunk tételt a szövegben. Fogalmazd meg pl.: „20 négyzetméter csempézés”.");
      } catch {
        setError("Nem sikerült feldolgozni. Ellenőrizd az internetkapcsolatot.");
      }
    });
  };

  const accept = (onlySelected: boolean) => {
    if (!suggestions) return;
    const chosen = suggestions
      .filter((s) => !onlySelected || s.selected)
      .map((s) => {
        const q = parseHuNumber(s.qtyText);
        return {
          name: s.name,
          unit: s.unit,
          quantity: Number.isFinite(q) && q > 0 ? q : s.quantity,
          materialUnitPrice: s.materialUnitPrice,
          laborUnitPrice: s.laborUnitPrice,
          catalogItemId: s.catalogItemId,
        };
      });
    onAccept(chosen);
    setSuggestions(null);
    setUnmatched([]);
    setText("");
  };

  const selectedCount = suggestions?.filter((s) => s.selected).length ?? 0;

  if (!open)
    return (
      <button
        type="button"
        className="b p f mt-3"
        onClick={() => {
          setOpen(true);
          if (speechSupported) startListening();
          else setTimeout(() => textRef.current?.focus(), 0);
        }}
      >
        <MicIcon className="h-6 w-6" />
        Bemondom a munkát
      </button>
    );

  return (
    <section className="mt-3 space-y-3 rounded-[20px] bg-white p-4 shadow-[0_1px_3px_rgb(10_40_25/0.08)]" aria-labelledby="dict-h">
      <h2 id="dict-h" className="text-[17px] font-bold">
        Mondd el, mi a munka
      </h2>

      {speechSupported && (
        <button
          ref={micRef}
          type="button"
          onClick={listening ? stopListening : startListening}
          className={`b f text-white ${listening ? "animate-pulse bg-bad" : "p"}`}
          aria-pressed={listening}
        >
          <MicIcon className="h-6 w-6" />
          {listening ? "Figyelek… (koppints a leállításhoz)" : "Bemondom"}
        </button>
      )}

      <div>
        <label htmlFor="dictation" className="label">
          {speechSupported ? "…vagy írd be" : "Írd le a munkát"}
        </label>
        <textarea
          ref={textRef}
          id="dictation"
          rows={3}
          className="fi"
          placeholder="pl. 12 négyzetméter padlóburkolás, 25 négyzetméter csempézés és 8 méter lábazat"
          value={listening && interim ? `${text} ${interim}`.trim() : text}
          onChange={(e) => setText(e.target.value)}
          readOnly={listening}
        />
      </div>

      {error && (
        <p role="alert" className="status-bad">
          {error}
        </p>
      )}

      <button type="button" className="b t f !bg-white" onClick={recognize} disabled={pending || text.trim().length < 2}>
        {pending ? (
          <>
            <Spinner /> Feldolgozás…
          </>
        ) : (
          "Tételek felismerése"
        )}
      </button>

      {suggestions && suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-base font-semibold">Ezt értettem:</p>
          <ul className="rows">
            {suggestions.map((s) => (
              <li
                key={s.key}
                className={`py-3 ${s.selected ? "" : "opacity-60"}`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={s.selected}
                    aria-label={`${s.name} kiválasztása`}
                    onClick={() =>
                      setSuggestions((all) => all!.map((x) => (x.key === s.key ? { ...x, selected: !x.selected } : x)))
                    }
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 ${
                      s.selected ? "border-[#0b6b4b] bg-[#0b6b4b] text-white" : "border-line-strong"
                    }`}
                  >
                    {s.selected && <CheckIcon className="h-5 w-5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold">{s.name}</p>
                    {!s.catalogItemId && <p className="status-late text-sm">Nincs az árlistádban, add meg az árat.</p>}
                    <p className="truncate text-sm text-ink-500">„{s.sourceText}”</p>
                    <div className="mt-2 flex items-center gap-2">
                      <label className="sr-only" htmlFor={`${s.key}-q`}>
                        Mennyiség
                      </label>
                      <input
                        id={`${s.key}-q`}
                        className="fi !min-h-10 w-24 py-1"
                        inputMode="decimal"
                        value={s.qtyText}
                        onChange={(e) =>
                          setSuggestions((all) => all!.map((x) => (x.key === s.key ? { ...x, qtyText: e.target.value } : x)))
                        }
                      />
                      <span className="text-base">{s.unit}</span>
                      <span className="ml-auto text-sm text-ink-700">
                        {formatHuf(s.materialUnitPrice + s.laborUnitPrice)}/{s.unit}
                      </span>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {unmatched.length > 0 && (
            <p className="text-sm text-ink-500">Nem értelmezett rész: „{unmatched.join("”, „")}”</p>
          )}
          <button type="button" className="b p f" onClick={() => accept(true)} disabled={selectedCount === 0}>
            {selectedCount} tétel hozzáadása
          </button>
          <button type="button" className="btn-ghost w-full" onClick={() => setSuggestions(null)}>
            Elvetés
          </button>
        </div>
      )}
    </section>
  );
}
