import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { MOCKS } from "../playwright.config.ts";
import { MAP_LISTINGS } from "../shared/catalogue.ts";
import { OFFERED_MAPS } from "../shared/withheld.ts";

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
    expect(await tooWide(page)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test("the lobby fits with every map picked", async ({ page }) => {
  for (const { id } of [...OFFERED_MAPS, { id: "" }]) {
    await page.goto(`${MOCKS}/?mock=lobby&chart=${id}`);
    await expect(page.getByRole("combobox", { name: "Map" })).toHaveValue(id);
    expect.soft(await tooWide(page), id).toEqual([]);
  }
});

test("the selected lobby preview shows the home map and follows map changes on desktop and mobile", async ({ page, isMobile }) => {
  await page.goto(`${MOCKS}/?mock=lobby`);
  const preview = page.locator(".shore-map-preview.is-selected .chart");
  const chart = preview.locator("svg");
  await expect(chart).toHaveAttribute("aria-label", "Map of North America");
  const board = await preview.boundingBox();
  const panel = await page.locator(".shore-panel").boundingBox();
  expect(board).not.toBeNull();
  expect(panel).not.toBeNull();
  expect(Math.abs((await chart.boundingBox())!.width - board!.width)).toBeLessThanOrEqual(1);
  if (isMobile) {
    expect(board!.y).toBeLessThan(panel!.y);
    expect(board!.width).toBeGreaterThan(300);
  } else {
    expect(board!.x).toBeGreaterThanOrEqual(panel!.x + panel!.width - 1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(0);
  }

  await page.getByRole("combobox", { name: "Map" }).selectOption("nederland");
  await expect(chart).toHaveAttribute("aria-label", "Map of Bridges of Nederland");
  await page.getByRole("combobox", { name: "Map" }).selectOption("");
  await expect(chart).toHaveAttribute("aria-label", "Map of North America");
  expect(await tooWide(page)).toEqual([]);
});

/** Contrast between an element's own text and background, as WCAG counts it. */
const contrast = (el: Element) => {
  const { color, backgroundColor } = getComputedStyle(el);
  const light = (css: string) => {
    const [r, g, b, alpha = 1] = css.match(/[\d.]+/g)!.map(Number) as [number, number, number, number?];
    if (alpha < 1) throw new Error(`${css} is see-through`);
    const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const [low, high] = [light(color), light(backgroundColor)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

for (const { id, players } of [{ id: "", players: { max: 5 } }, ...MAP_LISTINGS]) {
  test(`${id || "the home map"} keeps the offline message and the +1 readable`, async ({ page }, info) => {
    await page.goto(`${MOCKS}/?mock=voyage&chart=${id}&moves=60&players=${players.max}&until=absent`);
    if (id) await expect(page.locator(`[data-theme="${id}"]`)).toBeAttached();
    const message = page.locator(".absent");
    await expect(message).toContainText("is offline and it is their turn");
    expect.soft(await message.evaluate(contrast), "offline message").toBeGreaterThanOrEqual(4.5);
    // The badge shows only for a moment after a draw, so one is put on every card here.
    await page.locator(".hand .tag").evaluateAll((all) => all.forEach((tag) => tag.insertAdjacentHTML("beforeend", '<span class="tag-gain">+1</span>')));
    expect.soft(await page.locator(".tag-gain").first().evaluate(contrast), "+1").toBeGreaterThanOrEqual(4.5);
    await page.screenshot({ path: info.outputPath("texts.png") });
  });
}
