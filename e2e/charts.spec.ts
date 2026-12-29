import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { MOCKS } from "../playwright.config.ts";
import { MAP_LISTINGS } from "../shared/catalogue.ts";

/** Every map brings its own colours and type, so each is checked in the middle of a game. */
for (const { id, players } of MAP_LISTINGS) {
  test(`${id} is readable and fits`, async ({ page, isMobile }) => {
    test.skip(isMobile && id !== "nederland", "one map is enough to check the narrow layout");
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
    await page.goto(`${MOCKS}/?mock=voyage&chart=${id}&moves=60&players=${players.max}`);
    await expect(page.locator(`[data-theme="${id}"]`)).toBeAttached();
    await expect(page.getByRole("region", { name: "Your cards" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.flatMap((v) => v.nodes.slice(0, 6).map((n) => `${v.id}: ${n.target} ${n.any[0]?.message ?? ""}`))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}
