"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { isValidPhone } from "@/lib/validation";

const schema = z
  .object({
    name: z.string().min(2, "Add meg az ügyfél nevét.").max(120),
    phone: z.string().max(30),
    email: z.union([z.literal(""), z.email("Érvénytelen e-mail cím.").max(200)]),
    address: z.string().max(200),
    notes: z.string().max(2000),
  })
  .superRefine((d, ctx) => {
    if (d.phone && !isValidPhone(d.phone))
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Érvénytelen telefonszám." });
  });

function parse(fd: FormData) {
  return schema.safeParse({
    name: str(fd, "name"),
    phone: str(fd, "phone"),
    email: str(fd, "email").toLowerCase(),
    address: str(fd, "address"),
    notes: str(fd, "notes"),
  });
}

export async function createCustomer(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parse(fd);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const c = await db.customer.create({ data: { ...parsed.data, userId: user.id } });
  revalidatePath("/app/ugyfelek");
  const back = str(fd, "back");
  // only allow internal relative redirects
  if (back.startsWith("/app/") && !back.startsWith("//")) {
    redirect(`${back}${back.includes("?") ? "&" : "?"}ugyfel=${c.id}`);
  }
  redirect(`/app/ugyfelek/${c.id}`);
}

export type QuickCustomerResult =
  | { ok: true; customer: { id: string; name: string } }
  | { ok: false; message?: string; errors?: Record<string, string> };

/** Creates a customer from inside the quote builder without leaving it (unsaved lines stay). */
export async function createCustomerQuick(input: { name: unknown; phone: unknown }): Promise<QuickCustomerResult> {
  const user = await requireUser();
  const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const parsed = schema.safeParse({ name: s(input?.name), phone: s(input?.phone), email: "", address: "", notes: "" });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const c = await db.customer.create({ data: { ...parsed.data, userId: user.id }, select: { id: true, name: true } });
  revalidatePath("/app/ugyfelek");
  return { ok: true, customer: c };
}

export async function updateCustomer(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parse(fd);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const res = await db.customer.updateMany({ where: { id: str(fd, "id"), userId: user.id }, data: parsed.data });
  if (res.count === 0) return { message: "Az ügyfél nem található." };
  revalidatePath("/app/ugyfelek");
  return { ok: true, message: "Ügyfél elmentve." };
}

export async function deleteCustomer(fd: FormData) {
  const user = await requireUser();
  await db.customer.deleteMany({ where: { id: str(fd, "id"), userId: user.id } });
  revalidatePath("/app/ugyfelek");
  redirect("/app/ugyfelek");
}
