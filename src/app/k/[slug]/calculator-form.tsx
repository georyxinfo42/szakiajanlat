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
      <section className="card mt-4 space-y-2 border-green-300 bg-green-50 text-center" role="status">
        <h1 className="text-2xl font-bold">Köszönjük, megkaptuk!</h1>
        <p className="text-lg">{state.sellerName || props.sellerName} hamarosan visszahívja.</p>
        {band && <p className="text-ink-700">A látott ársáv: {band.text}</p>}
        <p className="text-sm text-ink-500">{DISCLAIMER}</p>
      </section>
    );

  const err = !state?.ok ? state?.errors : undefined;

  return (
    <>
      <section className="mt-4 space-y-1">
        <h1 className="text-2xl font-bold">{props.heading}</h1>
        <p className="text-ink-700">Válaszoljon pár kérdésre, és azonnal látja a várható árat. {props.includes}.</p>
      </section>

      <div className="mt-4 space-y-3">
        {visible.map((q, i) => (
          <QuestionCard key={q.id} n={i + 1} q={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} />
        ))}
      </div>

      {complete && (
        <section className="card mt-4 space-y-3" aria-labelledby="contact-h">
          <h2 id="contact-h" className="text-xl font-bold">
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
              <p className="text-ink-700">Hagyja meg az elérhetőségét, és {props.sellerName} visszahívja a pontos árral.</p>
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
                <Link href="/adatkezeles" className="underline" target="_blank">
                  Adatkezelési tájékoztató
                </Link>
              </p>
              {state && !state.ok && state.message && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700">
                  {state.message}
                </p>
              )}
              {props.intake === "PREVIEW" ? (
                <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-ink-700">Előnézet: itt az ügyfél a Visszahívást kérek gombot látja.</p>
              ) : (
                <SubmitButton className="btn-primary w-full text-lg" pendingText="Küldés…">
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
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur"
        aria-live="polite"
      >
        <div className="mx-auto max-w-xl">
          {band ? (
            <p className="text-lg leading-tight font-bold text-brand-700" data-testid="band">
              {band.text}
            </p>
          ) : (
            <p className="font-semibold text-ink-700">
              Válaszoljon a kérdésekre az ársávhoz ({answeredCount}/{visible.length}).
            </p>
          )}
          <p className="text-xs text-ink-500">{band ? `Bruttó ár. ${DISCLAIMER}` : DISCLAIMER}</p>
        </div>
      </div>
    </>
  );
}

function QuestionCard({ n, q, value, onChange }: { n: number; q: Question; value?: string; onChange: (v: string) => void }) {
  const id = `q-${q.id}`;
  return (
    <fieldset className="card space-y-3">
      <legend className="float-left mb-2 w-full text-lg font-semibold">
        <span className="text-brand-700">{n}.</span> {q.label}
      </legend>
      {q.kind === "choice" ? (
        <div className="clear-both grid gap-2">
          {q.options.map(([oid, label]) => {
            const on = value === oid;
            return (
              <label
                key={oid}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 text-base ${
                  on ? "border-brand-600 bg-brand-50 font-semibold text-brand-700" : "border-slate-300 bg-white"
                }`}
              >
                <input type="radio" name={id} value={oid} checked={on} onChange={() => onChange(oid)} className="h-5 w-5 accent-brand-600" />
                {label}
              </label>
            );
          })}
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
            className={`h-10 w-full ${value === undefined ? "opacity-50" : ""} accent-brand-600`}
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
