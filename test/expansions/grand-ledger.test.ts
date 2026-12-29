import { describe, expect, it } from "vitest";
import { wayLength } from "../../shared/charting.ts";
import { CHARTS, chartOf, HOME } from "../../shared/expansions/index.ts";
import { grandLedger } from "../../shared/expansions/grand-ledger.ts";
import { pairOf, pairsOf } from "../../shared/expansions/grand-ledger-kit.ts";
import { longHauls } from "../../shared/expansions/long-hauls.ts";
import { createGame, viewFor } from "../../shared/game.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["grand-ledger"] });

describe("grand-ledger", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it.each([HOME, ...CHARTS.map((c) => c.id)])("adds sound commissions on chart '%s'", (id) => {
    const chart = chartOf({ chart: id, addons: [] });
    const extra = grandLedger.commissions!(chart), hauls = longHauls.commissions!(chart);
    expect(extra.length).toBeGreaterThanOrEqual(20);
    expect(hauls.length).toBeGreaterThanOrEqual(6);
    const known = pairsOf(chart), all = [...extra, ...hauls];
    expect(new Set(all.map((c) => pairOf(c.from, c.to))).size).toBe(all.length);
    expect(new Set([...chart.commissions, ...all].map((c) => c.id)).size).toBe(chart.commissions.length + all.length);
    for (const c of all) {
      expect(known.has(pairOf(c.from, c.to))).toBe(false);
      expect(c.value).toBe(wayLength(chart.lanes, c.from, c.to));
    }
    for (const c of extra) expect(c.value >= 3 && c.value <= 20).toBe(true);
  });

  it("gives 15 for the most completed commissions, to everyone level", () => {
    const s = createGame(seats(3), 5, on(""));
    s.phase = "over";
    for (const p of s.players) Object.assign(p, { offer: null, commissions: ["wrenhaven>nettle"] });
    const points = () => viewFor(s, "p0").final!.map((f) => f.bonuses[0]!.points);
    expect(points()).toEqual([0, 0, 0]);
    for (const l of ["fogmere-kestrel", "fogmere-brack"]) s.lit[l] = "p0";
    for (const l of ["cinder-thistlay", "thistlay-gannet"]) s.lit[l] = "p1";
    s.players[0]!.commissions.push("kestrel>brack");
    expect(points()).toEqual([15, 0, 0]);
    s.players[1]!.commissions.push("cinder>gannet");
    expect(points()).toEqual([15, 15, 0]);
  });
});
