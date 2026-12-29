import { expect, it } from "vitest";
import { CHART } from "../../shared/chart.ts";
import { HOME } from "../../shared/catalogue.ts";
import { ADDONS } from "../../shared/expansions/index.ts";
import { chartFaults, play } from "./harness.ts";

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

/** The home map keeps the real cities where they are, so it need not meet the spacing asked of our own maps. */
const SPACING = /landmarks; want|apart; want|too near the edge|too short on the map/;

it("the home chart passes the chart checks that do not concern spacing", () => {
  expect(chartFaults(CHART).filter((fault) => !SPACING.test(fault))).toEqual([]);
  expect([CHART.islands.length, CHART.lanes.length, CHART.commissions.length]).toEqual([36, 100, 30]);
});

it.each(ADDONS.map((a) => a.id))("%s can be played on the home chart", { timeout: 120_000 }, (id) => {
  for (const n of range(2, 5)) for (let seed = 1; seed <= 4; seed++) play({ chart: HOME, addons: [id] }, n, seed * 31, seed > 2);
});
