import { test, expect } from "@playwright/test";
test("selection, provenance, and keyboard exploration", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const panel = page.locator("article");
  await expect(panel).toContainText("CL:0000057");
  await expect(panel).toContainText("synthetic");
  if (process.env.IHP_SCREEN)
    await page.screenshot({ path: process.env.IHP_SCREEN });
  await page.getByLabel("Revision").selectOption("1");
  await expect(panel).toContainText("Superseded");
  await page.getByRole("button", { name: "Raw record" }).click();
  await expect(panel.locator("pre")).toContainText('"revision": 1');
  await page.locator("canvas").click();
  await expect(panel).toContainText("GO:0005634");
  await page.getByText("Identifier source").click();
  await expect(panel).toContainText("Ontology Lookup Service");
  await page.getByLabel("Hide Nucleus").click();
  await expect(page.getByText("Hidden structure")).toBeVisible();
  await page.getByLabel("Show Nucleus").click();
  await page.reload();
  await expect(panel).toContainText("GO:0005634");
  await page.getByRole("button", { name: "Isolate" }).click();
  await page.getByLabel("Zoom in").click();
  await page.getByLabel("Reset view").click();
  await page.getByRole("button", { name: "Show all" }).click();
  const search = page.getByLabel("Search structures");
  await search.fill("GO:0005739");
  await search.press("Enter");
  await expect(panel).toContainText("Mitochondrion");
  await search.press("Escape");
  await page.getByRole("button", { name: /Open question/ }).click();
  await expect(panel).toContainText("No study imported");
  expect(errors).toEqual([]);
});
test("small screen without WebGL", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.getByText(/3D unavailable/)).toBeVisible();
  await page.getByRole("button", { name: "Dermis" }).click();
  await expect(page.locator("article")).toContainText("UBERON:0002067");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
