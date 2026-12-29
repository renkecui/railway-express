import { describe, expect, it } from "vitest";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["storm-dice"] });
type Data = { casts: Record<string, { dice: string[]; fresh: boolean }>; deciding: string | null };
const dataOf = (s: GameState) => s.twists!["storm-dice"] as Data;

function game(): GameState {
  const s = createGame(seats(2), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [], hand: { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0 } });
  return s;
}
const act = (s: GameState, player: string, action: Action) => { const r = applyAction(s, player, action); if (!r.ok) throw new Error(r.error); return r.state; };
const choose = (s: GameState, id: string) => act(s, "p0", { type: "choose", id: `storm-dice/${id}` });

describe("storm-dice", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it("is a whole turn: cast, cast the blanks again once, wait", () => {
    let s = choose(game(), "cast");
    expect(s.turn).toBe(0);
    expect(viewFor(s, "p0").legal.must).toBe(true);
    dataOf(s).casts.p0!.dice = ["two", "blank", "moon", "blank", "one"];
    s = choose(s, "blanks");
    const { dice } = dataOf(s).casts.p0!;
    expect([dice[0], dice[2], dice[4]]).toEqual(["two", "moon", "one"]);
    expect(s.turn).toBe(1);
    expect(viewFor(s, "p1").extras.tallies[0]!.player).toBe("p0");
  });

  it("lights a lane without cards on the next turn, then the dice are gone", () => {
    let s = choose(choose(game(), "cast"), "keep");
    dataOf(s).casts.p0!.dice = ["two", "blank", "moon", "blank", "one"];
    s = act(s, "p1", { type: "blind" });
    s.round = 2;
    const { light } = viewFor(s, "p0").legal;
    expect(light["coldharbour-rushlight"]).toMatchObject([{ with: "dice", cargoCount: 0, moonCount: 0 }]); // 3 flames less 2
    expect(light["kestrel-merrow"]).toBeUndefined(); // 2 pearl: the moon does not count
    expect(light["fogmere-merrow"]).toBeDefined(); // 2 of any cargo: it does
    const lit = act(s, "p0", { type: "light", lane: "fogmere-merrow", cargo: "moon", with: "dice" });
    expect(lit.players[0]).toMatchObject({ lanterns: 28, lanePoints: 2 });
    expect(dataOf(lit).casts.p0).toBeUndefined();
    const wasted = act(s, "p0", { type: "blind" });
    expect(dataOf(wasted).casts.p0).toBeUndefined();
  });

  it("is not offered in the last turns", () => {
    const s = game();
    s.players[1]!.lanterns = 2;
    expect(viewFor(s, "p0").legal.choices).toEqual([]);
  });
});
