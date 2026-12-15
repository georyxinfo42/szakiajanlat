"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Field, SubmitButton } from "@/components/ui";
import { Turnstile } from "@/components/turnstile";
import { useKeepFormValues } from "@/components/use-keep-form-values";
import { TEMPLATES, cleanAnswers, estimate, type Question } from "@/lib/calculator/templates";
import { bandDisplay } from "@/lib/calculator/band";
import type { TradeId } from "@/lib/trades";
import { submitLead, type LeadFormState } from "../actions";

export const DISCLAIMER = "Tájékoztató ársáv, nem ajánlat. A pontos árat a felmérés után kapja meg.";

type Intake = "OPEN" | "DEMO" | "NO_OPERATOR" | "PREVIEW";

export function CalculatorForm(props: {
  slug: string;
  trade: TradeId;
  /** net unit price per template item key (the band is shown here; the server recomputes it) */
  prices: Record<string, number>;
  vatRate: number;
  sellerName: string;
  sellerPhone: string;
  heading: string;
  includes: string;
  intake: Intake;
  turnstileSiteKey: string | null;
}) {
  const t = TEMPLATES[props.trade];
  // nothing is preselected: the customer answers every visible question
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [state, action] = useActionState<LeadFormState, FormData>(submitLead, undefined);
  const keepValues = useKeepFormValues(state?.ok ? { ok: true } : state);

  const visible = t.questions.filter((q) => !q.show || q.show(answers));
  const complete = visible.every((q) => answers[q.id] !== undefined);
  const clean = complete ? cleanAnswers(t, answers) : null;
  const est = clean ? estimate(t, clean, (k) => props.prices[k] ?? 0, props.vatRate) : null;
  const band = est ? bandDisplay(est.min, est.max) : null;
  const answeredCount = visible.filter((q) => answers[q.id] !== undefined).length;

  const set = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));

  if (state?.ok)
    return (
      <section className="panel panel-pad mt-6 space-y-3" role="status">
        <h1 className="page-title text-ok">Köszönjük, megkaptuk.</h1>
        <p className="text-lg">{state.sellerName || props.sellerName} hamarosan visszahívja.</p>
        {band && <p className="text-ink-700">A látott ársáv: {band.text}</p>}
        <p className="text-sm text-ink-500">{DISCLAIMER}</p>
      </section>
    );

  const err = !state?.ok ? state?.errors : undefined;

  return (
    <>
      <section className="mt-5">
        <h1 className="page-title">{props.heading}</h1>
      </section>

      <div className="mt-6 space-y-6">
        {visible.map((q) => (
          <QuestionCard key={q.id} q={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} />
        ))}
      </div>

      {complete && (
        <section className="panel panel-pad mt-10 space-y-4" aria-labelledby="contact-h">
          <h2 id="contact-h" className="section-title">
            Kér visszahívást?
          </h2>
          {props.intake === "OPEN" || props.intake === "PREVIEW" ? (
            <form action={action} onSubmit={keepValues} className="space-y-3" noValidate>
              <input type="hidden" name="slug" value={props.slug} />
              <input type="hidden" name="answers" value={JSON.stringify(answers)} />
              {/* honeypot: hidden from people, bots fill it in */}
              <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label>
                  Weboldal
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <p className="text-ink-500">{props.sellerName} visszahívja a pontos árral.</p>
              <Field label="Név" name="name" error={err?.name}>
                <input id="name" name="name" className="input" autoComplete="name" required maxLength={100} />
              </Field>
              <Field label="Telefonszám" name="phone" error={err?.phone}>
                <input id="phone" name="phone" type="tel" className="input" autoComplete="tel" required maxLength={30} />
              </Field>
              <Field label="Település" name="city" error={err?.city}>
                <input id="city" name="city" className="input" autoComplete="address-level2" required maxLength={80} />
              </Field>
              {(t.extraFields ?? []).map((f) => (
                <Field key={f.id} label={f.required ? f.label : `${f.label} (nem kötelező)`} name={`extra_${f.id}`} error={err?.[`extra_${f.id}`]}>
                  <input id={`extra_${f.id}`} name={`extra_${f.id}`} className="input" required={f.required} maxLength={100} />
                </Field>
              ))}
              <Field label="E-mail cím (nem kötelező)" name="email" error={err?.email}>
                <input id="email" name="email" type="email" className="input" autoComplete="email" maxLength={200} />
              </Field>
              <Field label="Megjegyzés (nem kötelező)" name="message" error={err?.message}>
                <textarea id="message" name="message" className="input min-h-24 py-3" maxLength={1000} />
              </Field>
              {props.turnstileSiteKey && props.intake === "OPEN" && <Turnstile siteKey={props.turnstileSiteKey} resetOn={state} />}
              <p className="text-sm text-ink-500">
                Az adatait csak a visszahíváshoz használjuk, 12 hónap után töröljük.{" "}
                <Link href="/adatkezeles" className="underline underline-offset-4" target="_blank">
                  Adatkezelési tájékoztató
                </Link>
              </p>
              {state && !state.ok && state.message && (
                <p role="alert" className="status-bad">
                  {state.message}
                </p>
              )}
              {props.intake === "PREVIEW" ? (
                <p className="notice text-sm">Előnézet: itt az ügyfél a Visszahívást kérek gombot látja.</p>
              ) : (
                <SubmitButton className="btn-primary w-full" pendingText="Küldés…">
                  Visszahívást kérek
                </SubmitButton>
              )}
            </form>
          ) : (
            <div className="space-y-3">
              <p className="text-ink-700">
                {props.intake === "DEMO"
                  ? "Ez egy bemutató kalkulátor, itt nem lehet valódi visszahívást kérni."
                  : `A pontos árért hívja ${props.sellerName} számát.`}
              </p>
              {props.sellerPhone && (
                <a href={`tel:${props.sellerPhone.replace(/[^\d+]/g, "")}`} className="btn-primary w-full">
                  Hívás: {props.sellerPhone}
                </a>
              )}
            </div>
          )}
        </section>
      )}

      <div
        className="fixed inset-x-0 bottom-0 z-20 rounded-t-[24px] bg-ink-900 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] text-white"
        aria-live="polite"
      >
        <div className="mx-auto max-w-xl px-4">
          <p className="text-sm text-white/70">{props.includes}, bruttó</p>
          {band ? (
            <p className="text-2xl leading-tight font-[750] tracking-tight tabular-nums md:text-[28px]" data-testid="band">
              {band.text}
            </p>
          ) : (
            <p className="text-lg font-semibold text-white/80">
              Válaszoljon a kérdésekre ({answeredCount}/{visible.length}).
            </p>
          )}
          <p className="mt-0.5 text-[13px] text-white/70">{DISCLAIMER}</p>
        </div>
      </div>
    </>
  );
}

