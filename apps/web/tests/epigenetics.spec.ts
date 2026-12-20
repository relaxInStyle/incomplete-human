import { test, expect } from "@playwright/test";
test("twelve concepts, history and boundaries", async ({ page }) => {
  await page.goto("/?epigenetics");
  const titles = [
    "Cytosine",
    "5-methylcytosine",
    "Location matters",
    "Passive dilution",
    "Oxidation",
    "Repair",
    "Transcription",
    "RNA processing",
    "Translation",
    "Viral genomes",
    "Inherited DNA",
    "Placental evidence",
  ];
  for (const [i, title] of titles.entries()) {
    await expect(page.locator(".epnotes h2")).toHaveText(title);
    await expect(page.locator(".epart svg")).toBeVisible();
    if (i === 1 && process.env.IHP_EPI_SCREEN)
      await page.screenshot({
        path: process.env.IHP_EPI_SCREEN,
        fullPage: true,
      });
    if (i === 9) await expect(page.locator(".epdata")).toHaveCount(0);
    await page.locator(".epfoot button:last-child").click();
  }
  await expect(page.locator(".epnotes h2")).toHaveText(titles[0]);
  await page.goBack();
  await expect(page.locator(".epnotes h2")).toHaveText("Placental evidence");
  await page.setViewportSize({ width: 375, height: 760 });
  for (const button of await page.locator(".eptop button").all()) {
    await button.click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
});
test("local gene, clock and RNA navigation", async ({ page }) => {
  test.skip(!process.env.IHP_GENOME_CHECK, "Requires local reference");
  await page.goto("/?genome#ELOVL2");
  await page.getByText("Inspect CpGs and RNA for ELOVL2").click();
  await expect(page.locator(".epseq > *")).toHaveCount(60);
  await expect(page.locator(".epseq .cpg")).toHaveCount(2);
  await page.locator(".epseq .cpg").first().click();
  await expect(page.getByRole("status")).toContainText(
    "Methylation state · unknown",
  );
  await expect(page.locator(".epmatches a")).toHaveCount(23);
  await page.getByRole("button", { name: "03 RNA" }).click();
  await expect(page.locator(".epmatches a")).toHaveCount(2);
  await page.getByLabel("Reference gene").selectOption("COL1A1");
  await expect(page.locator(".epseq .cpg")).toHaveCount(0);
  await page.getByRole("button", { name: "DNA methylation" }).click();
  await expect(page.locator(".epmatches a")).toHaveCount(6);
  await page.locator(".epmatches a").first().click();
  await expect(page.locator(".clockcard")).toContainText("COL1A1");
});
