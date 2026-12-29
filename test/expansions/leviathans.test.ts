import { describe, expect, it } from "vitest";
import { ADDONS } from "../../shared/expansions/index.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { play, seats } from "./harness.ts";

const act = (s: GameState, player: string, action: Action) => { const r = applyAction(s, player, action); if (!r.ok) throw new Error(r.error); return r.state; };
const NONE = { plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0, moon: 0 };
const SIX = { plum: 6, pearl: 6, azure: 6, amber: 6, copper: 6, jet: 6, coral: 6, kelp: 6 };

const on = (chart: string) => ({ chart, addons: ["leviathans"] });
interface Data {
  at: Record<string, string>; cards: Record<string, Record<string, number>>;
  fresh: Record<string, { player: string; turns: number }>; opening: unknown[];
}
const dataOf = (s: GameState) => s.twists.leviathans as Data;

function game(): GameState {
  const s = createGame(seats(3), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [], hand: { ...SIX, moon: 4 } });
  Object.assign(dataOf(s), { at: { gulper: "denver", marrow: "miami" }, opening: [] });
  return s;
}
const choose = (s: GameState, player: string, id: string) => act(s, player, { type: "choose", id: `leviathans/${id}` });
const offered = (s: GameState, player: string) => viewFor(s, player).legal.choices.map((c) => c.id.replace("leviathans/", ""));
const draw = (s: GameState, player: string) => act(act(s, player, { type: "blind" }), player, { type: "blind" });

describe("leviathans", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it.each([2, 3, 4, 5])("plays with every add-on on chart 'france', %i players", (n) => {
    for (const wild of [false, true]) play({ chart: "france", addons: ADDONS.map((a) => a.id) }, n, 5, wild);
  });

  it("is placed by the last player, then the one before, once the tickets are chosen", () => {
    let s = createGame(seats(4), 4, on(""));
    const first = s.turn;
    for (const p of s.players) s = act(s, p.id, { type: "keep", commissions: p.offer! });
    const last = `p${(first + 3) % 4}`, before = `p${(first + 2) % 4}`;
    expect(waitingOn(s)).toEqual([last]);
    expect(offered(s, last)).toHaveLength(36);
    s = choose(s, last, "to denver");
    expect(waitingOn(s)).toEqual([before]);
    expect(offered(s, before)).not.toContain("to denver");
    s = choose(s, before, "to miami");
    expect(s.phase).toBe("playing");
    expect(dataOf(s)).toMatchObject({ at: { gulper: "denver", marrow: "miami" }, cards: { gulper: {}, marrow: {} } });
  });

  it("closes the routes at its place, for now", () => {
    const view = viewFor(game(), "p0");
    expect(view.legal.light["helena-denver"]).toBeUndefined();
    expect(view.legal.light["helena-omaha"]).toBeDefined();
    expect(view.closed).not.toContain("helena-denver");
  });

  it("moves for one or two locomotives, three places for each, besides the turn", () => {
    const s = choose(game(), "p0", "gulper 1");
    expect(s.players[0]!.hand.moon).toBe(3);
    expect(viewFor(s, "p0").legal.must).toBe(true);
    expect(offered(s, "p0")).toContain("to chicago"); // 2 away
    expect(offered(s, "p0")).not.toContain("to denver");
    expect(offered(s, "p0")).not.toContain("to boston"); // 5 away
    expect(offered(choose(game(), "p0", "gulper 2"), "p0")).toContain("to boston");
    // The two may share a place.
    expect(offered(choose(game(), "p0", "gulper 2"), "p0")).toContain("to miami");
    const moved = choose(s, "p0", "to chicago");
    expect(moved.turn).toBe(0);
    expect(dataOf(moved)).toMatchObject({ at: { gulper: "chicago" }, cards: { gulper: { p0: 1 } } });
    expect(offered(moved, "p0")).toEqual([]);
  });

  it("then rests until the end of that player's next turn", () => {
    let s = draw(choose(choose(game(), "p0", "gulper 1"), "p0", "to chicago"), "p0");
    expect(offered(s, "p1")).toEqual(["marrow 1", "marrow 2"]);
    s = draw(draw(s, "p1"), "p2");
    expect(offered(s, "p0")).toEqual(["marrow 1", "marrow 2"]);
    expect(offered(draw(s, "p0"), "p1")).toEqual(["gulper 1", "gulper 2", "marrow 1", "marrow 2"]);
  });

  it("cannot be moved once its 20 cards are gone", () => {
    const s = game();
    dataOf(s).cards.gulper = { p0: 9, p2: 11 };
    expect(offered(s, "p0")).toEqual(["marrow 1", "marrow 2"]);
  });

  it("shows only your own cards until the end", () => {
    const s = game();
    dataOf(s).cards.gulper = { p0: 2, p1: 1 };
    expect(viewFor(s, "p1").extras.tallies).toEqual([{ player: "p1", label: "monster cards", value: "1 and 0" }]);
    s.phase = "over";
    expect(viewFor(s, "p1").extras.tallies).toHaveLength(3);
  });

  it("halves tickets there, completed or not, rounded down, and pays 15 for the most cards", () => {
    const s = game();
    s.players[0]!.commissions = ["kansascity>houston"]; // 5
    s.players[1]!.commissions = ["kansascity>houston"];
    s.lit["kansascity-oklahoma"] = s.lit["oklahoma-dallas"] = s.lit["dallas-houston"] = "p0";
    dataOf(s).at.gulper = "houston";
    dataOf(s).cards = { gulper: { p0: 2, p1: 2, p2: 1 }, marrow: {} };
    s.phase = "over";
    const { final } = viewFor(s, "p0");
    expect(final!.map((f) => f.commissionPoints)).toEqual([2, -2, 0]);
    expect(final!.map((f) => f.bonuses.map((b) => b.points))).toEqual([[15, 0], [15, 0], [0, 0]]);
  });
});
