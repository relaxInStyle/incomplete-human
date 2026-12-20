import { test, expect } from "@playwright/test";
test("tissue and cell learning panels", async ({ page }) => {
  await page.goto("/#dermis");
  const panel = page.locator("article");
  await expect(panel).toContainText("tissue under the epidermis");
  for (const name of ["Cytoplasm", "Mitochondrion", "Fibroblast", "Nucleus"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(panel.locator("h1")).toHaveText(name);
    await expect(panel.getByText("How it works")).toBeVisible();
  }
  await expect(
    panel.getByRole("link", { name: "Enter the genome" }),
  ).toHaveAttribute("href", "/?genome#COL1A1");
});
test("reference DNA through clock and back", async ({ page }) => {
  test.skip(
    !process.env.IHP_GENOME_CHECK,
    "Requires installed reference and clock files",
  );
  await page.goto("/#nucleus");
  await page.getByRole("button", { name: "Look inside nucleus" }).click();
  await expect(page.locator("article")).toContainText("gold nucleolus");
  if (process.env.IHP_NUCLEUS_SCREEN)
    await page.screenshot({ path: process.env.IHP_NUCLEUS_SCREEN });
  await page.locator(".insideLink").click();
  await expect(page.locator(".locus h1")).toHaveText("COL1A1");
  await expect(page.locator(".hitlist a")).toHaveCount(11);
  if (process.env.IHP_GENOME_SCREEN)
    await page.screenshot({
      path: process.env.IHP_GENOME_SCREEN,
      fullPage: true,
    });
  await page.getByLabel("Next base").click();
  await expect(page.locator(".stepper")).toContainText("50,184,102");
  await page.getByLabel("Chromosome 6", { exact: true }).click();
  await expect(page.locator(".locus h1")).toHaveText("ELOVL2");
  await expect(page.locator(".rightgen")).toContainText("whole blood");
  await page.locator(".hitlist a").first().click();
  await page
    .locator(".genechips a")
    .filter({ hasText: "ELOVL2" })
    .first()
    .click();
  await expect(page.locator(".locus h1")).toHaveText("ELOVL2");
  await page.getByLabel("Find a gene").fill("MT-CO1");
  await page.getByLabel("Find a gene").press("Enter");
  await expect(page.locator(".locus h1")).toHaveText("MT-CO1");
  await page.setViewportSize({ width: 375, height: 780 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
