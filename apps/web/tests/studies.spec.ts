import { test, expect } from "@playwright/test";
test("two literature batches, safety, corrections, export and attachment", async ({
  page,
}) => {
  test.skip(
    !process.env.IHP_STUDY_CHECK,
    "Optional Europe PMC study collection",
  );
  await page.goto("/?projects#studies");
  const panel = page.locator("#studies");
  await expect(panel.locator(".wsource")).toHaveCount(20);
  for (const n of [1, 2]) {
    await panel.getByText("Batch " + n, { exact: true }).click();
    await expect(panel.locator(".wsource")).toHaveCount(10);
  }
  await panel.getByText("Corrections", { exact: true }).click();
  await panel.locator(".wsource summary").click();
  await expect(panel.getByText(/38428398/)).toBeVisible();
  await panel.getByText("Chemical", { exact: true }).click();
  await expect(panel.locator(".wsource")).toHaveCount(5);
  await panel.getByLabel("Find a study").fill("41589348");
  await panel.locator(".wsource summary").click();
  await expect(panel.getByText(/severe weight loss/)).toBeVisible();
  const d = page.waitForEvent("download");
  await panel.getByText("Export CSL-JSON").click();
  expect((await d).suggestedFilename()).toContain("csl.json");
  await panel.getByText("Link study 41589348").click();
  await expect(
    page.getByLabel("Evidence group 10.1111/acel.70390"),
  ).toBeVisible();
  await page.setViewportSize({ width: 375, height: 780 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
