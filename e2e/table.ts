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

/** Creates a table and returns its invite link. */
export async function host(page: Page, name: string): Promise<string> {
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

/** Takes one turn if it is this player's: claims the first route offered, else draws a card. */
export async function maybePlay(page: Page): Promise<"lit" | "drew" | "waited"> {
  if (!(await page.title()).startsWith("Your turn")) return "waited";
  const lane = page.locator(".lane-hit.is-open").first();
  if (await lane.count()) {
    await lane.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio").first().check();
    await dialog.getByRole("button", { name: "Claim this route" }).click();
    await expect(dialog).toBeHidden();
    return "lit";
  }
  const blind = page.getByRole("button", { name: /^Draw from the deck/ });
  if (await blind.isEnabled()) await blind.click();
  else await page.locator(".market button:enabled").first().click();
  return "drew";
}
