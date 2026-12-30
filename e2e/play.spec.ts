import { expect, test } from "@playwright/test";
import { host, isOver, join, keepCommissions, maybePlay, person } from "./table.ts";

// A picture of every frame is a large part of the work on a slow machine.
test.use({ trace: { mode: "retain-on-failure", screenshots: false } });

test("two friends and a bot play a whole game, then go again", async ({ browser, contextOptions }) => {
  test.setTimeout(270_000); // Usually about 20 s, but CI machines are slow.
  const problems: string[] = [];
  const ada = await person(browser, contextOptions, problems);
  const bo = await person(browser, contextOptions, problems);
  await join(bo, await host(ada, "Ada"), "Bo");
  await expect(bo.getByText("Waiting for Ada to start the game.")).toBeVisible();
  await expect(bo.getByRole("button", { name: "Start the game" })).toHaveCount(0);
  await ada.getByRole("button", { name: "Add a bot" }).click();
  await expect(ada.getByRole("listitem").filter({ hasText: "bot" })).toBeVisible();
  await ada.getByRole("button", { name: "Start the game" }).click();
  await Promise.all([keepCommissions(ada), keepCommissions(bo)]);

  const played = { lit: 0, drew: 0, waited: 0 };
  await expect(async () => {
    for (const page of [ada, bo]) if (!(await isOver(page))) played[await maybePlay(page)]++;
    expect(await isOver(ada)).toBe(1);
  }).toPass({ timeout: 240_000, intervals: [20] });
  expect(played.lit).toBeGreaterThan(5);

  const scores = (page: typeof ada) => page.getByRole("dialog").locator("tbody tr td:last-child").allTextContents();
  await expect(ada.getByRole("dialog").getByRole("table")).toBeVisible();
  await expect(bo.getByRole("dialog").getByRole("table")).toBeVisible();
  expect(await scores(ada)).toHaveLength(3);
  expect(await scores(bo)).toEqual(await scores(ada));

  await ada.getByRole("button", { name: "Play again" }).click();
  await expect(bo.getByText("Waiting for Ada to start the game.")).toBeVisible();
  expect(problems).toEqual([]);
});

test("a friend drops out, a bot fills in, and they get their seat back", async ({ browser, contextOptions }) => {
  const problems: string[] = [];
  const ada = await person(browser, contextOptions, problems);
  const bo = await person(browser, contextOptions, problems);
  const link = await host(ada, "Ada");
  await join(bo, link, "Bo");
  await ada.getByRole("button", { name: "Start the game" }).click();
  await Promise.all([keepCommissions(ada), keepCommissions(bo)]);

  await bo.goto("about:blank");
  await expect(ada.getByRole("listitem").filter({ hasText: "Bo" }).filter({ hasText: "offline" })).toBeVisible();
  // Whoever is first, the table soon stops at Bo's turn and offers the host a way on.
  const letBot = ada.getByRole("button", { name: "Let a bot play", exact: true });
  await expect(async () => {
    await maybePlay(ada);
    await expect(letBot).toBeVisible({ timeout: 500 });
  }).toPass();
  await letBot.click();
  await expect(ada).toHaveTitle(/^Your turn/);
  await expect(letBot).toBeHidden();

  await bo.goto(link);
  await expect(bo.getByRole("region", { name: "Your cards" })).toBeVisible();
  await expect(ada.getByText("offline")).toHaveCount(0);

  const stranger = await person(browser, contextOptions, problems);
  await stranger.goto(link);
  await stranger.getByLabel("Your name").fill("Cy");
  await stranger.getByRole("button", { name: "Take a seat" }).click();
  await expect(stranger.getByRole("alert")).toHaveText("This game has already started.");
  expect(problems).toEqual([]);
});

