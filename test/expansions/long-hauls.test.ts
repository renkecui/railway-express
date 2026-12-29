import { describe, expect, it } from "vitest";
import { chartOf } from "../../shared/expansions/index.ts";
import { longHauls } from "../../shared/expansions/long-hauls.ts";
import { createGame, viewFor } from "../../shared/game.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["long-hauls"] });

describe("long-hauls", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it("pays 5 more when joined and costs the plain value when not", () => {
    const chart = chartOf(on(""));
    const haul = longHauls.commissions!(chart)[0]!;
    const s = createGame(seats(2), 5, on(""));
    for (const p of s.players) Object.assign(p, { offer: null, commissions: [haul.id] });
    for (const l of chart.lanes) s.lit[l.id] = "p0";
    expect(viewFor(s, "p1").extras.status).toContain("5 more");
    expect(viewFor(s, "p0").extras.status).toBe(null);
    s.phase = "over";
    expect(viewFor({ ...s, lit: {} }, "p0").final!.map((f) => f.commissionPoints)).toEqual([-haul.value, -haul.value]);
    // Joined through a chain of lanes; the search for the longest path cannot take the whole chart.
    s.lit = {};
    let here = haul.from;
    const path = (at: string, seen: string[]): string[] | null => {
      if (at === haul.to) return [];
      for (const l of chart.lanes) {
        const next = l.from === at ? l.to : l.to === at ? l.from : null;
        if (!next || seen.includes(next)) continue;
        const rest = path(next, [...seen, next]);
        if (rest) return [l.id, ...rest];
      }
      return null;
    };
    for (const id of path(here, [here])!) s.lit[id] = "p0";
    here = haul.to;
    expect(viewFor(s, "p0").final!.map((f) => f.commissionPoints)).toEqual([haul.value + 5, -haul.value]);
  });
});
