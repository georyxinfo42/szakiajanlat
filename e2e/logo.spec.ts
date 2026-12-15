// Logo upload without R2: resized in the browser (max 400 px, < 100 KB), stored in D1, shown on the
// quote page, the customer link page and in the PDF.
import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const fixture = () =>
  JSON.parse(fs.readFileSync(".wrangler/e2e-fixture.json", "utf8")) as {
    id: string;
    token: string;
  };

/** A big, noisy 1600×1000 PNG made in the browser (far over 100 KB). */
async function bigPng(page: Page): Promise<Buffer> {
  const bytes = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1000;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 65536)
      crypto.getRandomValues(img.data.subarray(i, i + 65536));
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = "#e85d04";
    ctx.fillRect(100, 100, 600, 400);
    const blob = await new Promise<Blob>((r) =>
      c.toBlob((b) => r(b!), "image/png"),
    );
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  return Buffer.from(bytes);
}

test("logo: SVG refused, big PNG resized and shown everywhere incl. the PDF @login", async ({
  page,
}) => {
  await page.goto("/belepes");
  await page.getByRole("button", { name: "Autószerelő demó" }).click();
  await page.waitForURL("**/app");
  await page.goto("/app/profil/cegadatok");
  await page.waitForLoadState("networkidle"); // React must be hydrated before a file is picked
  await expect(page.getByText("Logó feltöltés hamarosan")).toHaveCount(0);

  const input = page.locator('input[type="file"][name="logo"]');
  await input.setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"),
  });
  await expect(
    page.getByText("Csak PNG, JPG vagy WebP kép tölthető fel (SVG nem)."),
  ).toBeVisible();

  const png = await bigPng(page);
  expect(png.length).toBeGreaterThan(300_000);
  await input.setInputFiles({
    name: "ceglogo.png",
    mimeType: "image/png",
    buffer: png,
  });
  // the preview switches to the resized file once it is ready
  await expect(page.getByAltText("Logó előnézet")).toHaveAttribute(
    "src",
    /^blob:/,
  );
  await page.getByRole("button", { name: "Mentés" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Cégadatok elmentve." }),
  ).toBeVisible();

  // what got stored: small, max 400 px, served from /logo/...
  await page.reload();
  const src = await page.getByAltText("Logó előnézet").getAttribute("src");
  expect(src).toMatch(/^\/logo\/[a-z0-9]+\/[A-Za-z0-9_-]+\.(png|jpg)$/);
  const res = await page.request.get(src!);
  expect(res.status()).toBe(200);
  const body = await res.body();
  expect(body.length).toBeLessThanOrEqual(100 * 1024);
  const size = await page.evaluate(async (u) => {
    const img = new Image();
    img.src = u;
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, src!);
  expect(Math.max(...size)).toBeLessThanOrEqual(400);
  expect(Math.abs(size[0] / size[1] - 1.6)).toBeLessThan(0.02); // proportions kept

  const { id, token } = fixture();
  // the tradesperson's quote page and its PDF
  await page.goto(`/app/ajanlatok/${id}`);
  await expect(page.getByRole("img", { name: /logója$/ })).toHaveAttribute(
    "src",
    src!,
  );
  const [d] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "PDF letöltése" }).click(),
  ]);
  const pdf = fs.readFileSync((await d.path())!).toString("latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf).toMatch(/\/Subtype\s*\/Image/);

  // the customer link page
  await page.goto(`/a/${token}`);
  await expect(page.getByRole("img", { name: /logója$/ })).toHaveAttribute(
    "src",
    src!,
  );
});
