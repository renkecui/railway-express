import { expect, test, type Locator } from "@playwright/test";
import { MOCKS } from "../playwright.config.ts";

// What is pressed goes to the table, which answers a moment later. Until then nothing can be pressed again, but the
// keyboard must keep its place.
test.skip(({ isMobile }) => isMobile, "keyboard");

/** The table took it and answered: the control was unavailable for a moment, and can be used again. */
async function answered(control: Locator) {
  await expect(control).toBeDisabled();
  await expect(control).toBeEnabled();
}

test("the lobby keeps the keyboard on the map and the add-ons", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=lobby`);
  const map = page.getByRole("combobox", { name: "Map" });
  await map.focus();
  await map.selectOption("india");
  await answered(map);
  await expect(map).toHaveValue("india");
  await expect(map).toBeFocused();

  await page.getByText(/^Add-ons/).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const first = page.getByRole("checkbox").first();
  await expect(first).toBeFocused();
  await page.keyboard.press("Space");
  await answered(first);
  await expect(first).toBeChecked();
  await expect(first).toBeFocused();
  await page.keyboard.press("Space");
  await answered(first);
  await expect(first).not.toBeChecked();
  await expect(first).toBeFocused();
});

test("after a choice the keyboard goes on at the next one, then at the cards", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=voyage&addons=storehouses&moves=10`);
  const choices = page.locator(".choices"), waiting = page.locator('.choice:is(:disabled, [aria-disabled="true"])');
  /** Presses Enter on what has the focus, and waits for the answer. */
  const enter = async () => {
    await page.keyboard.press("Enter");
    await expect(waiting.first()).toBeAttached();
    await expect(waiting).toHaveCount(0);
  };
  const place = page.getByRole("button", { name: /^Place a depot/ }), first = choices.getByRole("button").first();
  await place.focus();
  for (let left = 4; left > 0; left--) {
    await enter();
    // Choosing where is a choice that must be made, shown in place of the cards: the first place has the focus.
    await expect(page.getByRole("heading", { name: "Make a choice", exact: true })).toBeVisible();
    await expect(first).toBeFocused();
    if (left === 4) {
      // Changing your mind is the last choice, and leads back to the one before.
      await page.getByRole("button", { name: "Not now" }).focus();
      await enter();
      await expect(place).toBeFocused();
      await enter();
      await expect(first).toBeFocused();
    }
    await enter();
    await expect(page.getByRole("region", { name: "Train cards" })).toBeVisible();
    if (left > 1) await expect(place).toBeFocused();
  }
  // With no depot left there is no choice either, so the keyboard goes on at the top of the panel.
  await expect(choices).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Train cards" }).getByRole("button").first()).toBeFocused();
});
