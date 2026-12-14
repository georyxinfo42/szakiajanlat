// The PDF is made in the browser (react-pdf), so only a real browser test proves the button works:
// each test clicks it and checks that a real, non-empty PDF with the right name comes out.
import fs from "node:fs";
import { expect, test, type Download, type Page } from "@playwright/test";

type Fixture = { id: string; token: string; number: string };
const live = !!process.env.E2E_BASE_URL;
const fixture = (): Fixture =>
  live
    ? { id: "", token: process.env.E2E_PUBLIC_TOKEN ?? "", number: "" }
    : JSON.parse(fs.readFileSync(".wrangler/e2e-fixture.json", "utf8"));

function expectValidPdf(bytes: Buffer) {
  expect(bytes.length, "PDF size").toBeGreaterThan(10_000);
  expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  const text = bytes.toString("latin1");
  expect(text).toMatch(/\/Type\s*\/Page\b/); // at least one page
  expect(text.trimEnd().endsWith("%%EOF")).toBe(true); // complete file
}

async function savedBytes(d: Download): Promise<Buffer> {
  return fs.readFileSync((await d.path())!);
}

/** Collects browser errors; the PDF code must not log any. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      !/Failed to load resource.*(ERR_FAILED|blocked)/.test(m.text())
    )
      errors.push(m.text());
  });
  return errors;
}

test("customer link page: PDF letöltése downloads a valid PDF @live", async ({
  page,
}) => {
  const { token } = fixture();
  test.skip(!token, "E2E_PUBLIC_TOKEN not set");
  if (live)
    await page.route("**/*", (r) =>
      r.request().method() === "POST" ? r.abort() : r.continue(),
    );
  const errors = watchErrors(page);
  await page.goto(`/a/${token}`);
  const [d] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "PDF letöltése" }).click(),
  ]);
  expect(d.suggestedFilename()).toMatch(/^arajanlat-\d{4}-\d{4}\.pdf$/);
  expectValidPdf(await savedBytes(d));
  await expect(page.getByRole("alert").filter({ hasText: "PDF" })).toHaveCount(
    0,
  );
  expect(errors).toEqual([]);
});

test.describe("tradesperson's quote page @login", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/belepes");
    await page.getByRole("button", { name: "Autószerelő demó" }).click();
    await page.waitForURL("**/app");
  });

  test("PDF letöltése downloads a valid PDF with the quote's file name", async ({
    page,
  }) => {
    const { id, number } = fixture();
    const errors = watchErrors(page);
    await page.goto(`/app/ajanlatok/${id}`);
    const [d] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "PDF letöltése" }).click(),
    ]);
    expect(d.suggestedFilename()).toBe(
      `arajanlat-${number.replace("/", "-")}.pdf`,
    );
    expectValidPdf(await savedBytes(d));
    expect(errors).toEqual([]);
  });

  const fileNameOf = (number: string) =>
    `arajanlat-${number.replace("/", "-")}.pdf`;

  /** Pretend the browser has a share sheet and record what it receives. */
  async function stubShareSheet(page: Page) {
    await page.addInitScript(() => {
      const w = window as unknown as {
        __shared?: { name: string; type: string; bytes: number[] };
      };
      navigator.canShare = (data?: ShareData) => !!data?.files?.length;
      navigator.share = async (data?: ShareData) => {
        const f = data?.files?.[0];
        if (f)
          w.__shared = {
            name: f.name,
            type: f.type,
            bytes: Array.from(new Uint8Array(await f.arrayBuffer())),
          };
      };
    });
  }

  test("phone with a share sheet: PDF megosztása hands over the PDF with its name", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phones only");
    const { id, number } = fixture();
    await stubShareSheet(page);
    const errors = watchErrors(page);
    await page.goto(`/app/ajanlatok/${id}`);
    const button = page.getByRole("button", { name: "PDF megosztása" });
    await expect(button).toBeVisible();
    await button.click();
    const shared = (await (
      await page.waitForFunction(
        () => (window as unknown as { __shared?: unknown }).__shared,
      )
    ).jsonValue()) as { name: string; type: string; bytes: number[] };
    expect(shared.name).toBe(fileNameOf(number));
    expect(shared.type).toBe("application/pdf");
    expectValidPdf(Buffer.from(shared.bytes));
    expect(errors).toEqual([]);
  });

  test("phone without a share sheet: PDF megnyitása downloads it, never an empty tab", async ({
    page,
    context,
    isMobile,
  }) => {
    test.skip(!isMobile, "phones only");
    const { id, number } = fixture();
    await page.addInitScript(() => {
      (navigator as { canShare?: unknown }).canShare = undefined;
    });
    let tabs = 0;
    context.on("page", () => tabs++);
    await page.goto(`/app/ajanlatok/${id}`);
    const [d] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "PDF megnyitása" }).click(),
    ]);
    expect(d.suggestedFilename()).toBe(fileNameOf(number));
    expectValidPdf(await savedBytes(d));
    expect(tabs, "no empty tab opened").toBe(0);
  });

  test("desktop: PDF megnyitása opens the PDF in a new tab", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "desktop only");
    const { id } = fixture();
    // record the address the page opens (headless browsers have no PDF viewer to look at)
    await page.addInitScript(() => {
      const w = window as unknown as { __opened?: string };
      const open = window.open.bind(window);
      window.open = (url?: string | URL, ...rest: unknown[]) => {
        w.__opened = String(url ?? "");
        return open(url, ...(rest as [string?, string?]));
      };
    });
    const errors = watchErrors(page);
    await page.goto(`/app/ajanlatok/${id}`);
    await page.getByRole("button", { name: "PDF megnyitása" }).click();
    const opened = (await (
      await page.waitForFunction(
        () => (window as unknown as { __opened?: string }).__opened,
      )
    ).jsonValue()) as string;
    expect(opened).toMatch(/^blob:/);
    const bytes = await page.evaluate(
      async (u) =>
        Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer())),
      opened,
    );
    expectValidPdf(Buffer.from(bytes));
    expect(errors).toEqual([]);
  });
});
