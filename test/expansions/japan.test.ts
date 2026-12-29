import { describe, expect, it } from "vitest";
import { japan } from "../../shared/expansions/japan.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { LANE_POINTS } from "../../shared/chart.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = japan.chart!;
const voyage = { chart: "japan", addons: [] };
const express = chart.lanes.filter((l) => l.tags?.includes("express"));
const data = (s: GameState) => s.twists!.japan as { track: Record<string, number>; built: string[] };
const track = (s: GameState) => data(s).track;
const ranks = (values: number[]) => {
  const s = createGame(seats(values.length), 7, voyage);
  s.twists!.japan = { built: [], track: Object.fromEntries(values.map((v, i) => [`p${i}`, v])) };
  return viewFor({ ...s, phase: "over" }, "p0").final!.map((f) => f.bonuses[0]!.points);
};

/** p0 to move, rich in locomotives. */
function playing(): GameState {
  let s = createGame(seats(2), 7, voyage);
  for (const p of s.players) s = (applyAction(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 2) }) as { state: GameState }).state;
  s.turn = 0;
  s.players[0]!.hand.moon = 10;
  return s;
}
function claim(s: GameState, lane: string): GameState {
  const r = applyAction(s, "p0", { type: "light", lane, cargo: "moon" });
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe("Japan", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));

  it("has a connected express network of grey routes, more than there are express trains", () => {
    expect(express.length).toBeGreaterThan(16);
    expect(express.every((l) => l.side === undefined && l.cargo === null)).toBe(true);
    const reached = new Set([express[0]!.from]);
    for (let n = -1; n !== reached.size;) {
      n = reached.size;
      for (const l of express) if (reached.has(l.from) || reached.has(l.to)) reached.add(l.from).add(l.to);
    }
    expect(reached).toEqual(new Set(express.flatMap((l) => [l.from, l.to])));
  });

  it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [3, 8]) { play(voyage, n, seed); play(voyage, n, seed, true); }
  });

  it("shares an express route, for no points and no trains", () => {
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
    const rival = chart.commissions.find((c) => [c.from, c.to].every((e) => express.some((l) => l.from === e || l.to === e)))!;
    for (const l of express) s.lit[l.id] = "p0";
    data(s).built = express.map((l) => l.id);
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

  it("deals 4 tickets of 54 and 20 trains", () => {
    const s = createGame(seats(2), 7, voyage);
    expect(viewFor(s, "p0").offer).toMatchObject({ min: 2 });
    expect(viewFor(s, "p0").offer!.commissions).toHaveLength(4);
    expect(s.players[0]!.lanterns).toBe(20);
    expect(chart.commissions).toHaveLength(54);
  });

  it("makes express routes ordinary once 16 are built", () => {
    let s = playing();
    for (const l of express.slice(0, 16)) { s.lit[l.id] = "p1"; data(s).built.push(l.id); }
    const lane = express[16]!;
    s = claim(s, lane.id);
    expect(s.players[0]).toMatchObject({ lanterns: 20 - lane.length, lanePoints: LANE_POINTS[lane.length] });
    expect(track(s).p0).toBe(0);
    expect(viewFor(s, "p1").shared).not.toContain(lane.id);
    expect(viewFor(s, "p1").extras.marks).toMatchObject([{ at: lane.id, owner: "p0" }]);
  });

  it("starts the last turns only when trains and express trains are both nearly gone", () => {
    const plain = chart.lanes.find((l) => l.length === 1 && !l.tags)!;
    const after = (built: number, trains: number) => {
      const s = playing();
      for (const l of express.slice(0, built)) { s.lit[l.id] = "p1"; data(s).built.push(l.id); }
      s.players[0]!.lanterns = trains + 1;
      return claim(s, plain.id).lastTurns;
    };
    expect(after(13, 2)).toBeNull();
    expect(after(14, 3)).toBeNull();
    expect(after(14, 2)).toBe(2);
  });

  it("starts them when the express trains go last, whoever is short of trains", () => {
    const s = playing();
    for (const l of express.slice(0, 13)) { s.lit[l.id] = "p1"; data(s).built.push(l.id); }
    s.players[1]!.lanterns = 0;
    expect(claim(s, express[13]!.id).lastTurns).toBe(2);
  });

  it("has no bonus for the longest path", () => {
    const s = createGame(seats(2), 7, voyage);
    s.lit[chart.lanes[0]!.id] = "p0";
    expect(viewFor({ ...s, phase: "over" }, "p0").final![0]!.pathBonus).toBe(0);
  });
});
