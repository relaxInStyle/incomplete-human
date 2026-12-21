import { test, expect } from "@playwright/test";
test("lookup results stay local until attached and key reuse is opt-in", async ({
  page,
}) => {
  test.skip(!process.env.IHP_GENOME_CHECK, "Reference files");
  let calls = 0;
  await page.route("**/api/v1/assistant", (r) => {
    calls++;
    expect(r.request().headers()["x-ihp-key"]).toBe("mock-session-key");
    return r.fulfill({
      json: { model: "mock", reply: "Test response " + calls },
    });
  });
  await page.goto("/?projects");
  await page.locator(".assistant summary").click();
  await page.getByLabel("AI provider").selectOption("openrouter");
  await page.getByLabel("Local research query").fill("What is TET2?");
  await page.getByText("Search IHP").click();
  await page.getByText("Include in message").first().click();
  await expect(page.getByLabel("Assistant message")).toHaveValue(/GRCh38/);
  expect(calls).toBe(0);
  const key = page.getByLabel("Provider API key");
  await key.fill("mock-session-key");
  await page.getByLabel("Reuse key in this tab").check();
  page.on("dialog", (d) => d.accept());
  for (let i = 1; i <= 2; i++) {
    await page.getByText("Review and send").click();
    await expect(page.locator(".wreply")).toContainText("Test response " + i);
    await expect(key).toHaveValue("mock-session-key");
  }
  await page.getByText("Forget key").click();
  await expect(key).toHaveValue("");
});
test("registry and grouped assessments survive Markdown and invalidate on edit", async ({
  page,
}) => {
  await page.goto("/?projects");
  await page.getByLabel("Project title").fill("Evidence");
  await page.getByLabel("Question", { exact: true }).fill("Claim A");
  if (process.env.IHP_CLOCK_CHECK) {
    await expect(page.locator(".registry:not(.studies) summary")).toContainText(
      "60 DOI",
    );
    await page.locator(".registry:not(.studies) summary").click();
    await page.getByLabel("Search publications").fill("10.18632/aging.101414");
    await page.getByText("Attach DOI 10.18632/aging.101414").click();
  }
  for (const id of ["22955617", "38243142"]) {
    await page.getByText("Attach " + id).click();
    await page.getByLabel("Evidence group " + id).fill("Same data");
    await page.getByLabel("Evidence note " + id).fill("Example only");
    await page.getByLabel("Assessment " + id).selectOption("Supports");
  }
  await expect(page.locator(".evidenceScore")).toContainText(
    "1 of 1 groups support",
  );
  await page.getByLabel("Assessment 38243142").selectOption("Challenges");
  await expect(page.locator(".evidenceScore")).toContainText("1 mixed");
  await page.getByLabel("Evidence group 38243142").fill("Another dataset");
  await expect(page.locator(".evidenceScore")).toContainText("50%");
  const d = page.waitForEvent("download");
  await page.getByText("Export Markdown").click();
  const f = await (await d).path();
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Import Markdown").setInputFiles(f);
  await expect(page.locator(".evidenceScore")).toContainText("50%");
  await page.getByLabel("Prerequisite 38243142").fill("Same tissue");
  await expect(page.locator(".evidenceScore")).toContainText(
    "Awaiting evidence",
  );
  await page.getByLabel("Assessment 38243142").selectOption("Challenges");
  await expect(page.locator(".evidenceScore")).toContainText(
    "1 with challenges",
  );
  await expect(page.locator(".evidenceScore")).toContainText(
    "1 of 1 groups support",
  );
  await page.getByLabel("Question", { exact: true }).fill("Changed");
  await expect(page.locator(".evidenceScore")).toContainText(
    "No assessed groups",
  );
});
test("account save and sign-in against isolated PostgreSQL", async ({
  page,
}) => {
  test.skip(!process.env.IHP_ACCOUNT_TEST, "Isolated test server");
  await page.route("**/api/v1/workspace/**", async (route) => {
    const url = route.request().url().replace(":8711/", ":8722/");
    await route.fulfill({ response: await route.fetch({ url }) });
  });
  const handle = "test_" + Date.now();
  await page.goto("/?projects");
  async function auth(button: string) {
    await page.getByText("Sign in or register").click();
    await page.getByLabel("Researcher handle").fill(handle);
    await page.getByLabel("Account password").fill("testing-only-password");
    await page.getByRole("button", { name: button, exact: true }).click();
    await expect(page.getByText("Signed in · " + handle)).toBeVisible();
  }
  await auth("Register");
  await page.getByLabel("Project title").fill("Isolated");
  await page.getByText("Save project").click();
  await expect(page.getByRole("status")).toContainText("PostgreSQL");
  await page.getByText("Sign out").click();
  await expect(page.getByText("Saved · 0")).toBeVisible();
  await auth("Sign in");
  await page.getByRole("button", { name: /Isolated/ }).click();
  await expect(page.getByLabel("Project title")).toHaveValue("Isolated");
});
