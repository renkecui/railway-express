import { describe, expect, it } from "vitest";
import { chooseAction } from "../../shared/bot.ts";
import { boardPoints, PROVINCES, provinceOf, southKorea, standings, type Data } from "../../shared/expansions/south-korea.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const VOYAGE = { chart: "south-korea", addons: [] as string[] };

/** The game past its setup, with the bot answering for everyone, then changed by hand. */
function ready(n: number, change: (s: GameState) => void, voyage = VOYAGE): GameState {
  let s = createGame(seats(n), 5, voyage);
  while (s.phase === "setup") {
    const player = waitingOn(s)[0]!;
    s = after(s, player, chooseAction(viewFor(s, player)));
  }
  s = structuredClone(s);
  s.first = s.turn = 0;
  change(s);
  return freeze(s);
}
function after(s: GameState, player: string, action: Action): GameState {
  const result = applyAction(s, player, action);
  if (!result.ok) throw new Error(result.error);
  return freeze(result.state);
}
const NO_CARDS = { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0 };

it("has a sound chart", () => expect(chartFaults(southKorea.chart!)).toEqual([]));
it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
  for (const seed of [3, 44]) for (const wild of [false, true]) play(VOYAGE, n, seed, wild);
});

const data = (s: GameState) => s.twists!["south-korea"] as Data;
const lane = "daegu-gyeongju"; // 4 plum, Gyeongbuk
const ways = (s: GameState) => viewFor(s, "p0").legal.light[lane]!.map((o) => o.with);
const rich = (g: GameState) => { g.players[0]!.hand = { ...NO_CARDS, plum: 4 }; };

it("gives every province one cargo, and every lane with a cargo a province", () => {
  for (const l of southKorea.chart!.lanes) expect(provinceOf(l) !== undefined, l.id).toBe(l.cargo !== null);
  for (const name of PROVINCES) expect(new Set(southKorea.chart!.lanes.filter((l) => provinceOf(l) === name).map((l) => l.cargo)).size).toBe(1);
  expect(new Set(PROVINCES.map((name) => southKorea.chart!.lanes.find((l) => provinceOf(l) === name)!.cargo)).size).toBe(PROVINCES.length);
});
it("drafts 6 commissions down to exactly 4", () => {
  const s = createGame(seats(3), 5, VOYAGE);
  expect(viewFor(s, "p0").legal.choices).toHaveLength(6);
  expect(ready(3, () => {}).players.map((p) => p.commissions.length)).toEqual([4, 4, 4]);
});

describe("boards", () => {
  it("take a lantern on the step equal to the length, if you like", () => {
    const s = ready(2, rich);
    expect(ways(s)).toEqual([undefined, "step", "step-express-1", "step-express-2", "step-express-3"]);
    const without = after(s, "p0", { type: "light", lane, cargo: "plum" });
    expect(data(without).board.Gyeongbuk!.every((who) => who === null)).toBe(true);
    const plain = after(s, "p0", { type: "light", lane, cargo: "plum", with: "step" });
    expect(data(plain).board.Gyeongbuk!.indexOf("p0")).toBe(3);
    expect(plain.players[0]!.lanterns).toBe(s.players[0]!.lanterns - 5);
  });
  it("express cards aim higher, once each", () => {
    const next = after(ready(2, rich), "p0", { type: "light", lane, cargo: "plum", with: "step-express-3" });
    expect(data(next).board.Gyeongbuk!.indexOf("p0")).toBe(6);
    expect(data(next).express.p0).toEqual([1, 2]);
  });
  it("a taken step sends the lantern to the next free one below", () => {
    const s = ready(2, (g) => { rich(g); data(g).board.Gyeongbuk![3] = data(g).board.Gyeongbuk![2] = "p1"; });
    const next = after(s, "p0", { type: "light", lane, cargo: "plum", with: "step" });
    expect(data(next).board.Gyeongbuk!.indexOf("p0")).toBe(1);
  });
  it("an open lane counts for a province of your choice", () => {
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, coral: 2 }; });
    let next = after(s, "p0", { type: "light", lane: "pohang-gyeongju", cargo: "coral" });
    expect([next.turn, waitingOn(next)]).toEqual([0, ["p0"]]);
    const none = after(next, "p0", { type: "choose", id: "south-korea/none" });
    expect([none.turn, none.players[0]!.lanterns]).toEqual([1, s.players[0]!.lanterns - 2]);
    next = after(next, "p0", { type: "choose", id: "south-korea/aim-2" });
    next = after(next, "p0", { type: "choose", id: "south-korea/board-Jeolla" });
    expect([data(next).board.Jeolla!.indexOf("p0"), data(next).express.p0, next.turn]).toEqual([3, [1, 3], 1]);
  });
  it("rank by the sum of steps, then by the highest step", () => {
    const board = ["p1", null, "p0", "p1", "p0", "p2", null, null]; // p1 1+4, p0 3+5, p2 6
    expect(standings(board).map((s) => [s.player, s.total])).toEqual([["p0", 8], ["p2", 6], ["p1", 5]]);
    expect(standings([null, "p0", "p0", null, "p1", null, null, null]).map((s) => s.player)).toEqual(["p1", "p0"]);
  });
  it("score 10, 6, 4 and 2, one place fewer than there are players", () => {
    const board = ["p0", "p1", "p2", "p3", "p4", null, null, null];
    const points = (n: number) => ["p4", "p3", "p2", "p1", "p0"].map((p) => boardPoints(board, p, n));
    expect(points(2)).toEqual([10, 0, 0, 0, 0]);
    expect(points(3)).toEqual([10, 6, 0, 0, 0]);
    expect(points(4)).toEqual([10, 6, 4, 0, 0]);
    expect(points(5)).toEqual([10, 6, 4, 2, 0]);
  });
  it("add up in the final score, without a longest path", () => {
    const s = ready(3, (g) => { data(g).board.Jeolla![4] = "p0"; data(g).board.Gangwon![1] = "p0"; data(g).board.Gangwon![2] = "p1"; g.phase = "over"; });
    const mine = viewFor(s, "p0").final!.find((f) => f.player === "p0")!;
    expect([mine.bonuses, mine.pathBonus]).toEqual([[{ label: "Provinces", points: 16 }], 0]);
  });
});

describe("express cards while drawing", () => {
  it("give more cards, once a turn, and no lane after that", () => {
    const s = ready(2, rich);
    let next = after(s, "p0", { type: "choose", id: "south-korea/draw-3" });
    const held = Object.values(next.players[0]!.hand).reduce((a, b) => a + b, 0);
    expect([held, next.turn, data(next).express.p0]).toEqual([7, 0, [1, 2]]);
    expect(viewFor(next, "p0").legal).toMatchObject({ light: {}, choices: [] });
    next = after(next, "p0", { type: "blind" });
    expect([next.turn, data(next).drawing]).toEqual([1, false]);
  });
  it("give more commissions", () => {
    let s = after(ready(2, () => {}), "p0", { type: "choose", id: "south-korea/commissions-2" });
    expect(viewFor(s, "p0").offer).toMatchObject({ min: 1 });
    expect(viewFor(s, "p0").offer!.commissions).toHaveLength(5);
    s = after(s, "p0", { type: "keep", commissions: [viewFor(s, "p0").offer!.commissions[0]!.id] });
    expect(s.turn).toBe(1);
  });
});
