"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { isValidPhone, normalizeTaxNumber, vatRateFor } from "@/lib/validation";
import { TRADE_IDS } from "@/lib/trades";
import { seedCatalogForUser } from "@/lib/catalog";
import { checkLogoUpload, removeLogo, storeLogo } from "@/lib/logo";
import { LOGO_UPLOAD_SOON } from "@/lib/logo-text";
import { getStorage } from "@/lib/storage-runtime";

const schema = z
  .object({
    name: z.string().min(2, "Add meg a neved.").max(100),
    companyName: z.string().max(120),
    taxNumber: z.string().max(20),
    address: z.string().max(200),
    phone: z.string().max(30),
    vatMode: z.enum(["AFA27", "AAM", "OTHER"], "Válassz ÁFA módot."),
    vatRate: z
      .number()
      .min(0, "0 és 100 közötti szám.")
      .max(100, "0 és 100 közötti szám."),
    trade: z.enum(TRADE_IDS),
  })
  .superRefine((d, ctx) => {
    if (d.taxNumber && !normalizeTaxNumber(d.taxNumber))
      ctx.addIssue({
        code: "custom",
        path: ["taxNumber"],
        message: "Formátum: 12345678-1-12",
      });
    if (d.phone && !isValidPhone(d.phone))
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Érvénytelen telefonszám.",
      });
  });

export async function saveProfile(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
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
  if (!parsed.success)
    return {
      errors: fieldErrors(parsed.error),
      message: "Kérjük, javítsd a hibás mezőket.",
    };
  const d = parsed.data;

  // logo: undefined = unchanged, null = removed, string = new storage key
  let logoKey: string | null | undefined = undefined;
  const storage = getStorage();
  const upload = fd.get("logo");
  if (upload instanceof File && upload.size > 0) {
    if (!storage) return { errors: { logo: LOGO_UPLOAD_SOON } };
    const checked = await checkLogoUpload(upload);
    if ("error" in checked) return { errors: { logo: checked.error } };
    logoKey = await storeLogo(storage, user.id, checked.logo);
  } else if (fd.get("removeLogo") === "1") {
    logoKey = null;
  }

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
      ...(logoKey !== undefined ? { logoKey } : {}),
    },
  });
  if (logoKey !== undefined && storage) await removeLogo(storage, user.logoKey);
  if (d.trade !== user.trade) await seedCatalogForUser(user.id, d.trade);
  revalidatePath("/app", "layout");
  return { ok: true, message: "Profil elmentve." };
}
