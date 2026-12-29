import { describe, expect, it } from "vitest";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { play, seats } from "./harness.ts";

const act = (s: GameState, player: string, action: Action) => { const r = applyAction(s, player, action); if (!r.ok) throw new Error(r.error); return r.state; };
const NONE = { plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0, moon: 0 };
const SIX = { plum: 6, pearl: 6, azure: 6, amber: 6, copper: 6, jet: 6, coral: 6, kelp: 6 };

const on = (chart: string) => ({ chart, addons: ["storm-dice"] });
interface Data {
  tokens: Record<string, { single: number; double: number }>;
  roll: { dice: string[]; step: string; full: string[]; tickets: string[]; picks: number } | null;
}
const dataOf = (s: GameState) => s.twists["storm-dice"] as Data;

/** p0 is to move, without cards or tickets, and has rolled these dice for good. */
function game(dice?: string[], tokens = { single: 0, double: 0 }): GameState {
  const s = createGame(seats(4), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [], hand: { ...NONE } });
  dataOf(s).tokens.p0 = { ...tokens };
  if (dice) dataOf(s).roll = { dice, step: "set", full: (["single", "double"] as const).filter((k) => tokens[k] === 3), tickets: [], picks: 0 };
  return s;
}
const choose = (s: GameState, id: string) => act(s, "p0", { type: "choose", id: `storm-dice/${id}` });
const claim = (s: GameState, lane: string) => act(s, "p0", { type: "light", lane, cargo: "moon", with: "dice" });
const ids = (s: GameState) => viewFor(s, "p0").legal.choices.map((c) => c.id.replace("storm-dice/", ""));

describe("storm-dice", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it("deals no cards", () => {
    expect(createGame(seats(3), 5, on("")).players.map((p) => Object.values(p.hand).reduce((a, b) => a + b, 0))).toEqual([0, 0, 0]);
  });

  it("rolls five dice and rolls some of them again once, always keeping wild ones", () => {
    let s = choose(game(), "roll");
    expect(s.turn).toBe(0);
    expect(dataOf(s).roll!.dice).toHaveLength(5);
    dataOf(s).roll!.dice = ["single", "double", "ticket", "wild", "single"];
    expect(viewFor(s, "p0").legal).toMatchObject({ must: true, take: [], light: {} });
    expect(ids(s)).toHaveLength(8);
    s = choose(s, "keep single");
    const { dice, step } = dataOf(s).roll!;
    expect([dice[0], dice[3], dice[4], step]).toEqual(["single", "wild", "single", "set"]);
    expect(ids(s).some((id) => id === "roll" || id.startsWith("keep"))).toBe(false);
  });

  it("claims single routes with single dice and double routes with double dice, whatever the colour", () => {
    const s = game(["single", "single", "double", "wild", "ticket"]);
    const { light } = viewFor(s, "p0").legal;
    expect(light["santafe-oklahoma"]).toMatchObject([{ with: "dice", cargoCount: 0, moonCount: 0 }]); // 3 blue, single
    expect(light["helena-denver"]).toMatchObject([{ label: "3 dice and 1 single token" }]); // 4: two dice left buy a token at once
    expect(light["seattle-helena"]).toBeUndefined(); // 6
    expect(light["boston-newyork"]).toBeDefined(); // 2, double
    expect(light["sanfrancisco-losangeles"]).toMatchObject([{ label: "2 dice and 1 double token" }]); // 3
    expect(light["denver-kansascity"]).toBeUndefined(); // 4, double: 2 dice and one token bought
    const after = claim(s, "helena-denver");
    expect(after.players[0]).toMatchObject({ lanterns: 41, lanePoints: 7, hand: NONE });
    expect(after.turn).toBe(1);
    expect(dataOf(after)).toMatchObject({ roll: null, tokens: { p0: { single: 0, double: 0 } } });
  });

  it("buys a token with every two unused dice, and spends tokens held", () => {
    let s = claim(game(["double", "double", "single", "single", "ticket"], { single: 0, double: 2 }), "denver-kansascity"); // 4, double
    expect(dataOf(s)).toMatchObject({ tokens: { p0: { double: 0 } }, roll: { step: "storing", picks: 1 } });
    expect(s.turn).toBe(0);
    s = choose(s, "take single");
    expect(dataOf(s)).toMatchObject({ tokens: { p0: { single: 1, double: 0 } }, roll: null });
    expect(s.turn).toBe(1);
  });

  it("holds three tokens of a kind at most, and none are gained of a kind that was full", () => {
    let s = choose(game(["single", "single", "double", "double", "ticket"], { single: 3, double: 2 }), "tokens");
    expect(ids(s)).toEqual(["take double", "drop single", "done"]);
    s = choose(s, "take double");
    expect(ids(s)).toEqual(["drop single", "drop double", "done"]);
    s = choose(choose(s, "drop single"), "done");
    expect(dataOf(s).tokens.p0).toEqual({ single: 2, double: 3 });
    expect(s.turn).toBe(1);
    // Three held and two dice make five; a sixth cannot be bought.
    const full = game(["single", "single", "double", "double", "ticket"], { single: 3, double: 0 });
    expect(viewFor(full, "p0").legal.light["helena-omaha"]).toBeDefined(); // 5
    expect(viewFor(full, "p0").legal.light["helena-duluth"]).toBeUndefined(); // 6
  });

  it("draws a ticket for each ticket die or wild one, and each may be kept or put back", () => {
    let s = game(["ticket", "wild", "double", "double", "single"]);
    const [first, second] = s.pile;
    const size = s.pile.length;
    expect(ids(s).filter((id) => id.startsWith("draw"))).toEqual(["draw 1", "draw 2"]);
    s = choose(choose(choose(s, "draw 2"), "return"), "accept");
    expect(s.players[0]!.commissions).toEqual([second]);
    expect(s.pile).toHaveLength(size - 1);
    expect(s.pile.at(-1)).toBe(first);
    expect(dataOf(s).roll).toMatchObject({ step: "storing", picks: 1 });
  });

  it("puts the dice away if the turn is used for cards", () => {
    let s = game(["single", "single", "double", "wild", "ticket"]);
    s = act(act(s, "p0", { type: "blind" }), "p0", { type: "blind" });
    expect(s.turn).toBe(1);
    expect(dataOf(s).roll).toBeNull();
  });
});
