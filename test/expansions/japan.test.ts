import { describe, expect, it } from "vitest";
import { japan } from "../../shared/expansions/japan.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = japan.chart!;
const voyage = { chart: "japan", addons: [] };
const express = chart.lanes.filter((l) => l.tags?.includes("express"));
const track = (s: GameState) => (s.twists!.japan as { track: Record<string, number> }).track;
const ranks = (values: number[]) => {
  const s = createGame(seats(values.length), 7, voyage);
  s.twists!.japan = { track: Object.fromEntries(values.map((v, i) => [`p${i}`, v])) };
  return viewFor({ ...s, phase: "over" }, "p0").final!.map((f) => f.bonuses[0]!.points);
};

describe("Japan", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));

  it("has one unbroken express line without twins", () => {
    expect(express).toHaveLength(14);
    expect(express.every((l) => l.side === undefined)).toBe(true);
    const ends = express.flatMap((l) => [l.from, l.to]);
    expect(ends.filter((e) => ends.filter((o) => o === e).length === 1).sort()).toEqual(["hakodate", "kagoshima"]);
  });

  it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [3, 8]) { play(voyage, n, seed); play(voyage, n, seed, true); }
  });

  it("shares an express lane, for no points and no lanterns", () => {
    let s = createGame(seats(3), 7, voyage);
    for (const p of s.players) s = (applyAction(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 2) }) as { state: GameState }).state;
    const lane = express.find((l) => l.length >= 2)!;
    s.turn = 0;
    s.players[0]!.hand.moon = 10;
    const r = applyAction(s, "p0", { type: "light", lane: lane.id, cargo: "moon" });
    if (!r.ok) throw new Error(r.error);
    s = r.state;
    expect(s.players[0]).toMatchObject({ lanterns: 20, lanePoints: 0 });
    expect(s.players[0]!.hand.moon).toBe(10 - lane.length);
    expect(track(s)).toEqual({ p0: lane.length, p1: 0, p2: 0 });
    const view = viewFor(s, "p1");
    expect(view.shared).toEqual([lane.id]);
    expect(view.extras.marks).toContainEqual(expect.objectContaining({ at: lane.id }));
    const rival = chart.commissions.find((c) => [c.from, c.to].every((e) => express.some((l) => l.from === e || l.to === e)))!;
    for (const l of express) s.lit[l.id] = "p0";
    s.players[1]!.commissions = [rival.id];
    expect(viewFor(s, "p1").commissions[0]).toMatchObject({ done: true });
  });

  it("ranks the express track by the published table", () => {
    expect(ranks([9, 7, 5, 3, 1])).toEqual([25, 15, 5, -5, -10]);
    expect(ranks([1, 9, 4, 6])).toEqual([-10, 20, 0, 10]);
    expect(ranks([5, 3, 1])).toEqual([15, 5, -10]);
    expect(ranks([2, 3])).toEqual([-10, 10]);
    expect(ranks([5, 5, 3])).toEqual([15, 15, -10]);
    expect(ranks([4, 0, 0])).toEqual([15, -20, -20]);
  });

  it("has no bonus for the longest path", () => {
    const s = createGame(seats(2), 7, voyage);
    s.lit[chart.lanes[0]!.id] = "p0";
    expect(viewFor({ ...s, phase: "over" }, "p0").final![0]!.pathBonus).toBe(0);
  });
});
