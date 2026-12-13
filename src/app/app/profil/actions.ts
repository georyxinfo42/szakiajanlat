"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { isValidPhone, normalizeTaxNumber, vatRateFor } from "@/lib/validation";
import { TRADE_IDS } from "@/lib/trades";
import { seedCatalogForUser } from "@/lib/catalog";

const MAX_LOGO_BYTES = 500 * 1024;
const LOGO_TYPES = ["image/png", "image/jpeg"]; // react-pdf cannot embed WEBP

const schema = z
  .object({
    name: z.string().min(2, "Add meg a neved.").max(100),
    companyName: z.string().max(120),
    taxNumber: z.string().max(20),
    address: z.string().max(200),
    phone: z.string().max(30),
    vatMode: z.enum(["AFA27", "AAM", "OTHER"], "Válassz ÁFA módot."),
    vatRate: z.number().min(0, "0 és 100 közötti szám.").max(100, "0 és 100 közötti szám."),
    trade: z.enum(TRADE_IDS),
  })
  .superRefine((d, ctx) => {
    if (d.taxNumber && !normalizeTaxNumber(d.taxNumber))
      ctx.addIssue({ code: "custom", path: ["taxNumber"], message: "Formátum: 12345678-1-12" });
    if (d.phone && !isValidPhone(d.phone))
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Érvénytelen telefonszám." });
  });

export async function saveProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    name: str(fd, "name"),
    companyName: str(fd, "companyName"),
    taxNumber: str(fd, "taxNumber"),
    address: str(fd, "address"),
    phone: str(fd, "phone"),
    vatMode: str(fd, "vatMode"),
    vatRate: Number(str(fd, "vatRate").replace(",", ".") || "0"),
    trade: str(fd, "trade"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Kérjük, javítsd a hibás mezőket." };
  const d = parsed.data;

  let logoDataUrl: string | null | undefined = undefined;
  const logo = fd.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (!LOGO_TYPES.includes(logo.type))
      return { errors: { logo: "Csak PNG vagy JPG kép tölthető fel." } };
    if (logo.size > MAX_LOGO_BYTES) return { errors: { logo: "A logó legfeljebb 500 KB lehet." } };
    const buf = Buffer.from(await logo.arrayBuffer());
    const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (!(logo.type === "image/png" ? isPng : isJpeg))
      return { errors: { logo: "A fájl nem érvényes PNG vagy JPG kép." } };
    logoDataUrl = `data:${logo.type};base64,${buf.toString("base64")}`;
  }
  if (fd.get("removeLogo") === "1") logoDataUrl = null;

  await db.user.update({
    where: { id: user.id },
    data: {
      name: d.name,
      companyName: d.companyName,
      taxNumber: d.taxNumber ? normalizeTaxNumber(d.taxNumber)! : "",
      address: d.address,
      phone: d.phone,
      vatMode: d.vatMode,
      vatRate: vatRateFor(d.vatMode, d.vatRate),
      trade: d.trade,
      ...(logoDataUrl !== undefined ? { logoDataUrl } : {}),
    },
  });
  if (d.trade !== user.trade) await seedCatalogForUser(user.id, d.trade);
  revalidatePath("/app", "layout");
  return { ok: true, message: "Profil elmentve." };
}
