import { test, expect } from "@playwright/test";
test("H3 tail, six marks and TET navigation on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/?histones");
  for (const [site, other] of [
    [4, "me1"],
    [9, "ac"],
    [27, "ac"],
  ] as const) {
    await page.getByLabel("Lysine " + site, { exact: true }).click();
    for (const suffix of ["me3", other]) {
      const code = "H3K" + site + suffix;
      await page
        .locator('a[href="#' + code + '"]')
        .last()
        .click();
      await expect(page.locator(".hbox[aria-live] h2")).toHaveText(code);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(375);
    }
  }
  await page.getByText("TET family", { exact: true }).click();
  for (const name of ["TET1", "TET2", "TET3"]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.locator('a[href="/?genome#' + name + '"]')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
  await page.goBack();
  await expect(page).toHaveURL(/#TET2$/);
});
test("local structure, clock and genome round trips", async ({ page }) => {
  test.skip(
    !process.env.IHP_GENOME_CHECK || !process.env.IHP_CLOCK_CHECK,
    "Optional reference files",
  );
  await page.goto("/?histones#H3K9ac");
  await expect(page.locator(".hcanvas canvas")).toBeVisible();
  if (process.env.IHP_HIST_SCREEN)
    await page.screenshot({
      path: process.env.IHP_HIST_SCREEN,
      fullPage: true,
    });
  await page.getByText("Isolate H3").click();
  await page.getByText("Show all", { exact: true }).click();
  await page.getByText("View the H3K9ac clock").click();
  await page.getByText("Explore H3K9ac on histone H3").click();
  await expect(page).toHaveURL(/histones#H3K9ac$/);
  await page.goto("/?histones#TET2");
  await page.locator('a[href="/?genome#TET2"]').click();
  await page.getByText("Explore TET2 and DNA oxidation").click();
  await expect(page).toHaveURL(/histones#TET2$/);
});
