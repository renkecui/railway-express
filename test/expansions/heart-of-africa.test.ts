import { describe, expect, it } from "vitest";
import { LANE_POINTS } from "../../shared/expansion.ts";
import { heartOfAfrica } from "../../shared/expansions/heart-of-africa.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action, Card } from "../../shared/types.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = heartOfAfrica.chart!;
const voyage = { chart: "heart-of-africa", addons: [] };
const none = { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0 };
type Held = Record<string, number>;
interface Data { second: string | null; held: Record<string, Held>; open: string[]; deck: string[]; used: string[] }
const dataOf = (s: GameState) => s.twists!["heart-of-africa"] as Data;
const short = chart.lanes.find((l) => l.cargo === "amber" && !l.shoal && l.length <= 3)!;
const long = chart.lanes.find((l) => l.cargo && !l.shoal && l.length >= 4)!;

function table(hand: Partial<Record<Card, number>>, terrain: string, mine: number, theirs: number): GameState {
  const s = createGame(seats(2), 3, voyage);
  s.phase = "playing"; s.turn = s.first = 0;
  for (const p of s.players) { p.offer = null; p.commissions = []; }
  s.players[0]!.hand = { ...none, ...hand };
  const zero = { savanna: 0, forest: 0, mountain: 0 };
  dataOf(s).held = { p0: { ...zero, [terrain]: mine }, p1: { ...zero, [terrain]: theirs } };
  return s;
}
const act = (s: GameState, action: Action) => {
  const result = applyAction(s, "p0", action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
};
const doubled = (s: GameState, lane: string) => viewFor(s, "p0").legal.light[lane]?.filter((o) => o.with === "terrain") ?? [];

describe("heart of africa", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));
  it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [1, 2]) for (const wild of [false, true]) play(voyage, n, seed, wild);
  });

  it("doubles a short lane for 1 terrain card", () => {
    const s = act(table({ amber: short.length }, "savanna", 2, 2), { type: "light", lane: short.id, cargo: "amber", with: "terrain" });
    expect(s.players[0]!.lanePoints).toBe(2 * LANE_POINTS[short.length]!);
    expect(dataOf(s).held.p0!.savanna).toBe(1);
  });
  it("doubles a long lane for 2", () => {
    const terrain = long.tags![0]!, cargo = long.cargo!;
    const s = act(table({ [cargo]: long.length }, terrain, 2, 0), { type: "light", lane: long.id, cargo, with: "terrain" });
    expect(s.players[0]!.lanePoints).toBe(2 * LANE_POINTS[long.length]!);
    expect(dataOf(s).held.p0![terrain]).toBe(0);
    expect(doubled(table({ [cargo]: long.length }, terrain, 1, 0), long.id)).toEqual([]);
  });
  it("needs as many cards as every rival, moonlight included", () => {
    expect(doubled(table({ amber: short.length }, "savanna", 1, 2), short.id)).toEqual([]);
    const s = act(table({ amber: short.length, moon: 1 }, "savanna", 1, 2), { type: "light", lane: short.id, cargo: "amber", with: "terrain" });
    expect(s.players[0]!.hand.moon).toBe(0);
    expect(dataOf(s).held.p0!.savanna).toBe(1);
    expect(s.players[0]!.lanePoints).toBe(2 * LANE_POINTS[short.length]!);
  });
  it("counts lanes of any one cargo as mountain", () => {
    for (const l of chart.lanes) if (!l.cargo) expect(l.tags).toEqual(["mountain"]);
  });
  it("draws two cards, the first of them terrain", () => {
    const count = (s: GameState) => Object.values(dataOf(s).held.p0!).reduce((a, b) => a + b, 0);
    const cards = (s: GameState) => Object.values(s.players[0]!.hand).reduce((a, b) => a + b, 0);
    const one = act(table({}, "forest", 0, 0), { type: "choose", id: `heart-of-africa/${dataOf(table({}, "forest", 0, 0)).open[0]}` });
    expect([count(one), one.turn, viewFor(one, "p0").legal.must, dataOf(one).open.length]).toEqual([1, 0, true, 2]);
    const two = act(one, { type: "choose", id: "heart-of-africa/deck" });
    expect([count(two), cards(two), two.turn]).toEqual([2, 0, 1]);
    const mixed = act(one, { type: "choose", id: "heart-of-africa/cargo" });
    expect([count(mixed), cards(mixed), mixed.turn]).toEqual([1, 1, 1]);
  });
  it("scores 10 for the most commissions and nothing for the longest path", () => {
    const s = table({}, "forest", 0, 0);
    s.players[0]!.commissions = [chart.commissions[0]!.id];
    // Just enough lanes to join every place: finding the longest path through all of them at once would take for ever.
    const joined = new Set([chart.islands[0]!.id]);
    for (let lane; (lane = chart.lanes.find((l) => joined.has(l.from) !== joined.has(l.to)));) {
      s.lit[lane.id] = "p0";
      joined.add(lane.from).add(lane.to);
    }
    s.phase = "over";
    const [a, b] = viewFor(s, "p0").final!;
    expect(a).toMatchObject({ pathBonus: 0, bonuses: [{ label: "Most commissions", points: 10 }] });
    expect(b!.bonuses[0]!.points).toBe(0);
  });
});
