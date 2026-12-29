import { describe, expect, it } from "vitest";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["storehouses"] });
type Data = { houses: Record<string, { at: string; cards: string[]; depots: string[] }> };
const housesOf = (s: GameState) => (s.twists!.storehouses as Data).houses;

function game(): GameState {
  const s = createGame(seats(3), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [] });
  s.lit["fogmere-merrow"] = "p0";
  return s;
}
const act = (s: GameState, player: string, action: Action) => { const r = applyAction(s, player, action); if (!r.ok) throw new Error(r.error); return r.state; };
const held = (s: GameState, i: number) => Object.values(s.players[i]!.hand).reduce((a, b) => a + b, 0);

describe("storehouses", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it("is built once, at a place of your own, without using the turn", () => {
    const s = game();
    const ids = viewFor(s, "p0").legal.choices.map((c) => c.id);
    expect(ids.sort()).toEqual(["storehouses/build fogmere", "storehouses/build merrow"]);
    const built = act(s, "p0", { type: "choose", id: "storehouses/build merrow" });
    expect(built.turn).toBe(0);
    expect(viewFor(built, "p0").legal.choices).toEqual([]);
  });

  it("fills when somebody draws blind: their own first, then in turn order, up to six", () => {
    let s = act(game(), "p0", { type: "choose", id: "storehouses/build merrow" });
    s = act(s, "p0", { type: "blind" });
    s = act(s, "p1", { type: "blind" });
    expect(housesOf(s).p0!.cards).toHaveLength(2);
    expect(JSON.stringify(viewFor(s, "p1"))).not.toContain('"houses"');
    housesOf(s).p2 = { at: "last", cards: [], depots: [] };
    s = act(s, "p2", { type: "blind" });
    expect(housesOf(s).p2!.cards).toHaveLength(1);
    housesOf(s).p0!.cards = Array(6).fill("coral");
    housesOf(s).p2!.cards = Array(6).fill("coral");
    s = act(s, "p0", { type: "blind" });
    expect(housesOf(s).p0!.cards).toHaveLength(6);
  });

  it("is emptied by anyone with a lane there, once each, for a depot", () => {
    const s = game();
    housesOf(s).p1 = { at: "merrow", cards: ["coral", "moon", "moon"], depots: [] };
    const before = held(s, 0);
    const after = act(s, "p0", { type: "choose", id: "storehouses/empty p1" });
    expect(held(after, 0)).toBe(before + 3);
    expect(housesOf(after).p1).toMatchObject({ cards: [], depots: ["p0"] });
    housesOf(after).p1!.cards = ["plum"];
    expect(applyAction(after, "p0", { type: "choose", id: "storehouses/empty p1" }).ok).toBe(false);
    after.phase = "over";
    expect(viewFor(after, "p0").final!.map((f) => f.bonuses.map((b) => b.points))).toEqual([[10, 4], [0, 6], [0, 6]]);
  });
});
