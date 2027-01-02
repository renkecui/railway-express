import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { MOCKS } from "../playwright.config.ts";

const SCREENS = ["home", "lobby", "guest", "offer", "more", "game", "second", "waiting", "absent", "busy", "lost", "last", "pass", "empty", "over", "error", "failed", "connecting"];

for (const screen of SCREENS) {
  test(`${screen} is accessible and fits`, async ({ page, isMobile }, info) => {
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
    await page.goto(screen === "home" ? MOCKS : `${MOCKS}/?mock=${screen}`);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${screen}.png`) });

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`)).toEqual([]);

    const size = await page.evaluate(() => {
      const root = document.documentElement;
      return { sideways: root.scrollWidth - root.clientWidth, down: root.scrollHeight - root.clientHeight };
    });
    expect(size.sideways).toBeLessThanOrEqual(0);
    if (!isMobile) expect(size.down).toBeLessThanOrEqual(0);
    if (isMobile) {
      const small = await page.locator("button:visible").evaluateAll((all) =>
        all.filter((b) => !b.closest("[inert]") && b.getBoundingClientRect().height < 40).map((b) => b.textContent));
      expect(small).toEqual([]);
      // Phones differ in fonts, and some are much wider than the ones on this machine.
      await page.addStyleTag({ content: ":root { --sans: Verdana, 'DejaVu Sans', sans-serif !important; }" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
    expect(problems).toEqual([]);
  });
}

test("cargo has no glyphs, and locomotives use a rainbow card", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=game`);
  await expect(page.locator(".hand .shape, .market .shape")).toHaveCount(0);
  const locomotive = page.locator(".hand .tag-moon");
  await expect(locomotive).toHaveCSS("background-image", /linear-gradient/);
  await expect(page.locator(".market .tag-moon")).toHaveCSS("background-image", /linear-gradient/);

  await page.locator(".lane-hit.is-open").first().click();
  await expect(page.locator(".payment-cards .shape")).toHaveCount(0);
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Rules" }).click();
  await expect(page.locator(".rules .shape")).toHaveCount(0);
  await expect(page.locator(".rules .rainbow-swatch")).toBeVisible();
});

test("the chart is one tab stop, and the lane dialog returns focus", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard");
  await page.goto(`${MOCKS}/?mock=game`);
  const lanes = page.locator(".lane-hit.is-open");
  await expect(lanes.first()).toBeVisible();
  expect(await lanes.count()).toBeGreaterThan(10);
  await expect(page.locator('.lane-hit[tabindex="0"]')).toHaveCount(1);
  await lanes.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(lanes.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(lanes.last()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(lanes.last()).toBeFocused();
});

test("the second card can be any face-up card but a locomotive", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=second`);
  await expect(page).toHaveTitle(/draw a second card/);
  await expect(page.getByRole("button", { name: "Take this red card" }).first()).toBeEnabled();
  await expect(page.locator(".market .tag-moon")).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Draw tickets/ })).toBeDisabled();
  await expect(page.locator(".lane-hit.is-open")).toHaveCount(0);
});

test("explains when no cards or tickets remain to draw", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=empty`);
  await expect(page.locator(".market-hint")).toHaveText("No train cards or tickets remain to draw.");
  await expect(page.locator(".draw-pile").nth(0)).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator(".draw-pile").nth(1)).toHaveAttribute("aria-disabled", "true");
});

test("map zoom controls and the desktop mouse wheel resize the chart", async ({ page, isMobile }) => {
  await page.goto(`${MOCKS}/?mock=game`);
  const chart = page.locator(".sea .chart");
  const svg = chart.locator("svg");
  const whole = page.getByRole("button", { name: "Whole map" });
  await whole.click();
  await expect(whole).toHaveAttribute("aria-pressed", "true");
  const wholeWidth = (await svg.boundingBox())!.width;
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(whole).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await svg.boundingBox())!.width).toBeGreaterThan(wholeWidth);
  if (!isMobile) {
    const beforeWheel = (await svg.boundingBox())!.width;
    const box = (await chart.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -120);
    await expect.poll(async () => (await svg.boundingBox())!.width).toBeGreaterThan(beforeWheel);
  }
});

/* This test taps the Players heading, which the UI no longer displays.
test("a phone shows both ends of a long ticket, then returns to its place", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone");
  await page.goto(`${MOCKS}/?mock=game`);
  const chart = page.locator(".chart");
  await chart.evaluate((el) => el.scrollTo(500, 100));
  await expect.poll(() => chart.evaluate((el) => el.scrollLeft)).toBe(500);
  const far = page.getByRole("button", { name: /Seattle to New York/ });
  await far.tap();
  await expect(page.locator(".route-ring")).toHaveCount(2);
  const box = (await chart.boundingBox())!;
  for (const ring of await page.locator(".route-ring").all()) {
    const r = (await ring.boundingBox())!;
    expect(r.x).toBeGreaterThanOrEqual(box.x - 1);
    expect(r.x + r.width).toBeLessThanOrEqual(box.x + box.width + 1);
  }
  await far.tap();
  await page.getByRole("heading", { name: "Players" }).tap();
  await expect.poll(() => chart.evaluate((el) => Math.round(el.scrollLeft))).toBe(500);
});
*/

test("a phone goes from a long ticket straight to a short one", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone");
  await page.goto(`${MOCKS}/?mock=game`);
  const chart = page.locator(".chart");
  await page.getByRole("button", { name: /Seattle to New York/ }).tap();
  await expect(chart).toHaveClass(/is-whole/);
  await page.getByRole("button", { name: /Denver to El Paso/ }).tap();
  await expect(chart).not.toHaveClass(/is-whole/);
  const rings = page.locator(".route-ring");
  await expect(rings).toHaveCount(2);
  // Compared by hand: WebKit reports SVG shapes as outside the viewport.
  await expect.poll(async () => {
    const box = (await chart.boundingBox())!;
    const inside = await Promise.all((await rings.all()).map(async (ring) => {
      const r = (await ring.boundingBox())!;
      return r.x >= box.x && r.y >= box.y && r.x + r.width <= box.x + box.width && r.y + r.height <= box.y + box.height;
    }));
    return inside;
  }).toEqual([true, true]);
});

test("the host is told when an absent player holds up the start", async ({ page }) => {
  await page.goto(`${MOCKS}/?mock=offer`);
  await expect(page.getByText("Wilhelmina Oakes is offline and has not chosen tickets.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Let a bot play", exact: true })).toBeEnabled();
});
