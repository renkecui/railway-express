import { expect, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";

/** A new person: their own browser storage, so their own seat. Fails the test on any page error. */
export async function person(browser: Browser, options: BrowserContextOptions, problems: string[]): Promise<Page> {
  const page = await (await browser.newContext(options)).newPage();
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  return page;
}

export async function takeSeat(page: Page, name: string) {
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Take a seat" }).click();
  await expect(page.getByRole("heading", { name: /^Table / })).toBeVisible();
}

/**
 * Signs this person in with the stand-in sign-in of local development and tests, as a new test player with a
 * username of their own. Creating a table needs an account; joining one does not.
 */
export async function signIn(page: Page): Promise<string> {
  const response = await page.request.post("/api/auth/stand-in");
  expect(response.status(), "the stand-in sign-in is off: the server needs DEV_SIGN_IN=allow").toBe(200);
  return ((await response.json()) as { profile: { username: string } }).profile.username;
}

/** Signs in, creates a table and returns its invite link. */
export async function host(page: Page, name: string): Promise<string> {
  await signIn(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Create a table" }).click();
  await takeSeat(page, name);
  return page.getByLabel("Send this link to your friends").inputValue();
}

export async function join(page: Page, link: string, name: string) {
  await page.goto(link);
  await takeSeat(page, name);
}

export async function keepCommissions(page: Page) {
  const offer = page.getByRole("region", { name: /^Keep at least/ });
  const choices = offer.getByRole("checkbox");
  await choices.nth(0).check();
  if ((await choices.count()) > 2) await choices.nth(1).check();
  await offer.getByRole("button", { name: /^Keep \d/ }).click();
  await expect(offer).toBeHidden();
}

export const isOver = (page: Page) => page.getByRole("heading", { name: "The game is over", includeHidden: true }).count();

/** Does one thing if it is this player's turn: claims the longest route it can, else draws a card. */
export async function maybePlay(page: Page): Promise<"lit" | "drew" | "waited"> {
  if (!(await page.title()).startsWith("Your turn")) return "waited";
  const lanes = await page.locator(".lane-hit.is-open").evaluateAll((all) =>
    all.map((g) => ({ id: g.getAttribute("data-lane"), length: Number(/: (\d)/.exec(g.getAttribute("aria-label") ?? "")?.[1]) })));
  const longest = lanes.sort((a, b) => b.length - a.length)[0];
  if (longest) {
    await page.locator(`[data-lane="${longest.id}"]`).focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio").first().check();
    await dialog.getByRole("button", { name: "Claim this route" }).click();
    await expect(dialog).toBeHidden();
    return "lit";
  }
  // None is available while the last draw is being answered; the turn may pass on with that answer.
  const draw = page.locator('.market-actions .btn[aria-disabled="false"], .market .tag[aria-disabled="false"]');
  const blind = draw.filter({ hasText: /^Draw from the deck/ });
  const choice = (await blind.count()) ? blind : draw.first();
  if (!(await choice.count())) return "waited";
  await choice.click();
  return "drew";
}
