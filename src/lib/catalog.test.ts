import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { db } from "./db";
import { addMissingDefaults, seedCatalogForUser } from "./catalog";
import { DEFAULT_CATALOG } from "./catalog-defaults";
import { TRADES } from "./trades";
import { UNITS } from "./units";

const mkUser = (tag: string) =>
  db.user.create({
    data: {
      email: `${tag}${Date.now()}${Math.random()}@t.hu`,
      passwordHash: "x",
      trialEndsAt: new Date(),
    },
  });

describe("default catalog data", () => {
  it.each(TRADES.map((t) => [t.id]))(
    "%s: 40–80 items in categories, valid units and prices",
    (trade) => {
      const items = DEFAULT_CATALOG[trade];
      expect(items.length).toBeGreaterThanOrEqual(40);
      expect(items.length).toBeLessThanOrEqual(80);
      expect(new Set(items.map((i) => i.category)).size).toBeGreaterThanOrEqual(
        4,
      );
      expect(new Set(items.map((i) => i.name.toLowerCase())).size).toBe(
        items.length,
      );
      for (const i of items) {
        expect(UNITS as readonly string[]).toContain(i.unit);
        expect(Number.isInteger(i.material) && i.material >= 0).toBe(true);
        expect(Number.isInteger(i.labor) && i.labor >= 0).toBe(true);
        expect(i.keywords.length, i.name).toBeGreaterThan(0);
      }
      expect(items.some((i) => /kiszáll/i.test(i.name))).toBe(true);
    },
  );

  it("is data, one JSON file per trade", () => {
    const dir = path.resolve(__dirname, "../data/catalog");
    expect(
      fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".json"))
        .sort(),
    ).toEqual(TRADES.map((t) => `${t.id}.json`).sort());
  });

  it("car mechanics get typical parts", () => {
    const names = DEFAULT_CATALOG.autoszerelo.map((i) => i.name);
    for (const part of [
      "Olajszűrő",
      "Gyújtógyertya",
      "Akkumulátor (60 Ah)",
      "Fékbetét garnitúra (első)",
    ])
      expect(names).toContain(part);
  });
});

describe("seeding the price list", () => {
  it("new users get the full catalog with categories", async () => {
    const u = await mkUser("new");
    expect(await seedCatalogForUser(u.id, "festo")).toBe(
      DEFAULT_CATALOG.festo.length,
    );
    const rows = await db.catalogItem.findMany({ where: { userId: u.id } });
    expect(rows).toHaveLength(DEFAULT_CATALOG.festo.length);
    expect(rows.every((r) => r.category)).toBe(true);
  });

  it("Alap tételek hozzáadása adds only missing items and never overwrites own prices", async () => {
    const u = await mkUser("old");
    await db.catalogItem.createMany({
      data: [
        // an old default item with the tradesperson's own price, written in a different case
        {
          userId: u.id,
          trade: "festo",
          name: "mennyezet festése",
          unit: "m²",
          materialPrice: 1,
          laborPrice: 2,
          keywords: "",
        },
        {
          userId: u.id,
          trade: "festo",
          name: "Saját különleges munka",
          unit: "db",
          materialPrice: 5,
          laborPrice: 6,
          keywords: "",
        },
      ],
    });
    const added = await addMissingDefaults(u.id, "festo");
    expect(added).toBe(DEFAULT_CATALOG.festo.length - 1);
    const own = await db.catalogItem.findFirstOrThrow({
      where: { userId: u.id, name: "mennyezet festése" },
    });
    expect([own.materialPrice, own.laborPrice]).toEqual([1, 2]);
    expect(own.category).toBe("Festés");
    const custom = await db.catalogItem.findFirstOrThrow({
      where: { userId: u.id, name: "Saját különleges munka" },
    });
    expect([custom.materialPrice, custom.laborPrice, custom.category]).toEqual([
      5,
      6,
      "",
    ]);
    expect(await addMissingDefaults(u.id, "festo")).toBe(0);
    expect(await db.catalogItem.count({ where: { userId: u.id } })).toBe(
      DEFAULT_CATALOG.festo.length + 1,
    );
  });
});
