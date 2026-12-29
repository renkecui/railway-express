/** The checks every chart must pass, shared by the charts-N test files so that they run side by side. */
import { describe, expect, it } from "vitest";
import { seatsFor } from "../../shared/catalogue.ts";
import { ADDONS, CHARTS } from "../../shared/expansions/index.ts";
import { chartFaults, play } from "./harness.ts";

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
const PARTS = 4;

export function checkCharts(part: number) {
  describe.each(CHARTS.filter((_, i) => i % PARTS === part).map((e) => [e.id, e] as const))("%s", (id, expansion) => {
    it("has a sound chart", () => expect(chartFaults(expansion.chart!)).toEqual([]));
    it("can be played by bots and at random", { timeout: 120_000 }, () => {
      const voyage = { chart: id, addons: [] };
      const { min, max } = seatsFor(voyage);
      for (const n of range(min, max)) for (let seed = 1; seed <= 4; seed++) play(voyage, n, seed * 97, seed > 2);
    });
    it("can be played with every add-on at once", { timeout: 120_000 }, () => {
      const voyage = { chart: id, addons: ADDONS.map((a) => a.id) };
      const { min, max } = seatsFor(voyage);
      for (const n of new Set([min, max])) play(voyage, n, 11, true);
    });
  });
}