/** Short option lists sit side by side in one bar; long ones are stacked. */
const fitsInBar = (options: readonly (readonly [string, string])[]) => options.length <= 3 && options.every(([, l]) => l.length <= 14);

function QuestionCard({ q, value, onChange }: { q: Question; value?: string; onChange: (v: string) => void }) {
  const id = `q-${q.id}`;
  return (
    <fieldset className="space-y-2">
      <legend className="float-left mb-2 w-full font-semibold">{q.label}</legend>
      {q.kind === "choice" ? (
        <div className={`clear-both ${fitsInBar(q.options) ? "seg" : "seg-col"}`}>
          {q.options.map(([oid, label]) => (
            <label key={oid}>
              <input type="radio" name={id} value={oid} checked={value === oid} onChange={() => onChange(oid)} />
              {label}
            </label>
          ))}
        </div>
      ) : (
        <div className="clear-both space-y-2">
          <p className="text-2xl font-bold tabular-nums" aria-hidden>
            {value === undefined ? <span className="text-base font-normal text-ink-500">Húzza a csúszkát</span> : `${value} ${q.unit}`}
          </p>
          <input
            type="range"
            aria-label={q.label}
            aria-valuetext={value === undefined ? "nincs megadva" : `${value} ${q.unit}`}
            min={q.min}
            max={q.max}
            step={q.step}
            value={value ?? String(q.min + Math.round((q.max - q.min) / q.step / 4) * q.step)}
            onChange={(e) => onChange(e.target.value)}
            onClick={(e) => onChange((e.target as HTMLInputElement).value)}
            className={`h-10 w-full ${value === undefined ? "opacity-50" : ""} accent-ink-900`}
          />
          <div className="flex justify-between text-sm text-ink-500">
            <span>
              {q.min} {q.unit}
            </span>
            <span>
              {q.max} {q.unit}
            </span>
          </div>
        </div>
      )}
    </fieldset>
  );
}
