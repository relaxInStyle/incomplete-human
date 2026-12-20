import { test, expect } from "@playwright/test";
test("local clock catalog search, comparison and provenance", async ({
  page,
}) => {
  test.skip(!process.env.IHP_CLOCK_CHECK, "Requires local clock snapshot");
  await page.goto("/?clocks");
  const items = page.locator(".clocklist button.clockrow");
  await expect(items).toHaveCount(233);
  if (process.env.IHP_CLOCK_SCREEN)
    await page.screenshot({ path: process.env.IHP_CLOCK_SCREEN });
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await page.getByRole("button", { name: "Proteomics 97" }).click();
  await expect(items).toHaveCount(97);
  await expect(page.locator(".pair .clockcard")).toHaveCount(2);
  await page.getByLabel("Search clocks").fill("ARIC_PAC");
  await expect(items).toHaveCount(2);
  await items.last().click();
  await expect(page).toHaveURL(/#ARIC_PAC_midlife/);
  await page.getByRole("button", { name: "End comparison" }).click();
  await page.getByLabel("Clock year").selectOption("2011");
  await page.getByText("Clear filters").click();
  await expect(items).toHaveCount(233);
  await page.getByLabel("Sort clocks").selectOption("Most features");
  await page.getByText("Source snapshot").click();
  await expect(page.locator(".inspection")).toContainText(
    "clock_descriptions.parquet",
  );
  await page.setViewportSize({ width: 375, height: 760 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
