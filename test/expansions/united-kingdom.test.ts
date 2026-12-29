import { describe, expect, it } from "vitest";
import { unitedKingdom } from "../../shared/expansions/united-kingdom.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action, Hand } from "../../shared/types.ts";
import { cheapestWay } from "../../shared/expansions/france-ways.ts";
import type { Table } from "../../shared/expansion.ts";
import { ADDONS } from "../../shared/expansions/index.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const voyage = { chart: "united-kingdom", addons: [] };

it("has a sound chart", () => expect(chartFaults(unitedKingdom.chart!)).toEqual([]));
it("can be played with every add-on", { timeout: 60_000 }, () => { play({ ...voyage, addons: ADDONS.map((a) => a.id) }, 3, 11, true); });
it.each([2,3,4])("can be played by %i", { timeout: 120_000 }, (n) => {
  for (const seed of [3, 8]) for (const wild of [false, true]) play(voyage, n, seed, wild);
});

/** Lights the shortest way for each of the player's commissions. */
function joinAll(s: GameState, me: string) {
  const { lanes, commissions } = unitedKingdom.chart!;
  const t = { lanesAt: (id: string) => lanes.filter((l) => l.from === id || l.to === id) } as unknown as Table;
  for (const id of s.players.find((p) => p.id === me)!.commissions) {
    const { from, to } = commissions.find((c) => c.id === id)!;
    for (const l of cheapestWay(t, from, to, (lane) => lane.length)!.lanes) s.lit[l.id] = me;
  }
}

describe("patents", () => {
  const { chart } = unitedKingdom;
  /** Everyone's commissions are chosen; the player to move holds this hand and these patents. */
  function game(hand: Partial<Hand>, owned: string[] = [], n = 2): { s: GameState; me: string } {
    const s = createGame(seats(n), 4, voyage);
    s.phase = "playing";
    for (const p of s.players) { p.commissions = p.offer!.slice(0, 2); p.offer = null; }
    const p = s.players[s.turn]!;
    p.hand = { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0, ...hand };
    (s.twists!["united-kingdom"] as { owned: Record<string, string[]> }).owned[p.id] = owned;
    return { s, me: p.id };
  }
  const act = (s: GameState, me: string, action: Action) => {
    const r = applyAction(freeze(s), me, action);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  const rich = { coral: 9, amber: 9, kelp: 9, azure: 9, pearl: 9, plum: 9, moon: 9 };
  const lane = (test: (tags: string[], length: number, cargo: string | null) => boolean) => chart!.lanes.find((l) => !l.shoal && test(l.tags ?? [], l.length, l.cargo))!;

  it("deals one extra moonlight", () => {
    const s = createGame(seats(3), 9, voyage);
    expect(s.players.map((p) => Object.values(p.hand).reduce((a, b) => a + b, 0)).sort()).toEqual([5, 6, 7]);
    expect(s.players.every((p) => p.hand.moon >= 1)).toBe(true);
  });

  it("opens only short English lanes at first", () => {
    const { s, me } = game(rich);
    const open = Object.keys(viewFor(s, me).legal.light).map((id) => chart!.lanes.find((l) => l.id === id)!);
    expect(open.length).toBeGreaterThan(10);
    expect(open.every((l) => l.length <= 2 && !l.tags)).toBe(true);
  });

  it("opens a ferry only with charter, propeller and engine", () => {
    const ferry = lane((tags, length) => tags.includes("ferry") && tags.includes("wales") && length === 3);
    const all = ["wales", "ireland", "propeller", "stoker"];
    for (const missing of all) expect(viewFor(game(rich, all.filter((x) => x !== missing)).s, "p0").legal.light[ferry.id]).toBeUndefined();
    const { s, me } = game(rich, all);
    expect(viewFor(s, me).legal.light[ferry.id]!.every((o) => o.moonCount > 0)).toBe(true);
    const dry = game({ ...rich, moon: 0 }, all);
    expect(viewFor(dry.s, dry.me).legal.light[ferry.id]).toBeUndefined();
  });

  it("needs the stoker for length 3 even with the boiler", () => {
    const three = lane((tags, length) => tags.length === 0 && length === 3), four = lane((tags, length) => tags.length === 0 && length === 4);
    const { s, me } = game(rich, ["boiler"]);
    const { light } = viewFor(s, me).legal;
    expect(light[three.id]).toBeUndefined();
    expect(light[four.id]).toBeDefined();
  });

  it("takes any 4 cards for a moonlight, 3 with the booster, once a turn and before the action", () => {
    const { s, me } = game({ moon: 1, coral: 1, kelp: 3 });
    const after = act(s, me, { type: "choose", id: "united-kingdom/boiler" });
    expect(Object.values(after.players[after.turn]!.hand).every((n) => n === 0)).toBe(true);
    expect(after.players[after.turn]!.id).toBe(me);
    expect(viewFor(after, me).legal.choices).toEqual([]);
    const booster = game({ coral: 1, kelp: 2 }, ["coupling"]);
    expect(viewFor(booster.s, booster.me).legal.choices.map((c) => c.id)).toContain("united-kingdom/stoker");
    const without = game({ coral: 1, kelp: 2 });
    expect(viewFor(without.s, without.me).legal.choices).toEqual([]);
    const next = act(after, me, { type: "blind" });
    expect((next.twists!["united-kingdom"] as { bought: boolean }).bought).toBe(false);
  });

  it("adds 1 for lagging and 2 more for turbines on ferries", () => {
    const ferry = lane((tags, length) => tags.includes("ferry") && tags.includes("wales") && length === 3);
    const { s, me } = game(rich, ["wales", "ireland", "propeller", "stoker", "lagging", "turbine"]);
    const after = act(s, me, { type: "light", lane: ferry.id, cargo: viewFor(s, me).legal.light[ferry.id]![0]!.cargo });
    expect(after.players.find((p) => p.id === me)!.lanePoints).toBe(4 + 3);
  });

  it("saves a card with the oil engine and draws 3 with the tender", () => {
    const two = lane((tags, length, cargo) => tags.length === 0 && length === 2 && cargo !== null);
    const { s, me } = game({ [two.cargo!]: 1 }, ["oil", "tender"]);
    expect(viewFor(s, me).legal.light[two.id]).toEqual([{ cargo: two.cargo, cargoCount: 1, moonCount: 0 }]);
    const after = act(s, me, { type: "blind" });
    expect(Object.values(after.players.find((p) => p.id === me)!.hand).reduce((a, b) => a + b, 0)).toBe(4);
  });

  it("pays double heading for joined commissions, and no path bonus", () => {
    const { s, me } = game(rich, ["heading"]);
    const p = s.players[s.turn]!;
    p.commissions = chart!.commissions.slice(0, 2).map((c) => c.id);
    joinAll(s, me);
    s.phase = "over";
    const mine = viewFor(s, me).final!.find((f) => f.player === me)!;
    expect(mine.bonuses).toEqual([{ label: "Patents", points: 4 }]);
    expect(mine.pathBonus).toBe(0);
    const owned = (s.twists!["united-kingdom"] as { owned: Record<string, string[]> }).owned;
    const points = (who: string) => viewFor(s, me).final!.find((f) => f.player === who)!.bonuses[0]!.points;
    owned[me] = ["contract", "beam"];
    expect(points(me)).toBe(35);
    const rival = s.players.find((q) => q.id !== me)!.id;
    owned[rival] = ["contract", "beam"];
    expect(points(rival)).toBe(-35);
  });
});
