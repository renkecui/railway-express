import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { host, join, person, signIn } from "./table.ts";

const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target).join(" | ")}`)).toEqual([]);
};

test("guests are asked to sign in to create a table, and can still join one", async ({ browser, contextOptions, page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in to create a table" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create a table" })).toHaveCount(0);
  expect((await page.request.post("/api/rooms")).status()).toBe(401);

  const problems: string[] = [];
  const ada = await person(browser, contextOptions, problems);
  const link = await host(ada, "Ada");
  await join(page, link, "Bo");
  await expect(ada.getByText("Bo", { exact: true }).first()).toBeVisible();
  expect(problems).toEqual([]);
});

test("signing in on the start page, and out on the profile page", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in as a test player" }).click();
  await expect(page.getByRole("button", { name: "Create a table" })).toBeEnabled();
  await expect(page.getByText(/^Tester /)).toBeVisible();
  await accessible(page);
  if (!isMobile) expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Your profile" }).click();
  await expect(page.getByRole("heading", { name: "Your profile" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to create a table" })).toBeVisible();
  expect((await page.request.post("/api/rooms")).status()).toBe(401);
});

test("a username is unique, and a picture is chosen from the set", async ({ browser, contextOptions, page }) => {
  const taken = `Ada ${Date.now().toString(36)}`;
  await signIn(page);
  await page.goto("/profile");
  const username = page.getByLabel("Username");
  await expect(username).toHaveValue(/^Tester /);
  await accessible(page);

  await username.fill("Ada!");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toHaveText(/Use letters and numbers/);
  await username.fill(taken);
  await page.getByTitle("Lighthouse").click();
  await expect(page.getByRole("radio", { name: "Lighthouse" })).toBeChecked();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await page.reload();
  await expect(username).toHaveValue(taken);
  await expect(page.getByRole("radio", { name: "Lighthouse" })).toBeChecked();

  const problems: string[] = [];
  const bo = await person(browser, contextOptions, problems);
  await signIn(bo);
  await bo.goto("/profile");
  await bo.getByLabel("Username").fill(taken.toUpperCase().replace(" ", "_"));
  await bo.getByRole("button", { name: "Save" }).click();
  await expect(bo.getByRole("alert")).toHaveText(`The username ${taken.toUpperCase().replace(" ", "_")} is taken. Try another.`);
  await bo.getByRole("button", { name: "Back to the start" }).click();
  await expect(bo.getByRole("button", { name: "Create a table" })).toBeEnabled();
  // The browser notes the refusal itself as an error.
  expect(problems.filter((p) => !/status of 409/.test(p))).toEqual([]);
});
