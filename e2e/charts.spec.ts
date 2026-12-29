import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { MOCKS } from "../playwright.config.ts";
import { CHARTS } from "../shared/expansions/index.ts";

/** Every chart brings its own colours and type, so each is checked in the lobby and in the middle of a game. */
for (const { id, players } of CHARTS) {
  test(`${id} is readable and fits`, async ({ page, isMobile }) => {
    test.skip(isMobile && id !== "nederland", "one chart is enough to check the narrow layout");
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
    for (const query of [`mock=lobby&chart=${id}`, `mock=voyage&chart=${id}&moves=60&players=${players.max}`]) {
      await page.goto(`${MOCKS}/?${query}`);
      await expect(page.locator(`[data-theme="${id}"]`).first()).toBeAttached();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect.soft(violations.flatMap((v) => v.nodes.slice(0, 6).map((n) => `${v.id}: ${n.target} ${n.any[0]?.message ?? ""}`)), query).toEqual([]);
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect.soft(sideways, query).toBeLessThanOrEqual(0);
    }
    expect(problems).toEqual([]);
  });
}
