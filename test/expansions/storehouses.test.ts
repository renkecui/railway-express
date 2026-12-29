import { describe, expect, it } from "vitest";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { play, seats } from "./harness.ts";

const act = (s: GameState, player: string, action: Action) => { const r = applyAction(s, player, action); if (!r.ok) throw new Error(r.error); return r.state; };
const NONE = { plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0, moon: 0 };
const SIX = { plum: 6, pearl: 6, azure: 6, amber: 6, copper: 6, jet: 6, coral: 6, kelp: 6 };

const on = (chart: string) => ({ chart, addons: ["storehouses"] });
interface Data { stock: Record<string, string[]>; spare: Record<string, number>; depots: Record<string, string>; opening: string[]; now: unknown }
const dataOf = (s: GameState) => s.twists.storehouses as Data;

/** p0 is to move. p1 has a depot in Denver and 3 cards stored, p0 one in Helena and 1 card. */
function game(): GameState {
  const s = createGame(seats(3), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [], hand: { ...SIX, moon: 0 } });
  Object.assign(dataOf(s), {
    opening: [], depots: { helena: "p0", denver: "p1", miami: "p2" }, spare: { p0: 4, p1: 4, p2: 4 },
    stock: { p0: ["jet"], p1: ["moon", "coral", "coral"], p2: [] },
  });
  return s;
}
const choose = (s: GameState, player: string, id: string) => act(s, player, { type: "choose", id: `storehouses/${id}` });
const offered = (s: GameState, player: string) => viewFor(s, player).legal.choices.map((c) => c.id.replace("storehouses/", ""));

describe("storehouses", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it("starts with one depot each on the map, the last player first and going backwards", () => {
    let s = createGame(seats(3), 4, on(""));
    const first = s.turn;
    for (const p of s.players) s = act(s, p.id, { type: "keep", commissions: p.offer! });
    for (const by of [1, 2, 3]) {
      const player = `p${(first + 3 - by) % 3}`;
      expect(waitingOn(s)).toEqual([player]);
      expect(offered(s, player)).toHaveLength(37 - by); // one depot to a place
      s = choose(s, player, offered(s, player)[0]!);
    }
    expect(s.phase).toBe("playing");
    expect(dataOf(s).spare).toEqual({ p0: 4, p1: 4, p2: 4 });
  });

  it("stores one unseen card, in any storehouse, whenever somebody draws", () => {
    let s = game();
    const deck = s.deck.length;
    s = act(act(s, "p0", { type: "blind" }), "p0", { type: "take", card: s.market.find((c) => c !== "moon")! });
    expect(s.turn).toBe(0);
    expect(offered(s, "p0")).toEqual(["store p0", "store p1", "store p2"]);
    expect(JSON.stringify(viewFor(s, "p0").extras)).not.toContain("\"card\"");
    s = choose(s, "p0", "store p2");
    expect(dataOf(s).stock.p2).toHaveLength(1);
    expect(s.deck).toHaveLength(deck - 3);
    expect(s.turn).toBe(1);
  });

  it("offers the owner's cards for a depot when a route reaches one, at both ends", () => {
    let s = act(game(), "p0", { type: "light", lane: "helena-denver", cargo: "kelp" });
    expect(s.turn).toBe(0);
    expect(offered(s, "p0")).toEqual(["empty p0", "empty p1", "leave"]);
    s = choose(s, "p0", "empty p1");
    expect(s.players[0]!.hand).toMatchObject({ moon: 1, coral: 8, kelp: 2 });
    expect(dataOf(s)).toMatchObject({ stock: { p1: [], p0: ["jet"] }, spare: { p0: 3, p1: 4 }, depots: { denver: "p1" } });
    expect(offered(s, "p0")).toEqual(["empty p0", "leave"]);
    s = choose(s, "p0", "leave");
    expect(s.turn).toBe(1);
  });

  it("costs a depot beside the storehouse: without one nothing is offered", () => {
    const s = game();
    dataOf(s).spare.p0 = 0;
    const after = act(s, "p0", { type: "light", lane: "helena-denver", cargo: "kelp" });
    expect(after.turn).toBe(1);
    expect(dataOf(after).stock.p1).toHaveLength(3);
  });

  it("lets a depot be placed at any place without one, without using the turn", () => {
    let s = choose(game(), "p0", "place");
    expect(offered(s, "p0")).not.toContain("at denver");
    s = choose(s, "p0", "at boston");
    expect(dataOf(s)).toMatchObject({ depots: { boston: "p0" }, spare: { p0: 3 } });
    expect(s.turn).toBe(0);
    expect(viewFor(s, "p2").extras.marks).toContainEqual(expect.objectContaining({ at: "boston", text: "D1", owner: "p0" }));
  });

  it("empties the storehouses if the deck runs out and somebody has no depots", () => {
    const s = game();
    dataOf(s).spare.p2 = 0;
    s.deck = ["jet", "jet"];
    s.discards = [];
    const after = act(act(s, "p0", { type: "blind" }), "p0", { type: "blind" });
    expect(after.turn).toBe(1);
    expect(dataOf(after).stock).toEqual({ p0: [], p1: [], p2: [] });
    expect(after.discards).toHaveLength(4);
  });

  it("pays 10 for the most unused depots, to everyone level", () => {
    const s = game();
    dataOf(s).spare = { p0: 3, p1: 3, p2: 1 };
    s.phase = "over";
    expect(viewFor(s, "p0").final!.map((f) => f.bonuses[0]!.points)).toEqual([10, 10, 0]);
  });
});
