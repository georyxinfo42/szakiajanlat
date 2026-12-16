import { expect, test } from "@playwright/test";

test("landing page hero", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bemondod a munkát, kész az árajánlat.");
  await expect(page.getByText("A te áraiddal számol. Az ügyfél linken kapja meg, és ott el is fogadja.")).toBeVisible();
  await expect(page).toHaveTitle("SzakiAjánlat: árajánlat szakiknak");
  // trade switcher changes the example quote
  await page.getByRole("button", { name: "Festő" }).click();
  await expect(page.getByText("Hatvan négyzetméter glettelés és festés, tizenöt méter élvédő.")).toBeVisible();
  if (info.project.name === "desktop-chromium" || info.project.name === "iphone-webkit")
    await page.screenshot({ path: `test-results/landing-${info.project.name}.png` });
});
