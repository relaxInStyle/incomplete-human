import { test, expect } from "@playwright/test";
test("cloud send requires review and omits the project", async ({ page }) => {
  const key = "fake-key-ihp";
  let calls = 0;
  await page.route("**/api/v1/assistant", async (r) => {
    calls++;
    expect(r.request().headers()["x-ihp-key"]).toBe(key);
    expect(r.request().postDataJSON()).toEqual({
      provider: "openrouter",
      model: "openrouter/free",
      prompt: "Public question",
    });
    await r.fulfill({ json: { reply: "Example answer", model: "test-model" } });
  });
  await page.goto("/?projects");
  await page.getByLabel("Project title").fill("Private project");
  await page.locator(".assistant summary").click();
  await page.getByLabel("AI provider").selectOption("openrouter");
  const input = page.getByLabel("Provider API key");
  await input.fill(key);
  await page.getByLabel("Assistant message").fill("Public question");
  page.once("dialog", (d) => d.dismiss());
  await page.getByText("Review and send").click();
  expect(calls).toBe(0);
  page.once("dialog", (d) => d.accept());
  await page.getByText("Review and send").click();
  await expect(page.getByText(/Example answer/)).toBeVisible();
  await expect(input).toHaveValue("");
  await page.getByText("Add draft to Notes").click();
  await expect(page.getByLabel("Notes", { exact: true })).toHaveValue(
    /Unreviewed AI draft/,
  );
  const link = await page.getByText("Export Markdown").getAttribute("href");
  expect(link).not.toContain(key);
  expect(link).toContain("test-model");
  expect(calls).toBe(1);
});
test("local assistant live", async ({ page }) => {
  test.skip(!process.env.IHP_OLLAMA_CHECK, "Optional local Ollama");
  await page.goto("/?projects");
  await page.locator(".assistant summary").click();
  await page
    .getByLabel("Assistant message")
    .fill("In one sentence, what is a research question?");
  await page.getByText("Ask locally").click();
  await expect(page.locator(".wreply")).toContainText("qwen2.5:3b", {
    timeout: 40000,
  });
});
