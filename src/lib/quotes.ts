import "server-only";
import { db } from "./db";
import { randomToken } from "./tokens";
import { formatQuoteNumber } from "./quote-number";
import { quoteTotals } from "./calc";
import type { PdfQuote } from "./pdf/quote-pdf";
import { shownLogoUrl } from "./logo-runtime";

/** Next sequence number for the user's quotes in the given year. */
async function nextSeq(userId: string, year: number): Promise<number> {
  const last = await db.quote.findFirst({
    where: { userId, year },
    orderBy: { seq: "desc" },
    select: { seq: true },
  });
  return (last?.seq ?? 0) + 1;
}

export type QuoteItemData = {
  name: string;
  unit: string;
  quantity: number;
  materialUnitPrice: number;
  laborUnitPrice: number;
  catalogItemId: string | null;
};

export type QuoteData = {
  title: string;
  customerId: string | null;
  vehicleId: string | null;
  odometerKm: number | null;
  discountPercent: number;
  validUntil: Date | null;
  notes: string;
  vatMode: string;
  vatRate: number;
  items: QuoteItemData[];
};

/**
 * Creates a quote with the next number (2026/0001 …) and a fresh public token.
 *
 * No transaction: Cloudflare D1 does not support them (Prisma runs the statements one by one).
 * The unique (userId, year, seq) index is what keeps numbers unique: when a concurrent create
 * took the same number, the insert fails and we retry with the next one. The quote and its
 * items are written by a single nested create.
 */
export async function createQuote(
  userId: string,
  data: QuoteData,
  now = new Date(),
) {
  const year = now.getFullYear();
  for (let attempt = 0; ; attempt++) {
    const seq = await nextSeq(userId, year);
    try {
      return await db.quote.create({
        data: {
          userId,
          year,
          seq,
          number: formatQuoteNumber(year, seq),
          publicToken: randomToken(24),
          title: data.title,
          customerId: data.customerId,
          vehicleId: data.vehicleId,
          odometerKm: data.odometerKm,
          discountPercent: data.discountPercent,
          validUntil: data.validUntil,
          notes: data.notes,
          vatMode: data.vatMode,
          vatRate: data.vatRate,
          items: {
            create: data.items.map((it, i) => ({ ...it, sortOrder: i })),
          },
        },
      });
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
}

/**
 * Replaces the quote's fields and items. Returns null when the quote is not the user's.
 * The update itself also filters on userId, so it can never touch another user's quote; the old
 * items are replaced in the same nested update. (No transaction: D1 does not support them.)
 */
export async function updateQuote(
  userId: string,
  quoteId: string,
  data: QuoteData,
) {
  const own = await db.quote.findFirst({
    where: { id: quoteId, userId },
    select: { id: true },
  });
  if (!own) return null;
  return db.quote.update({
    where: { id: quoteId, userId },
    data: {
      title: data.title,
      customerId: data.customerId,
      vehicleId: data.vehicleId,
      odometerKm: data.odometerKm,
      discountPercent: data.discountPercent,
      validUntil: data.validUntil,
      notes: data.notes,
      vatMode: data.vatMode,
      vatRate: data.vatRate,
      items: {
        deleteMany: {},
        create: data.items.map((it, i) => ({ ...it, sortOrder: i })),
      },
    },
  });
}

/** Loads a quote only if it belongs to the user. */
export async function getOwnQuote(userId: string, id: string) {
  return db.quote.findFirst({
    where: { id, userId },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
      customer: true,
      vehicle: true,
    },
  });
}

export function totalsOf(q: {
  items: {
    quantity: number;
    materialUnitPrice: number;
    laborUnitPrice: number;
  }[];
  discountPercent: number;
  vatRate: number;
  vatMode: string;
}) {
  return quoteTotals(
    q.items,
    q.discountPercent,
    q.vatMode === "AAM" ? 0 : q.vatRate,
  );
}

type FullQuote = NonNullable<Awaited<ReturnType<typeof getOwnQuote>>>;
type Seller = {
  name: string;
  companyName: string;
  taxNumber: string;
  address: string;
  phone: string;
  email: string;
  logoKey: string | null;
};

/** Maps a DB quote + its owner to the PDF view model (rendered in the browser). */
export function toPdfQuote(q: FullQuote, seller: Seller): PdfQuote {
  return {
    number: q.number,
    title: q.title,
    createdAt: q.createdAt,
    validUntil: q.validUntil,
    notes: q.notes,
    discountPercent: q.discountPercent,
    vatMode: q.vatMode,
    vatRate: q.vatRate,
    odometerKm: q.odometerKm,
    items: q.items.map((i) => ({
      name: i.name,
      unit: i.unit,
      quantity: i.quantity,
      materialUnitPrice: i.materialUnitPrice,
      laborUnitPrice: i.laborUnitPrice,
    })),
    customer: q.customer
      ? {
          name: q.customer.name,
          phone: q.customer.phone,
          email: q.customer.email,
          address: q.customer.address,
        }
      : null,
    vehicle: q.vehicle
      ? {
          plate: q.vehicle.plate,
          make: q.vehicle.make,
          model: q.vehicle.model,
          year: q.vehicle.year,
          inspectionExpiry: q.vehicle.inspectionExpiry,
        }
      : null,
    seller: {
      name: seller.name,
      companyName: seller.companyName,
      taxNumber: seller.taxNumber,
      address: seller.address,
      phone: seller.phone,
      email: seller.email,
      logoUrl: shownLogoUrl(seller.logoKey),
    },
  };
}

/** Copies an own quote into a new DRAFT (new number, new token, validity +30 days). */
export async function duplicateQuote(
  userId: string,
  quoteId: string,
  now = new Date(),
) {
  const q = await getOwnQuote(userId, quoteId);
  if (!q) return null;
  const validUntil = new Date(now);
  validUntil.setDate(validUntil.getDate() + 30);
  return createQuote(
    userId,
    {
      title: q.title ? `${q.title} (másolat)` : "Másolat",
      customerId: q.customerId,
      vehicleId: q.vehicleId,
      odometerKm: q.odometerKm,
      discountPercent: q.discountPercent,
      validUntil,
      notes: q.notes,
      vatMode: q.vatMode,
      vatRate: q.vatRate,
      items: q.items.map((i) => ({
        name: i.name,
        unit: i.unit,
        quantity: i.quantity,
        materialUnitPrice: i.materialUnitPrice,
        laborUnitPrice: i.laborUnitPrice,
        catalogItemId: i.catalogItemId,
      })),
    },
    now,
  );
}
