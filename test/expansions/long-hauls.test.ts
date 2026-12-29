import { describe, expect, it } from "vitest";
import { ADDONS, chartOf } from "../../shared/expansions/index.ts";
import { longHauls } from "../../shared/expansions/long-hauls.ts";
import { createGame, viewFor } from "../../shared/game.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["long-hauls"] });

describe("long-hauls", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it.each([2, 3, 4, 5])("plays with every add-on on chart 'italy', %i players", (n) => {
    for (const wild of [false, true]) play({ chart: "italy", addons: ADDONS.map((a) => a.id) }, n, 5, wild);
  });

  it("adds seven tickets between far ends of the home map, plain in every other way", () => {
    const hauls = longHauls.commissions!(chartOf(on("")));
    expect(hauls).toHaveLength(7);
    for (const c of hauls) expect(c.value).toBeGreaterThanOrEqual(20);
    const s = createGame(seats(2), 5, on(""));
    expect(s.pile.length + s.players.reduce((n, p) => n + p.offer!.length, 0)).toBe(37);
    for (const p of s.players) Object.assign(p, { offer: null, commissions: [hauls[0]!.id] });
    s.phase = "over";
    expect(viewFor(s, "p0").final!.map((f) => [f.commissionPoints, f.bonuses])).toEqual(Array(2).fill([-hauls[0]!.value, []]));
    for (const l of chartOf(on("")).lanes) s.lit[l.id] = "p0";
    s.phase = "playing"; // the longest path over every route at once would take too long
    expect(viewFor(s, "p0").commissions[0]).toMatchObject({ done: true, value: hauls[0]!.value });
  });
});
