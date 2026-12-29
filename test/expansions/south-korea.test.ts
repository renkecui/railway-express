import { describe, expect, it } from "vitest";
import { southKorea } from "../../shared/expansions/south-korea.ts";
import { viewFor } from "../../shared/game.ts";
import { chartFaults, play } from "./harness.ts";

const voyage = { chart: "south-korea", addons: [] };

describe("south-korea", () => {
  it("has a sound chart", () => expect(chartFaults(southKorea.chart!)).toEqual([]));
  it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [3, 44]) {
      const s = play(voyage, n, seed);
      if (process.env.SHOW) console.log(n, "rounds", s.round, viewFor(s, "p0").final!.map((f) => `${f.lanes}+${f.commissionPoints}(${f.commissions.filter((c) => c.done).length}/${f.commissions.length})+${f.bonuses.map((b) => b.points)}=${f.total}`).join("  "));
      play(voyage, n, seed, true);
    }
  });
});
