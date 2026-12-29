import { expect, test } from "@playwright/test";
import { MOCKS } from "../playwright.config.ts";

// What is pressed goes to the table, which answers a moment later. Until then nothing can be pressed again, but the
// keyboard must keep its place. Each check waits for what only the answer brings, so none depends on seeing the moment
// in between.
test.skip(({ isMobile }) => isMobile, "keyboard");

test("the lobby keeps the keyboard on the map and the add-ons", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=lobby`);
  const map = page.getByRole("combobox", { name: "Map" });
  await map.focus();
  await map.selectOption("india");
  // Until the answer the drop-down shows the map the table has.
  await expect(map).toHaveValue("india");
  await expect(map).toBeFocused();

  await page.getByText(/^Add-ons/).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const first = page.getByRole("checkbox").first();
  await expect(first).toBeFocused();
  await page.keyboard.press("Space");
  await expect(first).toBeChecked();
  await expect(first).toBeFocused();
  await page.keyboard.press("Space");
  await expect(first).not.toBeChecked();
  await expect(first).toBeFocused();
});

test("the map and the add-ons look unavailable while the table is out of reach", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=lobby&status=reconnecting`);
  const map = page.getByRole("combobox", { name: "Map" });
  await expect(map).toBeDisabled();
  await page.getByText(/^Add-ons/).click();
  const first = page.getByRole("checkbox").first();
  await expect(first).toBeDisabled();
  for (const control of [map, first]) await expect(control).toHaveCSS("cursor", "not-allowed");
  await expect(map).toHaveCSS("color", "rgb(169, 195, 196)");
  await expect(first).toHaveCSS("opacity", "0.5");
  // Still focusable, and a change made now is not sent. Playwright will not choose in a drop-down it sees as unavailable.
  await map.focus();
  await map.evaluate((select: HTMLSelectElement) => {
    select.value = "india";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(map).toHaveValue("");
  await expect(map).toBeFocused();
});

test("after a choice the keyboard goes on at the next one, then at the cards", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=voyage&addons=storehouses&moves=10`);
  const choices = page.locator(".choices"), first = choices.getByRole("button").first();
  const must = page.getByRole("heading", { name: "Make a choice", exact: true });
  /** The choice to place one, which says how many depots are left beside the storehouse. */
  const place = (left: number) => page.getByRole("button", { name: new RegExp(`^Place a depot You have ${left} beside`) });
  await place(4).focus();
  for (let left = 4; left > 0; left--) {
    await page.keyboard.press("Enter");
    // Choosing where is a choice that must be made, shown in place of the cards: the first place has the focus.
    await expect(must).toBeVisible();
    await expect(first).toBeFocused();
    if (left === 4) {
      // Changing your mind is the last choice, and leads back to the one before.
      await page.getByRole("button", { name: "Not now" }).focus();
      await page.keyboard.press("Enter");
      await expect(place(4)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(must).toBeVisible();
      await expect(first).toBeFocused();
    }
    await page.keyboard.press("Enter");
    if (left > 1) await expect(place(left - 1)).toBeFocused();
  }
  // With no depot left there is no choice either, so the keyboard goes on at the top of the panel.
  await expect(choices).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Train cards" }).getByRole("button").first()).toBeFocused();
});
