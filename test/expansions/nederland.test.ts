import { describe, expect, it } from "vitest";
import { nederland } from "../../shared/expansions/nederland.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = nederland.chart!;
const voyage = { chart: "nederland", addons: [] };
interface Data { tokens: Record<string, number>; loans: Record<string, number> }
const dataOf = (s: GameState) => s.twists!.nederland as Data;
const second = chart.lanes.find((l) => l.side === 1 && l.length >= 2)!;
const first = chart.lanes.find((l) => l.side === -1 && l.from === second.from && l.to === second.to)!;
const toll = Math.min(4, second.length);

function table(n: number): GameState {
  const s = createGame(seats(n), 3, voyage);
  s.phase = "playing"; s.turn = s.first = 0;
  for (const p of s.players) { p.offer = null; p.commissions = []; p.hand = { plum: 6, pearl: 6, azure: 6, amber: 6, copper: 6, jet: 6, coral: 6, kelp: 6, moon: 0 }; }
  return s;
}
const light = (s: GameState, lane: typeof first) => {
  const result = applyAction(s, `p${s.turn}`, { type: "light", lane: lane.id, cargo: lane.cargo ?? "coral" });
  if (!result.ok) throw new Error(result.error);
  return result.state;
};
const bonuses = (tokens: number[], loans: number[]) => {
  const s = table(tokens.length);
  s.phase = "over";
  s.twists!.nederland = { tokens: Object.fromEntries(tokens.map((n, i) => [`p${i}`, n])), loans: Object.fromEntries(loans.map((n, i) => [`p${i}`, n])) };
  return viewFor(s, "p0").final!.map((f) => f.bonuses.reduce((sum, b) => sum + b.points, 0));
};

describe("nederland", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));
  it("has mostly double routes, 40 trains and 44 tickets", () => {
    const pairs = chart.lanes.filter((l) => l.side === 1).length;
    expect(pairs).toBeGreaterThan((chart.lanes.length - pairs) / 2);
    expect([nederland.tuning!.lanterns, chart.commissions.length]).toEqual([40, 44]);
  });
  it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [1, 2]) for (const wild of [false, true]) play(voyage, n, seed, wild);
  });

  it.each([2, 4])("pays the bank first, then the owner of the twin, with %i players", (n) => {
    let s = light(table(n), first);
    expect(dataOf(s).tokens).toMatchObject({ p0: 30 - toll, p1: 30 });
    s = light(s, second);
    expect(dataOf(s).tokens).toMatchObject({ p0: 30, p1: 30 - toll });
  });
  it("lends the whole toll to a player who is short", () => {
    let s = light(table(4), first);
    dataOf(s).tokens.p1 = toll - 1;
    s = light(s, second);
    expect(dataOf(s)).toMatchObject({ tokens: { p0: 30, p1: toll - 1 }, loans: { p1: 1 } });
  });
  it("shows only your own tokens until the end", () => {
    const s = table(3);
    expect(viewFor(s, "p1").extras.tallies.map((t) => t.player)).toEqual(["p1"]);
    s.phase = "over";
    expect(viewFor(s, "p1").extras.tallies).toHaveLength(3);
  });
  it("scores the published bonuses, less 5 for each loan, and no longest path", () => {
    expect(bonuses([9, 7, 5, 3, 1], [0, 0, 0, 0, 0])).toEqual([55, 35, 20, 10, 0]);
    expect(bonuses([1, 9, 3, 9], [0, 0, 1, 0])).toEqual([20, 55, -5, 55]);
    expect(bonuses([2, 5, 3], [0, 0, 0])).toEqual([0, 55, 35]);
    expect(bonuses([2, 5], [0, 2])).toEqual([35, -10]);
    const s = light(table(4), first);
    s.phase = "over";
    expect(viewFor(s, "p0").final![0]!.pathBonus).toBe(0);
  });
});
