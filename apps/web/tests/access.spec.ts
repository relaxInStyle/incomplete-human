import { test, expect } from "@playwright/test";
test("research remains accessible without local tracks", async ({ page }) => {
  await page.route("**/.local/accessibility.json", (r) => r.abort());
  await page.goto("/?access");
  await expect(page.getByRole("status")).toContainText("unavailable");
  await expect(page.getByText(/Thurman/)).toBeVisible();
});
test("fibroblast tracks, navigation and export", async ({ page }) => {
  test.skip(!process.env.IHP_ACCESS_CHECK, "Optional UCSC data");
  await page.goto("/?access#COL1A1");
  await expect(page.locator(".arail")).toHaveCount(10);
  await expect(page.locator(".ainspect")).toContainText("NHDF-Ad · R2");
  if (process.env.IHP_LOCAL_DIR)
    await page.screenshot({ path: process.env.IHP_LOCAL_DIR + "/access.png" });
  await page.locator(".arail button").first().click();
  await page.getByText("Zoom to peak").click();
  await expect(page).toHaveURL(/COL1A1\/500\//);
  await page.getByRole("button", { name: "Center on start" }).click();
  await page.getByRole("button", { name: "DNase", exact: true }).click();
  await expect(page.locator(".arail")).toHaveCount(4);
  await page.locator("select").selectOption("TET2");
  await expect(page.locator(".access h2").first()).toContainText("TET2");
  await page.getByText(/Data provenance/).click();
  await expect(page.locator("details a")).toHaveCount(11);
  await page.setViewportSize({ width: 375, height: 740 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.goBack();
  await expect(page.locator("select")).toHaveValue("COL1A1");
  const download = page.waitForEvent("download");
  await page.getByText(/Export visible/).click();
  expect((await download).suggestedFilename()).toMatch(/COL1A1.*bed$/);
});
