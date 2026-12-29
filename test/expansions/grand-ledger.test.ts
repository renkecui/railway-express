import { describe, expect, it } from "vitest";
import { wayLength } from "../../shared/charting.ts";
import { HOME } from "../../shared/catalogue.ts";
import { CHARTS, chartOf } from "../../shared/expansions/index.ts";
import { grandLedger } from "../../shared/expansions/grand-ledger.ts";
import { pairOf, pairsOf } from "../../shared/expansions/grand-ledger-kit.ts";
import { longHauls } from "../../shared/expansions/long-hauls.ts";
import { mysteryPassengers } from "../../shared/expansions/mystery-passengers.ts";
import { applyAction, createGame, viewFor } from "../../shared/game.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["grand-ledger"] });

describe("grand-ledger", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it.each([HOME, ...CHARTS.map((c) => c.id)])("adds sound tickets on chart '%s'", (id) => {
    const chart = chartOf({ chart: id, addons: [] });
    const extra = grandLedger.commissions!(chart), hauls = longHauls.commissions!(chart), short = mysteryPassengers.commissions!(chart);
    expect(extra.length).toBeGreaterThanOrEqual(20);
    expect(hauls.length).toBeGreaterThanOrEqual(6);
    expect(short.length).toBeGreaterThanOrEqual(3);
    const known = pairsOf(chart), all = [...extra, ...hauls, ...short];
    const ends = new Set(chart.islands.filter((i) => i.deadEnd).map((i) => i.id));
    expect(new Set(all.map((c) => pairOf(c.from, c.to))).size).toBe(all.length);
    expect(new Set([...chart.commissions, ...all].map((c) => c.id)).size).toBe(chart.commissions.length + all.length);
    for (const c of all) {
      expect(known.has(pairOf(c.from, c.to))).toBe(false);
      expect(c.value).toBe(wayLength(chart.lanes, c.from, c.to, ends));
    }
    for (const c of extra) expect(c.value >= 3 && c.value <= 20).toBe(true);
  });

  it("deals 5 and keeps 3, then draws 4 and keeps 1", () => {
    const s = createGame(seats(3), 5, on(""));
    expect(s.players.map((p) => p.offer!.length)).toEqual([5, 5, 5]);
    expect(viewFor(s, "p0").offer!.min).toBe(3);
    expect(s.pile).toHaveLength(30 + 35 - 15);
    s.phase = "playing";
    s.first = s.turn = 0;
    for (const p of s.players) Object.assign(p, { offer: null, commissions: [] });
    const drawn = applyAction(s, "p0", { type: "commissions" });
    expect(drawn.ok && viewFor(drawn.state, "p0").offer).toMatchObject({ min: 1, commissions: { length: 4 } });
  });

  it("deals no tickets on a chart that deals none", () => {
    for (const id of ["iberia", "south-korea"]) expect(createGame(seats(2), 5, on(id)).players.every((p) => !p.offer)).toBe(true);
  });

  it("gives 15 for the most completed tickets, to everyone level", () => {
    const s = createGame(seats(3), 5, on(""));
    s.phase = "over";
    for (const p of s.players) Object.assign(p, { offer: null, commissions: ["seattle>newyork"] });
    const points = () => viewFor(s, "p0").final!.map((f) => f.bonuses[0]!.points);
    expect(points()).toEqual([0, 0, 0]);
    for (const l of ["denver-santafe", "santafe-elpaso"]) s.lit[l] = "p0";
    for (const l of ["chicago-pittsburgh", "newyork-pittsburgh", "raleigh-atlanta", "newyork-washington", "washington-raleigh"]) s.lit[l] = "p1";
    s.players[0]!.commissions.push("denver>elpaso");
    expect(points()).toEqual([15, 0, 0]);
    s.players[1]!.commissions.push("newyork>atlanta");
    expect(points()).toEqual([15, 15, 0]);
  });
});
