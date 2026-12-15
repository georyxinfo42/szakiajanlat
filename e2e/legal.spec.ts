import { expect, test } from "@playwright/test";
import { PERSIST, wrangler } from "./global-setup";

const PAGES = [
  ["/aszf", "Általános Szerződési Feltételek"],
  ["/adatkezeles", "Adatkezelési tájékoztató"],
  ["/adatfeldolgozas", "Adatfeldolgozási feltételek"],
  ["/sutik", "Sütik (cookie-k)"],
  ["/impresszum", "Impresszum"],
] as const;

test("legal pages load and are linked from the landing page footer", async ({
  page,
}) => {
  for (const [href, title] of PAGES) {
    const res = await page.goto(href);
    expect(res?.status(), href).toBe(200);
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
    // no "draft" wording is shown to users
    await expect(page.locator("body")).not.toContainText(
      /\b(tervezet|piszkozat|draft)\b/i,
    );
  }
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "Jogi információk" });
  for (const [href] of PAGES)
    await expect(footer.locator(`a[href="${href}"]`)).toBeVisible();
});

test("the cookie page lists the session cookie, the only one the app sets", async ({
  page,
}) => {
  await page.goto("/sutik");
  await expect(page.getByRole("cell", { name: "sz_session" })).toBeVisible();
});

test("registration needs the ÁSZF checkbox and stores the acceptance date @login", async ({
  page,
}, info) => {
  const email = `e2e-${info.project.name}-${Date.now()}@example.com`;
  await page.goto("/regisztracio");
  await page.getByLabel("Neved").fill("Teszt Elek");
  await page.getByLabel("E-mail cím").fill(email);
  await page.getByLabel("Jelszó").fill("jelszo-12345");
  await page.getByLabel("Szakmád").selectOption("festo");
  // the browser's own "required" check is skipped (noValidate), so the server must refuse it
  await page.getByRole("button", { name: "Fiók létrehozása" }).click();
  await expect(
    page.getByText(
      "A regisztrációhoz el kell fogadnod az ÁSZF-et és az Adatkezelési tájékoztatót.",
    ),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/regisztracio$/);
  // what the user typed stays in the form after the error
  await expect(page.getByLabel("Neved")).toHaveValue("Teszt Elek");
  await expect(page.getByLabel("E-mail cím")).toHaveValue(email);
  await expect(page.getByLabel("Szakmád")).toHaveValue("festo");

  const box = page.getByRole("checkbox", {
    name: /Elfogadom az ÁSZF-et és az Adatkezelési tájékoztatót/,
  });
  await expect(
    box.locator("xpath=..").getByRole("link", { name: "ÁSZF-et" }),
  ).toHaveAttribute("href", "/aszf");
  await box.check();
  await page.getByRole("button", { name: "Fiók létrehozása" }).click();
  await page.waitForURL(/\/app\?udv=1$/);

  const out = wrangler([
    "d1",
    "execute",
    "DB",
    "--local",
    "--persist-to",
    PERSIST,
    "--json",
    "--command",
    `SELECT "termsAcceptedAt" AS at, "termsVersion" AS v FROM "User" WHERE email = '${email}'`,
  ]);
  const row = JSON.parse(out)[0].results[0] as { at: string | null; v: string };
  expect(row.at).toBeTruthy();
  expect(Math.abs(Date.parse(row.at!) - Date.now())).toBeLessThan(5 * 60_000);
  expect(row.v).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
