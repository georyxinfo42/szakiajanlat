import { expect, test } from "@playwright/test";

test("landing page hero", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Profi árajánlat, még mielőtt hazaérsz.");
  await expect(
    page.getByText(
      "Nincs több esti Excel-gyötrés. A SzakiAjánlat a saját áraidból tételes, profi árajánlatot készít PDF-ben és linken, az ügyfél pedig egy gombbal elfogadja.",
    ),
  ).toBeVisible();
  await expect(page).toHaveTitle(/^SzakiAjánlat: profi árajánlat, még mielőtt hazaérsz/);
  if (info.project.name === "desktop-chromium" || info.project.name === "iphone-webkit")
    await page.screenshot({ path: `test-results/landing-${info.project.name}.png` });
});
