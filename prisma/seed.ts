/**
 * Demo data: two fictional tradespeople with customers, vehicles and quotes in every status.
 * Idempotent: the demo accounts are deleted (cascade) and recreated on every run.
 * Run: npm run db:seed
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { hashPassword } from "../src/lib/password";
import { randomToken } from "../src/lib/tokens";
import { formatQuoteNumber } from "../src/lib/quote-number";
import { DEFAULT_CATALOG } from "../src/lib/catalog-defaults";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../src/lib/demo";

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }) });

const DAY = 864e5;
const now = Date.now();
const ago = (days: number) => new Date(now - days * DAY);
const inDays = (days: number) => new Date(now + days * DAY);

type Line = { name: string; qty: number; material?: number; labor?: number; unit?: string };
type QuoteSpec = {
  title: string;
  customer: string;
  vehiclePlate?: string;
  odometerKm?: number;
  status: "DRAFT" | "SENT" | "OPENED" | "ACCEPTED" | "REJECTED";
  createdDaysAgo: number;
  sentDaysAgo?: number;
  openedDaysAgo?: number;
  decidedDaysAgo?: number;
  comment?: string;
  discount?: number;
  notes?: string;
  lines: Line[];
};

async function createDemoUser(opts: {
  email: string;
  name: string;
  companyName: string;
  trade: "burkolo" | "autoszerelo";
  taxNumber: string;
  address: string;
  phone: string;
  vatMode: string;
  vatRate: number;
  customers: { name: string; phone: string; email: string; address: string }[];
  vehicles?: { plate: string; make: string; model: string; year: number; odometerKm: number; inspectionInDays: number; customer: string }[];
  quotes: QuoteSpec[];
}) {
  await db.user.deleteMany({ where: { email: opts.email } });
  const user = await db.user.create({
    data: {
      email: opts.email,
      passwordHash: await hashPassword(DEMO_PASSWORD),
      name: opts.name,
      companyName: opts.companyName,
      trade: opts.trade,
      taxNumber: opts.taxNumber,
      address: opts.address,
      phone: opts.phone,
      vatMode: opts.vatMode,
      vatRate: opts.vatRate,
      subscriptionStatus: "ACTIVE",
      trialEndsAt: ago(30),
      subscriptionEndsAt: inDays(365),
      createdAt: ago(45),
    },
  });

  const defaults = DEFAULT_CATALOG[opts.trade] ?? [];
  await db.catalogItem.createMany({
    data: defaults.map((d) => ({
      userId: user.id,
      trade: opts.trade,
      name: d.name,
      unit: d.unit,
      materialPrice: d.material,
      laborPrice: d.labor,
      keywords: d.keywords.join(","),
      category: d.category,
    })),
  });
  const catalog = await db.catalogItem.findMany({ where: { userId: user.id } });

  const customers = new Map<string, string>();
  for (const c of opts.customers) {
    const row = await db.customer.create({ data: { userId: user.id, ...c } });
    customers.set(c.name, row.id);
  }
  const vehicles = new Map<string, string>();
  for (const v of opts.vehicles ?? []) {
    const row = await db.vehicle.create({
      data: {
        userId: user.id,
        customerId: customers.get(v.customer) ?? null,
        plate: v.plate,
        make: v.make,
        model: v.model,
        year: v.year,
        odometerKm: v.odometerKm,
        inspectionExpiry: inDays(v.inspectionInDays),
      },
    });
    vehicles.set(v.plate, row.id);
  }

  const year = new Date().getFullYear();
  let seq = 0;
  for (const q of [...opts.quotes].sort((a, b) => b.createdDaysAgo - a.createdDaysAgo)) {
    seq++;
    await db.quote.create({
      data: {
        userId: user.id,
        customerId: customers.get(q.customer) ?? null,
        vehicleId: q.vehiclePlate ? (vehicles.get(q.vehiclePlate) ?? null) : null,
        odometerKm: q.odometerKm ?? null,
        year,
        seq,
        number: formatQuoteNumber(year, seq),
        title: q.title,
        status: q.status,
        discountPercent: q.discount ?? 0,
        vatMode: opts.vatMode,
        vatRate: opts.vatRate,
        validUntil: inDays(30 - q.createdDaysAgo),
        notes: q.notes ?? "",
        publicToken: randomToken(),
        createdAt: ago(q.createdDaysAgo),
        sentAt: q.sentDaysAgo != null ? ago(q.sentDaysAgo) : null,
        openedAt: q.openedDaysAgo != null ? ago(q.openedDaysAgo) : null,
        decidedAt: q.decidedDaysAgo != null ? ago(q.decidedDaysAgo) : null,
        customerComment: q.comment ?? "",
        items: {
          create: q.lines.map((l, i) => {
            const c = catalog.find((x) => x.name === l.name);
            return {
              sortOrder: i,
              catalogItemId: c?.id ?? null,
              name: l.name,
              unit: l.unit ?? c?.unit ?? "db",
              quantity: l.qty,
              materialUnitPrice: l.material ?? c?.materialPrice ?? 0,
              laborUnitPrice: l.labor ?? c?.laborPrice ?? 0,
            };
          }),
        },
      },
    });
  }

  // a few notifications so the bell and dashboard aren't empty
  const quotes = await db.quote.findMany({ where: { userId: user.id }, include: { customer: true } });
  for (const q of quotes) {
    const who = q.customer?.name ?? "Az ügyfél";
    if (q.status === "ACCEPTED" || q.status === "REJECTED") {
      await db.notification.create({
        data: {
          userId: user.id,
          type: q.status === "ACCEPTED" ? "QUOTE_ACCEPTED" : "QUOTE_REJECTED",
          message: `${who} ${q.status === "ACCEPTED" ? "ELFOGADTA" : "elutasította"} a(z) ${q.number} ajánlatot.`,
          link: `/app/ajanlatok/${q.id}`,
          key: `decision:${q.id}`,
          createdAt: q.decidedAt ?? undefined,
          readAt: q.decidedAt && q.decidedAt < ago(2) ? q.decidedAt : null,
        },
      });
    }
    if (q.openedAt) {
      await db.notification.create({
        data: {
          userId: user.id,
          type: "QUOTE_OPENED",
          message: `${who} megnyitotta a(z) ${q.number} ajánlatot.`,
          link: `/app/ajanlatok/${q.id}`,
          key: `open:${q.id}`,
          createdAt: q.openedAt,
          readAt: q.openedAt,
        },
      });
    }
  }
  console.log(`✔ ${opts.email}: ${catalog.length} árlista tétel, ${customers.size} ügyfél, ${quotes.length} ajánlat`);
}

async function main() {
  await createDemoUser({
    email: DEMO_ACCOUNTS.burkolo,
    name: "Kovács Bence",
    companyName: "Kovács Burkolás (demó)",
    trade: "burkolo",
    taxNumber: "12345678-1-13",
    address: "2040 Budaörs, Minta utca 12.",
    phone: "+36 30 123 4567",
    vatMode: "AAM",
    vatRate: 0,
    customers: [
      { name: "Tóth Anna", phone: "+36 20 111 2233", email: "toth.anna@example.com", address: "1112 Budapest, Példa utca 5." },
      { name: "Szabó Gergely", phone: "+36 30 444 5566", email: "", address: "2030 Érd, Kitalált köz 8." },
      { name: "Nagy Éva", phone: "+36 70 777 8899", email: "nagy.eva@example.com", address: "2040 Budaörs, Demó tér 3." },
      { name: "Fekete Társasház", phone: "+36 1 234 5678", email: "kozosk@example.com", address: "1118 Budapest, Lépcső u. 20." },
    ],
    quotes: [
      {
        title: "Fürdőszoba felújítás",
        customer: "Tóth Anna",
        status: "ACCEPTED",
        createdDaysAgo: 20,
        sentDaysAgo: 20,
        openedDaysAgo: 19,
        decidedDaysAgo: 18,
        comment: "Március elején tudna kezdeni?",
        lines: [
          { name: "Régi burkolat bontása", qty: 32 },
          { name: "Vízszigetelés (kenhető)", qty: 9 },
          { name: "Hidegburkolás (padló)", qty: 6 },
          { name: "Falburkolás (csempézés)", qty: 26 },
          { name: "Fugázás", qty: 32 },
          { name: "Élvédő / profil elhelyezése", qty: 12 },
        ],
      },
      {
        title: "Konyha csempézés",
        customer: "Szabó Gergely",
        status: "OPENED",
        createdDaysAgo: 5,
        sentDaysAgo: 5,
        openedDaysAgo: 4,
        lines: [
          { name: "Falburkolás (csempézés)", qty: 8.5 },
          { name: "Csemperagasztó", qty: 8.5 },
          { name: "Fugázás", qty: 8.5 },
        ],
      },
      {
        title: "Nappali nagylapos burkolás",
        customer: "Nagy Éva",
        status: "SENT",
        createdDaysAgo: 1,
        sentDaysAgo: 1,
        discount: 5,
        notes: "Az anyagot (60×120-as lapok) a megrendelő biztosítja.",
        lines: [
          { name: "Aljzatkiegyenlítés", qty: 28 },
          { name: "Nagylapos burkolás (60×120 felett)", qty: 28 },
          { name: "Lábazat burkolása", qty: 22 },
        ],
      },
      {
        title: "Lépcsőház lépcsőburkolás",
        customer: "Fekete Társasház",
        status: "REJECTED",
        createdDaysAgo: 12,
        sentDaysAgo: 12,
        openedDaysAgo: 11,
        decidedDaysAgo: 9,
        comment: "Köszönjük, másik ajánlatot választottunk.",
        lines: [
          { name: "Régi burkolat bontása", qty: 18 },
          { name: "Lépcsőburkolás", qty: 24 },
        ],
      },
      {
        title: "Terasz burkolás",
        customer: "Tóth Anna",
        status: "DRAFT",
        createdDaysAgo: 0,
        lines: [
          { name: "Hidegburkolás (padló)", qty: 14 },
          { name: "Fagyálló ragasztó", qty: 14, unit: "m²", material: 2200, labor: 0 },
        ],
      },
    ],
  });

  await createDemoUser({
    email: DEMO_ACCOUNTS.autoszerelo,
    name: "Varga Zoltán",
    companyName: "Varga Autószerviz (demó)",
    trade: "autoszerelo",
    taxNumber: "87654321-2-13",
    address: "2000 Szentendre, Szerviz utca 4.",
    phone: "+36 30 987 6543",
    vatMode: "AFA27",
    vatRate: 27,
    customers: [
      { name: "Horváth László", phone: "+36 20 222 3344", email: "horvath.l@example.com", address: "2000 Szentendre, Fő tér 1." },
      { name: "Kiss Judit", phone: "+36 30 555 6677", email: "", address: "2011 Budakalász, Minta út 9." },
      { name: "Molnár Péter", phone: "+36 70 888 9900", email: "molnar.p@example.com", address: "2000 Szentendre, Kitalált u. 14." },
    ],
    vehicles: [
      { plate: "MNO-482", make: "Opel", model: "Astra J 1.6", year: 2013, odometerKm: 214500, inspectionInDays: 18, customer: "Horváth László" },
      { plate: "AA BC-123", make: "Toyota", model: "Corolla Hybrid", year: 2021, odometerKm: 68200, inspectionInDays: 400, customer: "Kiss Judit" },
      { plate: "RTZ-905", make: "Volkswagen", model: "Golf VII 2.0 TDI", year: 2016, odometerKm: 251000, inspectionInDays: -5, customer: "Molnár Péter" },
    ],
    quotes: [
      {
        title: "Fékjavítás elöl",
        customer: "Horváth László",
        vehiclePlate: "MNO-482",
        odometerKm: 214100,
        status: "ACCEPTED",
        createdDaysAgo: 9,
        sentDaysAgo: 9,
        openedDaysAgo: 9,
        decidedDaysAgo: 8,
        lines: [
          { name: "Fékbetét csere (tengelyenként)", qty: 1 },
          { name: "Féktárcsa csere (tengelyenként)", qty: 1 },
          { name: "Fékbetét készlet (első)", qty: 1, unit: "db", material: 18500, labor: 0 },
          { name: "Féktárcsa pár (első)", qty: 1, unit: "db", material: 32000, labor: 0 },
        ],
      },
      {
        title: "Vezérlés csere",
        customer: "Molnár Péter",
        vehiclePlate: "RTZ-905",
        odometerKm: 251000,
        status: "OPENED",
        createdDaysAgo: 6,
        sentDaysAgo: 6,
        openedDaysAgo: 5,
        notes: "A vízpumpa cseréjét is javasoljuk a vezérléssel együtt.",
        lines: [
          { name: "Vezérlés csere", qty: 4 },
          { name: "Vezérlés készlet vízpumpával", qty: 1, unit: "db", material: 89000, labor: 0 },
          { name: "Diagnosztika (hibakód-olvasás)", qty: 1 },
        ],
      },
      {
        title: "Kis szerviz + műszaki vizsga felkészítés",
        customer: "Horváth László",
        vehiclePlate: "MNO-482",
        odometerKm: 214500,
        status: "SENT",
        createdDaysAgo: 0,
        sentDaysAgo: 0,
        lines: [
          { name: "Olajcsere (szűrővel)", qty: 0.5 },
          { name: "Motorolaj", qty: 4.5 },
          { name: "Olajszűrő", qty: 1, unit: "db", material: 3200, labor: 0 },
          { name: "Műszaki vizsgára felkészítés", qty: 1 },
        ],
      },
      {
        title: "Gumicsere + futómű",
        customer: "Kiss Judit",
        vehiclePlate: "AA BC-123",
        odometerKm: 68200,
        status: "DRAFT",
        createdDaysAgo: 0,
        lines: [
          { name: "Gumicsere (4 kerék, centírozással)", qty: 1 },
          { name: "Futómű-beállítás", qty: 1 },
        ],
      },
    ],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
