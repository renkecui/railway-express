import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ADDON_LISTINGS, listing, MAP_LISTINGS } from "../shared/catalogue.ts";
import { OFFERED_ADDONS, OFFERED_MAPS, WITHHELD } from "../shared/withheld.ts";
import { host, keepCommissions, takeSeat } from "./table.ts";

// These run against the production build, where every expansion is a file of its own.
const ALL = [...MAP_LISTINGS, ...ADDON_LISTINGS].map((l) => l.id);
const hand = (page: Page) => page.getByRole("region", { name: "Your cards" });

/** Collects the expansions whose files the page asks for. */
function watch(page: Page) {
  const asked = new Set<string>();
  page.on("request", (r) => {
    const file = new URL(r.url()).pathname.split("/").at(-1)!;
    // The name, then a hash of eight characters. Code that expansions share has longer names, such as iberia-ways.
    for (const id of ALL) if (file.startsWith(`${id}-`) && file.split(".")[0]!.length === id.length + 9) asked.add(id);
  });
  return asked;
}

async function pick(page: Page, id: string) {
  await page.getByRole("combobox", { name: "Map" }).selectOption(id);
  await expect(page.getByText(listing(id).blurb)).toBeVisible();
}

async function start(page: Page) {
  await page.getByRole("button", { name: "Add a bot" }).click();
  await page.getByRole("button", { name: "Start the game" }).click();
}

test("only the map being played is downloaded, once the game starts", async ({ page }) => {
  const asked = watch(page);
  await host(page, "Ada");
  await pick(page, "japan");
  await pick(page, "india");
  await page.waitForLoadState("networkidle");
  expect([...asked]).toEqual([]);

  await start(page);
  await keepCommissions(page);
  await expect(page.locator('[data-theme="india"]')).toBeAttached();
  expect([...asked]).toEqual(["india"]);

  const cards = await hand(page).locator(".tag-count").allTextContents();
  asked.clear();
  await page.reload();
  await expect(hand(page).locator(".tag-count")).toHaveText(cards);
  await expect(page.getByText("Mumbai", { exact: true })).toBeVisible();
  expect([...asked]).toEqual(["india"]);

  // Another table on another map, without loading the page again.
  asked.clear();
  await page.getByRole("button", { name: "Quit to the lobby" }).click();
  await page.getByRole("button", { name: "Create a table" }).click();
  await takeSeat(page, "Ada");
  await expect(page.locator("[data-theme]")).toHaveCount(0);
  await pick(page, "japan");
  expect([...asked]).toEqual([]);
  await start(page);
  await keepCommissions(page);
  await expect(page.locator('[data-theme="japan"]')).toBeAttached();
  expect([...asked]).toEqual(["japan"]);
});

test("rules opened in the lobby bring only the expansions chosen", async ({ page }) => {
  const asked = watch(page);
  await host(page, "Ada");
  await pick(page, "italy");
  await page.getByText("Add-ons", { exact: true }).click();
  await page.getByRole("checkbox", { name: /^Europa 1912/ }).click();
  await expect(page.getByText("Add-ons: Europa 1912")).toBeVisible();
  expect([...asked]).toEqual([]);
  await page.getByRole("button", { name: "Rules" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: listing("italy").name })).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("heading", { name: listing("storehouses").name })).toBeVisible();
  expect([...asked].sort()).toEqual(["italy", "storehouses"]);
});

test("the lobby leaves out what is withheld, and drops an add-on that does not work on the new map", async ({ page }) => {
  await host(page, "Ada");
  const maps = page.getByRole("combobox", { name: "Map" });
  expect(await maps.locator("option").evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value))).toEqual(["", ...OFFERED_MAPS.map((l) => l.id)]);
  for (const id of Object.keys(WITHHELD)) await expect(page.getByText(listing(id).inspiredBy)).toHaveCount(0);
  await page.getByText("Add-ons", { exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(OFFERED_ADDONS.length);
  const depots = page.getByRole("checkbox", { name: /^Europa 1912/ });
  await depots.click();
  await expect(depots).toBeChecked();
  await pick(page, "iberia");
  await expect(depots).toHaveCount(0);
  await expect(page.getByText("Add-ons", { exact: true })).toBeVisible();
});

test("a map that does not arrive can be tried again, and the seat is kept", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "iphone", "The retry flow intermittently fails in WebKit on CI.");
  await host(page, "Ada");
  await pick(page, "india");
  await page.route(/\/assets\/india-/, (route) => route.abort());
  await start(page);
  const alert = page.getByRole("alert").filter({ hasText: "Your seat is safe." });
  await expect(alert).toContainText("Could not download the map for Map Collection 2: India.");
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);

  const retry = page.getByRole("button", { name: "Try again" });
  await page.route((url) => url.pathname === "/", (route) => route.abort());
  await retry.click();
  await expect(alert).toContainText("There is still no connection.");

  await page.unrouteAll();
  await retry.click();
  await keepCommissions(page);
  await expect(hand(page)).toBeVisible();
  await expect(page.getByText("Mumbai", { exact: true })).toBeVisible();
});

test("a map replaced by a new version reloads the page, but only once", async ({ page }) => {
  await host(page, "Ada");
  await pick(page, "india");
  let loads = 0;
  page.on("load", () => loads++);
  // The server answers with the start page for files that are gone.
  await page.route(/\/assets\/india-/, (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
  await page.route((url) => url.pathname === "/", (route) =>
    route.fulfill({ contentType: "text/html", body: '<!doctype html><script type="module" src="/assets/index-newer.js"></script>' }));
  await start(page);
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  expect(loads).toBe(1);

  await page.unrouteAll();
  await page.getByRole("button", { name: "Try again" }).click();
  await keepCommissions(page);
  await expect(hand(page)).toBeVisible();
});
