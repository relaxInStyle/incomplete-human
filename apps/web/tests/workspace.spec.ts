import { test, expect } from "@playwright/test";
test("local research revisions, branch and Markdown round trip", async ({
  page,
}) => {
  await page.goto("/?projects");
  const title = page.getByLabel("Project title");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await title.fill("Dermis");
  await page
    .getByRole("textbox", { name: "Question", exact: true })
    .fill("Which markers agree?\n\n## Additional context");
  await click("Next question →");
  await page
    .getByRole("textbox", { name: "Reference", exact: true })
    .fill("Control");
  await click("Attach 22955617");
  await page.evaluate(() => window.scrollTo(0, 0));
  if (process.env.IHP_LOCAL_DIR)
    await page.screenshot({
      path: process.env.IHP_LOCAL_DIR + "/workspace.png",
    });
  await click("Save project");
  await expect(page.getByRole("status")).toContainText("v1");
  await page.reload();
  await page.getByRole("button", { name: /Dermis/ }).click();
  await expect(page.getByText("Control", { exact: true })).toBeVisible();
  await title.fill("Revised");
  await click("Save project");
  await expect(page.getByRole("status")).toContainText("v2");
  await page.getByRole("button", { name: /v1 · Created/ }).click();
  await expect(title).toHaveValue("Dermis");
  await click("Branch");
  await expect(title).toHaveValue("Copy of Dermis");
  await expect(page.getByText(/Branched from Dermis v1/)).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByText("Export Markdown").click();
  const file = await (await download).path();
  await click("New project");
  await page.getByLabel("Import Markdown").setInputFiles(file);
  await expect(title).toHaveValue("Copy of Dermis");
  await expect(page.getByText(/PMID 22955617/)).toBeVisible();
  await expect(page.getByLabel("Question", { exact: true })).toHaveValue(
    "Which markers agree?\n\n## Additional context",
  );
  await page.setViewportSize({ width: 375, height: 780 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("a stale tab cannot overwrite a newer project", async ({
  page,
  context,
}) => {
  await page.goto("/?projects");
  await page.getByLabel("Project title").fill("First");
  await page.getByText("Save project").click();
  await expect(page.getByRole("status")).toContainText("v1");
  const other = await context.newPage();
  await other.goto("/?projects");
  await other.getByRole("button", { name: /First/ }).click();
  await page.getByLabel("Project title").fill("Second");
  await page.getByText("Save project").click();
  await expect(page.getByRole("status")).toContainText("v2");
  await other.getByLabel("Project title").fill("Stale");
  await other.getByText("Save project").click();
  await expect(other.getByRole("status")).toContainText("Could not save");
  await page.reload();
  await expect(page.getByRole("button", { name: /Second/ })).toBeVisible();
});
test("unstructured Markdown stays inert and can be deleted", async ({
  page,
}) => {
  await page.goto("/?projects");
  await page.getByLabel("Import Markdown").setInputFiles({
    name: "test.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("# Notes\n<img src=x onerror=alert(1)>"),
  });
  await expect(page.getByLabel("Notes", { exact: true })).toHaveValue(
    /onerror/,
  );
  await expect(page.locator("img")).toHaveCount(0);
  await page.getByText("Save project").click();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Delete project").click();
  await expect(page.getByText("Saved · 0")).toBeVisible();
});
