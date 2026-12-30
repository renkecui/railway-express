import { describe, expect, it } from "vitest";
import { chooseAction } from "../../shared/bot.ts";
import { boardPoints, PROVINCES, provinceOf, southKorea, standings, type Data } from "../../shared/expansions/south-korea.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action, Card } from "../../shared/types.ts";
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
const NO_CARDS = { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, copper: 0, jet: 0, moon: 0 };

it("has a sound chart", () => expect(chartFaults(southKorea.chart!)).toEqual([]));
it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
  for (const seed of [3, 44]) for (const wild of [false, true]) play(VOYAGE, n, seed, wild);
});

const data = (s: GameState) => s.twists!["south-korea"] as Data;
const lane = "daegu-gyeongju"; // 4 pink, Gyeongbuk
const ways = (s: GameState, id = lane) => viewFor(s, "p0").legal.light[id]!.map((o) => [o.cargoCount, o.moonCount, o.with]);
const rich = (g: GameState) => { g.players[0]!.hand = { ...NO_CARDS, plum: 4 }; };
const claim = (s: GameState, cargo: Card = "plum", id = lane, variant?: string) => after(s, "p0", { type: "light", lane: id, cargo, ...(variant && { with: variant }) });
const choice = (s: GameState, id: string) => after(s, "p0", { type: "choose", id: `south-korea/${id}` });
const offered = (s: GameState) => viewFor(s, "p0").legal.choices.map((c) => c.id.replace("south-korea/", ""));

it("gives each of eight provinces one colour, and every coloured route a province", () => {
  for (const l of southKorea.chart!.lanes) expect(provinceOf(l) !== undefined, l.id).toBe(l.cargo !== null);
  for (const name of PROVINCES) expect(new Set(southKorea.chart!.lanes.filter((l) => provinceOf(l) === name).map((l) => l.cargo)).size).toBe(1);
  expect(PROVINCES).toHaveLength(8);
  expect(new Set(PROVINCES.map((name) => southKorea.chart!.lanes.find((l) => provinceOf(l) === name)!.cargo)).size).toBe(8);
});
it("drafts 6 tickets down to exactly 4", () => {
  const s = createGame(seats(3), 5, VOYAGE);
  expect(viewFor(s, "p0").legal.choices).toHaveLength(6);
  expect(ready(3, () => {}).players.map((p) => p.commissions.length)).toEqual([4, 4, 4]);
});
it("gives 45 trains and 44 tickets", () => {
  expect([createGame(seats(2), 5, VOYAGE).players[0]!.lanterns, southKorea.chart!.commissions.length]).toEqual([45, 44]);
});

