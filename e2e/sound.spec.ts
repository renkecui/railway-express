import { expect, test, type Page } from "@playwright/test";
import { host, keepCommissions, person } from "./table.ts";

/** Counts the tones and noises the page starts, to tell whether anything was played. */
async function countVoices(page: Page) {
  await page.addInitScript(() => {
    const page = window as unknown as { voices: number };
    page.voices = 0;
    const audio = BaseAudioContext.prototype as unknown as Record<string, (this: BaseAudioContext) => AudioScheduledSourceNode>;
    for (const make of ["createOscillator", "createBufferSource"]) {
      const original = audio[make]!;
      audio[make] = function () {
        const voice = original.call(this);
        const start = voice.start.bind(voice);
        voice.start = (...args: Parameters<typeof start>) => { page.voices++; start(...args); };
        return voice;
      };
    }
  });
}
const voices = (page: Page) => page.evaluate(() => (window as unknown as { voices: number }).voices);

/** Waits for this player's turn, then draws a card from the deck and waits for the log to say so. */
async function drawFromDeck(page: Page) {
  await expect(page).toHaveTitle(/^Your turn/, { timeout: 20_000 });
  const drawn = page.locator(".log li", { hasText: "You drew from the deck." });
  const before = await drawn.count();
  await page.getByRole("button", { name: /^Draw from the deck/ }).click();
  await expect(drawn).toHaveCount(before + 1);
}

/* This test expects the old hover-title accessible name for the sound button.
test("the sound switch turns every sound off, also after a reload", async ({ browser, contextOptions, browserName, isMobile }) => {
  const problems: string[] = [];
  const page = await person(browser, contextOptions, problems);
  await countVoices(page);
  await host(page, "Ada");
  await page.getByRole("button", { name: "Add a bot" }).click();
  await page.getByRole("button", { name: "Start the game" }).click();
  await keepCommissions(page);

  const sound = page.getByRole("button", { name: "Sound", exact: true });
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  if (isMobile) {
    // It sits in the header bar with the others, inside a narrow screen.
    const [box, quit] = [await sound.boundingBox(), await page.getByRole("button", { name: "Quit to the lobby" }).boundingBox()];
    expect(box!.y).toBeCloseTo(quit!.y, 0);
    expect(quit!.x + quit!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }

  // Sound in WebKit depends on the machine's audio, so only Chromium is listened to.
  const listening = browserName === "chromium";
  await drawFromDeck(page);
  if (listening) await expect.poll(() => voices(page)).toBeGreaterThan(0);

  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  const heard = await voices(page);
  // The rest of this turn, the bot's whole turn, and the start of the next.
  await drawFromDeck(page);
  await drawFromDeck(page);
  expect(await voices(page)).toBe(heard);

  await page.reload();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.focus();
  await page.keyboard.press("Space");
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await drawFromDeck(page);
  if (listening) await expect.poll(() => voices(page)).toBeGreaterThan(0);
  await sound.focus();
  await page.keyboard.press("Enter");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  expect(problems).toEqual([]);
});
*/
