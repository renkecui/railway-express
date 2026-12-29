import { describe, expect, it } from "vitest";
import { LANE_POINTS } from "../../shared/expansion.ts";
import { crossings, legendaryAsia } from "../../shared/expansions/legendary-asia.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const chart = legendaryAsia.chart!;
const voyage = { chart: "legendary-asia", addons: [] };
function table(change: (s: GameState) => void = () => {}): GameState {
  const s = structuredClone(createGame(seats(2), 1, voyage));
  s.phase = "playing"; s.first = s.turn = 0;
  for (const p of s.players) { p.offer = null; p.commissions = []; p.hand.moon = 6; }
  change(s);
  return freeze(s);
}
const passes = chart.lanes.filter((l) => l.tags?.includes("pass"));
const shortPass = passes.find((l) => l.length <= 3)!;
const longPass = passes.find((l) => l.length > 3)!;

describe("Cloud Passes", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));
  it("can be played", { timeout: 60_000 }, () => { for (const n of [2, 3, 4, 5]) for (const wild of [false, true]) for (const seed of [3, 4]) play(voyage, n, seed, wild); });

  it("loses 1 train on short passes, 2 on long ones and none elsewhere", () => {
    expect(crossings(shortPass)).toBe(1);
    expect(crossings(longPass)).toBe(2);
    expect(chart.lanes.filter((l) => !l.tags).every((l) => crossings(l) === 0)).toBe(true);
  });

  it.each([shortPass, longPass])("scores 2 for every train lost on $id", (lane) => {
    const r = applyAction(table(), "p0", { type: "light", lane: lane.id, cargo: "moon" });
    if (!r.ok) throw new Error(r.error);
    const p = r.state.players[0]!;
    expect(p.lanterns).toBe(45 - lane.length - crossings(lane));
    expect(p.lanePoints).toBe(LANE_POINTS[lane.length]! + 2 * crossings(lane));
    expect(p.hand.moon).toBe(6 - lane.length);
    expect(viewFor(r.state, "p1").extras.tallies).toContainEqual({ player: "p0", label: "Lost in the mountains", value: crossings(lane) });
  });

  it("needs trains for the loss too", () => {
    const withLanterns = (n: number) => table((s) => { s.players[0]!.lanterns = n; });
    const light = { type: "light", lane: longPass.id, cargo: "moon" } as const;
    expect(applyAction(withLanterns(longPass.length + 2), "p0", light).ok).toBe(true);
    expect(applyAction(withLanterns(longPass.length + 1), "p0", light).ok).toBe(false);
  });

  it("gives 10 for the most cities connected and nothing for the longest path", () => {
    const end = (lit: Record<string, string>) => {
      const first = applyAction(table((s) => { s.lit = lit; s.lastTurns = 1; }), "p0", { type: "blind" });
      const r = first.ok ? applyAction(first.state, "p0", { type: "blind" }) : first;
      if (!r.ok) throw new Error(r.error);
      return viewFor(r.state, "p0").final!;
    };
    const ahead = end({ [shortPass.id]: "p1" });
    expect(ahead.map((f) => f.pathBonus)).toEqual([0, 0]);
    expect(ahead.map((f) => f.bonuses[0]!.points)).toEqual([0, 10]);
    // Two places each: length does not matter, and both score.
    expect(end({ [shortPass.id]: "p1", [longPass.id]: "p0" }).map((f) => f.bonuses[0]!.points)).toEqual([10, 10]);
  });
});
