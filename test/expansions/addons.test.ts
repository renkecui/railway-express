import { expect, it } from "vitest";
import { CHART } from "../../shared/chart.ts";
import { ADDONS, HOME } from "../../shared/expansions/index.ts";
import { chartFaults, play } from "./harness.ts";

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

it("the home chart passes the chart checks", () => expect(chartFaults(CHART)).toEqual([]));

it.each(ADDONS.map((a) => a.id))("%s can be played on the home chart", { timeout: 120_000 }, (id) => {
  for (const n of range(2, 5)) for (let seed = 1; seed <= 4; seed++) play({ chart: HOME, addons: [id] }, n, seed * 31, seed > 2);
});