test("a cut connection recovers by itself and keeps the hand", async ({ page }) => {
  let cut = () => {};
  await page.routeWebSocket(/\/ws$/, (ws) => {
    ws.connectToServer();
    cut = () => void ws.close({ code: 4000 });
  });
  await host(page, "Ada");
  await page.getByRole("button", { name: "Add a bot" }).click();
  await page.getByRole("button", { name: "Start the game" }).click();
  await keepCommissions(page);
  await expect(page).toHaveTitle(/^Your turn/);
  const hand = page.getByRole("region", { name: "Your cards" });
  const before = await hand.locator(".tag-count").allTextContents();
  cut();
  await expect(page.getByText("Connection lost. Trying to get you back in.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Draw from the deck/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Draw from the deck/ })).toBeEnabled();
  expect(await hand.locator(".tag-count").allTextContents()).toEqual(before);

  await page.getByRole("button", { name: /^Draw from the deck/ }).click();
  await expect(hand.locator(".tag-gain").first()).toBeVisible();
  await expect(hand.getByText(/^You got /)).toHaveCount(1);
  const tag = hand.locator(".tag", { has: page.locator(".tag-gain") }).first();
  const [badge, number] = [(await tag.locator(".tag-gain").boundingBox())!, (await tag.locator(".tag-count").boundingBox())!];
  expect(badge.y + badge.height).toBeLessThanOrEqual(number.y + 1);
  await tag.screenshot({ path: test.info().outputPath("gain.png") });
});

test("the keyboard keeps its place between the two draws", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard");
  await host(page, "Ada");
  await page.getByRole("button", { name: "Add a bot" }).click();
  await page.getByRole("button", { name: "Start the game" }).click();
  await keepCommissions(page);
  await expect(page).toHaveTitle(/^Your turn/);
  const deck = page.getByRole("button", { name: /^Draw from the deck/ });
  await deck.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveTitle(/draw a second card/);
  await expect(deck).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).not.toHaveTitle(/draw a second card/);
  await expect(deck).toBeFocused();
});

test("wrong codes and links are explained", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Have a code?").fill("abc");
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page.getByRole("alert")).toContainText("six letters and numbers");
  await page.getByLabel("Have a code?").fill("zzzzz2");
  await page.getByRole("button", { name: "Join" }).click();
  await page.getByLabel("Your name").fill("Ada");
  await page.getByRole("button", { name: "Take a seat" }).click();
  await expect(page.getByRole("alert")).toHaveText("This room does not exist. Check the code.");
  await page.getByRole("button", { name: "Go to the start" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to create a table" })).toBeVisible();
  for (const path of ["/nope", "/r/nope"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "That is not a table code" })).toBeVisible();
  }
  await page.goto("/no/such/page");
  await expect(page.getByRole("heading", { name: "Nothing is charted here" })).toBeVisible();
});

test("a table is at its code, in any case, and at its older link", async ({ page }) => {
  const link = await host(page, "Ada");
  const { origin, pathname } = new URL(link);
  expect(pathname).toMatch(/^\/[A-HJ-NP-Z2-9]{6}$/);
  await expect(page).toHaveURL(link);
  const code = pathname.slice(1);
  for (const path of [`/${code.toLowerCase()}`, `/${code}/`, `/r/${code}`]) {
    await page.goto(origin + path);
    await expect(page.getByRole("heading", { name: `Table ${code}` })).toBeVisible();
    await expect(page.getByLabel("Send this link to your friends")).toHaveValue(link);
  }
});

test("quitting keeps the seat, and the start page leads back to the game", async ({ page }) => {
  const link = await host(page, "Ada");
  await page.getByRole("button", { name: "Add a bot" }).click();
  await page.getByRole("button", { name: "Start the game" }).click();
  await keepCommissions(page);
  const hand = page.getByRole("region", { name: "Your cards" }).locator(".tag-count");
  const before = await hand.allTextContents();
  await page.getByRole("button", { name: "Quit to the lobby" }).click();
  const code = link.split("/").at(-1)!;
  await page.getByRole("button", { name: `Return to table ${code}` }).click();
  await expect(page).toHaveURL(link);
  await expect(hand).toHaveText(before);
});
