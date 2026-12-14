import { expect, test } from "@playwright/test";

test("price list: grouped default catalog, note, Alap tételek hozzáadása @login", async ({
  page,
}, info) => {
  await page.goto("/belepes");
  await page.getByRole("button", { name: "Autószerelő demó" }).click();
  await page.waitForURL("**/app");
  await page.goto("/app/arlista");
  await expect(
    page.getByText(
      "Az alapárak tájékoztató jellegűek, írd át őket a saját áraidra.",
    ),
  ).toBeVisible();
  for (const cat of ["Karbantartás", "Fék", "Alkatrészek"])
    await expect(
      page.getByRole("heading", { name: new RegExp(`^${cat} \\(\\d+\\)$`) }),
    ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Alkatrészek" })
      .getByText("Olajszűrő", { exact: true }),
  ).toBeVisible();
  if (info.project.name === "desktop-chromium")
    await page.screenshot({
      path: "test-results/arlista.png",
      fullPage: false,
    });
  await page.getByRole("button", { name: "Alap tételek hozzáadása" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Már minden alap tétel megvan",
  );
});
