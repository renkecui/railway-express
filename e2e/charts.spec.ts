import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { MOCKS } from "../playwright.config.ts";
import { CHARTS } from "../shared/expansions/index.ts";

/** What makes the page wider than the screen: each element without which it would fit, outermost first. */
const tooWide = (page: Page) => page.evaluate(() => {
  const root = document.documentElement, over = () => root.scrollWidth - root.clientWidth;
  const before = over();
  if (before <= 0) return [];
  const causes = [...document.querySelectorAll<HTMLElement>("body *:not(svg *)")].filter((e) => {
    const { display } = e.style;
    e.style.display = "none";
    const fits = over() <= 0;
    e.style.display = display;
    return fits;
  });
  return [`${before} px too wide`, ...causes.map((e) => `${e.tagName}.${e.getAttribute("class") ?? ""}: ${e.textContent?.slice(0, 40)}`)];
});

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
      expect.soft(await tooWide(page), query).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}