describe("the province chart", () => {
  it("takes a train on the slot equal to the cards paid, if you like", () => {
    const s = ready(2, rich), claimed = claim(s);
    expect([claimed.turn, waitingOn(claimed), offered(claimed)]).toEqual([0, ["p0"], ["none", "aim-0", "aim-1", "aim-2", "aim-3"]]);
    const without = choice(claimed, "none");
    expect([without.turn, data(without).board.Gyeongbuk!.every((who) => who === null)]).toEqual([1, true]);
    const plain = choice(claimed, "aim-0");
    expect([plain.turn, data(plain).board.Gyeongbuk!.indexOf("p0")]).toEqual([1, 3]);
    expect(plain.players[0]!.lanterns).toBe(s.players[0]!.lanterns - 5);
  });
  it("express cards aim higher, once each", () => {
    const next = choice(claim(ready(2, rich)), "aim-3");
    expect(data(next).board.Gyeongbuk!.indexOf("p0")).toBe(6);
    expect(data(next).express.p0).toEqual([1, 2]);
  });
  it("paying more cards than needed aims higher too, up to slot 8", () => {
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, plum: 5, moon: 4 }; });
    expect(ways(s)).toEqual([
      [4, 0, undefined], [5, 0, "extra-1"], [5, 1, "extra-2"], [5, 2, "extra-3"], [5, 3, "extra-4"],
      [3, 1, undefined], [4, 1, "extra-1"], [2, 2, undefined], [3, 2, "extra-1"], [4, 2, "extra-2"],
      [1, 3, undefined], [2, 3, "extra-1"], [3, 3, "extra-2"], [4, 3, "extra-3"], [0, 4, undefined],
    ]);
    const claimed = claim(s, "plum", lane, "extra-2");
    expect([claimed.players[0]!.hand.plum, claimed.players[0]!.hand.moon, claimed.players[0]!.lanterns, claimed.players[0]!.lanePoints]).toEqual([0, 3, s.players[0]!.lanterns - 4, s.players[0]!.lanePoints + 7]);
    expect(data(choice(claimed, "aim-0")).board.Gyeongbuk!.indexOf("p0")).toBe(5);
  });
  it("sends a train to the next free slot below when its slot is taken", () => {
    const s = ready(2, (g) => { rich(g); data(g).board.Gyeongbuk![3] = data(g).board.Gyeongbuk![2] = "p1"; });
    expect(data(choice(claim(s), "aim-0")).board.Gyeongbuk!.indexOf("p0")).toBe(1);
  });
  it("lets a grey route count for a province of your choice", () => {
    const grey = southKorea.chart!.lanes.find((l) => l.cargo === null && l.length === 2)!.id;
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, coral: 2 }; });
    let next = choice(claim(s, "coral", grey), "aim-2");
    expect(offered(next)).toEqual(PROVINCES.map((name) => `line-${name}`));
    next = choice(next, "line-Jeonnam");
    expect([data(next).board.Jeonnam!.indexOf("p0"), data(next).express.p0, next.turn]).toEqual([3, [1, 3], 1]);
  });
  it("ranks by the sum of slots, then by the highest slot", () => {
    const board = ["p1", null, "p0", "p1", "p0", "p2", null, null]; // p1 1+4, p0 3+5, p2 6
    expect(standings(board).map((s) => [s.player, s.total])).toEqual([["p0", 8], ["p2", 6], ["p1", 5]]);
    expect(standings([null, "p0", "p0", null, "p1", null, null, null]).map((s) => s.player)).toEqual(["p1", "p0"]);
  });
  it("scores 10, 6, 4 and 2, one place fewer than there are players", () => {
    const board = ["p0", "p1", "p2", "p3", "p4", null, null, null];
    const points = (n: number) => ["p4", "p3", "p2", "p1", "p0"].map((p) => boardPoints(board, p, n));
    expect(points(2)).toEqual([10, 0, 0, 0, 0]);
    expect(points(3)).toEqual([10, 6, 0, 0, 0]);
    expect(points(4)).toEqual([10, 6, 4, 0, 0]);
    expect(points(5)).toEqual([10, 6, 4, 2, 0]);
  });
  it("adds up in the final score, without a longest path", () => {
    const s = ready(3, (g) => { data(g).board.Jeonnam![4] = "p0"; data(g).board.Gangwon![1] = "p0"; data(g).board.Gangwon![2] = "p1"; g.phase = "over"; });
    const mine = viewFor(s, "p0").final!.find((f) => f.player === "p0")!;
    expect([mine.bonuses, mine.pathBonus]).toEqual([[{ label: "Provinces", points: 16 }], 0]);
  });
});

describe("express cards while drawing", () => {
  const held = (s: GameState) => Object.values(s.players[0]!.hand).reduce((a, b) => a + b, 0);
  it("give more cards before the usual two, and nothing else that turn", () => {
    const s = ready(2, rich);
    let next = choice(s, "draw-3");
    expect([held(next), next.turn, data(next).express.p0]).toEqual([7, 0, [1, 2]]);
    expect(viewFor(next, "p0").legal).toMatchObject({ light: {}, choices: [], commissions: false });
    next = after(after(next, "p0", { type: "blind" }), "p0", { type: "blind" });
    expect([held(next), next.turn, data(next).drawing, next.pile]).toEqual([9, 1, null, s.pile]);
  });
  it("give more tickets", () => {
    let s = choice(ready(2, () => {}), "tickets-2");
    expect([s.turn, waitingOn(s), viewFor(s, "p0").offer!.min]).toEqual([0, ["p0"], 1]);
    expect(viewFor(s, "p0").offer!.commissions).toHaveLength(5);
    s = after(s, "p0", { type: "keep", commissions: [viewFor(s, "p0").offer!.commissions[0]!.id] });
    expect(s.turn).toBe(1);
  });
});
