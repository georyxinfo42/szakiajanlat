"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { fieldErrors, str } from "@/lib/form";
import { clientIp } from "@/lib/request-info";
import { ipHash } from "@/lib/ip-hash";
import { hitDbLimit } from "@/lib/db-rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { isValidPhone } from "@/lib/validation";
import { getBaseUrl } from "@/lib/url";
import { announceLead } from "@/lib/leads";
import { cleanAnswers, TEMPLATES } from "@/lib/calculator/templates";
import { answerLabels, leadIntake, loadPublicCalculator, serverEstimate } from "@/lib/calculator/public";

export type LeadFormState =
  | { ok: true; sellerName: string }
  | { ok?: false; message?: string; errors?: Record<string, string> }
  | undefined;

const contactSchema = z.object({
  name: z.string().trim().min(2, "Kérjük, adja meg a nevét.").max(100, "Legfeljebb 100 karakter."),
  phone: z
    .string()
    .trim()
    .max(30, "Túl hosszú telefonszám.")
    .refine(isValidPhone, "Kérjük, adjon meg egy érvényes telefonszámot."),
  city: z.string().trim().min(2, "Kérjük, adja meg a települést.").max(80, "Legfeljebb 80 karakter."),
  email: z.union([z.literal(""), z.email("Érvénytelen e-mail cím.").max(200)]),
  message: z.string().trim().max(1000, "Legfeljebb 1000 karakter."),
});

/** Limits: per visitor (IP hash) 5 requests an hour, per calculator 30 a day. */
const LEAD_LIMITS = { perIpHour: 5, perCalculatorDay: 30 };

export async function submitLead(_prev: LeadFormState, fd: FormData): Promise<LeadFormState> {
  // honeypot: a field people never see; bots fill everything. Pretend success, save nothing.
  if (str(fd, "website")) return { ok: true, sellerName: "" };

  const pc = await loadPublicCalculator(str(fd, "slug"));
  if (!pc || pc.status !== "OK") return { message: "Ez a kalkulátor most szünetel. Kérjük, hívja a szakembert telefonon." };
  const intake = leadIntake(pc.owner.email);
  if (intake === "DEMO") return { message: "Ez egy bemutató kalkulátor, itt nem lehet valódi visszahívást kérni." };
  if (intake !== "OPEN") return { message: "Itt most nem lehet visszahívást kérni. Kérjük, hívja a szakembert telefonon." };

  const t = TEMPLATES[pc.trade];
  let raw: Record<string, unknown> = {};
  try {
    const v = JSON.parse(str(fd, "answers") || "{}") as unknown;
    if (v && typeof v === "object" && !Array.isArray(v)) raw = v as Record<string, unknown>;
  } catch {
    /* invalid JSON = unanswered */
  }
  const answers = cleanAnswers(t, raw);
  if (!answers) return { message: "Kérjük, válaszoljon minden kérdésre." };

  const parsed = contactSchema.safeParse({
    name: str(fd, "name"),
    phone: str(fd, "phone"),
    city: str(fd, "city"),
    email: str(fd, "email").toLowerCase(),
    message: str(fd, "message"),
  });
  const errors: Record<string, string> = parsed.success ? {} : fieldErrors(parsed.error);
  const extra: Record<string, string> = {};
  for (const f of t.extraFields ?? []) {
    const v = str(fd, `extra_${f.id}`).slice(0, 100);
    if (f.required && v.length < 2) errors[`extra_${f.id}`] = `Kérjük, adja meg: ${f.label.toLowerCase()}.`;
    extra[f.id] = v;
  }
  if (!parsed.success || Object.keys(errors).length) return { message: "Kérjük, javítsa a jelölt mezőket.", errors };

  const ip = await clientIp();
  if (!(await verifyTurnstile(str(fd, "cf-turnstile-response"), ip)))
    return { message: "A robotellenőrzés nem sikerült. Kérjük, próbálja újra." };
  const hash = ipHash(ip);
  if (!(await hitDbLimit(`lead:ip:${hash}`, LEAD_LIMITS.perIpHour, 3600_000)).ok)
    return { message: "Túl sok kérés érkezett innen. Kérjük, próbálja újra egy óra múlva, vagy hívja a szakembert." };
  if (!(await hitDbLimit(`lead:calc:${pc.calc.id}`, LEAD_LIMITS.perCalculatorDay, 24 * 3600_000)).ok)
    return { message: "Ma már nagyon sok kérés érkezett. Kérjük, hívja a szakembert telefonon." };

  // the band is recomputed here from the current prices; nothing price-like comes from the browser
  const e = serverEstimate(pc, answers);
  const c = parsed.data;
  const lead = await db.lead.create({
    data: {
      userId: pc.owner.id,
      calculatorId: pc.calc.id,
      trade: pc.trade,
      answers: JSON.stringify({ values: answers, labels: answerLabels(pc.trade, answers) }),
      bandMin: e.min,
      bandMax: e.max,
      draftItems: JSON.stringify(e.draft),
      name: c.name,
      phone: c.phone,
      email: c.email,
      city: c.city,
      message: c.message,
      extra: JSON.stringify(extra),
      ipHash: hash,
    },
  });
  await announceLead(lead, pc.owner, await getBaseUrl());
  return { ok: true, sellerName: pc.owner.companyName || pc.owner.name };
}
