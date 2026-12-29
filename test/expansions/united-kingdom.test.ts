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

/** Claims the shortest way for each of the player's tickets. */
function joinAll(s: GameState, me: string) {
  const { lanes, commissions } = unitedKingdom.chart!;
  const t = { lanesAt: (id: string) => lanes.filter((l) => l.from === id || l.to === id) } as unknown as Table;
  for (const id of s.players.find((p) => p.id === me)!.commissions) {
    const { from, to } = commissions.find((c) => c.id === id)!;
    for (const l of cheapestWay(t, from, to, (lane) => lane.length)!.lanes) s.lit[l.id] = me;
  }
}

describe("technology", () => {
  const { chart } = unitedKingdom;
  interface Data { owned: Record<string, string[]>; bought: boolean; twice: string | null; rights: Record<string, string[]> }
  const data = (s: GameState) => s.twists["united-kingdom"] as Data;
  /** Everyone's tickets are chosen; the player to move holds this hand and these technologies. */
  function game(hand: Partial<Hand>, owned: string[] = [], n = 2): { s: GameState; me: string } {
    const s = createGame(seats(n), 4, voyage);
    s.phase = "playing";
    for (const p of s.players) { p.commissions = p.offer!.slice(0, 2); p.offer = null; }
    const p = s.players[s.turn]!;
    p.hand = { plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0, moon: 0, ...hand };
    data(s).owned[p.id] = owned;
    return { s, me: p.id };
  }
  const act = (s: GameState, me: string, action: Action) => {
    const r = applyAction(freeze(s), me, action);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  const buy = (s: GameState, me: string, id: string) => act(s, me, { type: "choose", id: `united-kingdom/${id}` });
  const handOf = (s: GameState, who: string) => Object.values(s.players.find((p) => p.id === who)!.hand).reduce((a, b) => a + b, 0);
  const rich = { plum: 9, pearl: 9, azure: 9, amber: 9, copper: 9, jet: 9, coral: 9, kelp: 9, moon: 9 };
  const lane = (test: (tags: string[], length: number, cargo: string | null) => boolean) => chart!.lanes.find((l) => test(l.tags ?? [], l.length, l.cargo))!;
  const ferry = lane((tags, length) => tags.includes("ferry") && tags.includes("wales") && length === 3);
  const crossing = ["wales", "ireland", "propellers", "stoker"];

  it("deals one extra locomotive and adds 6 to the deck", () => {
    const s = createGame(seats(3), 9, voyage);
    const hands = s.players.map((p) => p.hand);
    expect(hands.map((h) => Object.values(h).reduce((a, b) => a + b, 0))).toEqual([5, 5, 5]);
    expect(hands.every((h) => h.moon >= 1)).toBe(true);
    const rest = [...s.deck, ...s.market, ...s.discards];
    expect(rest.length + 12).toBe(110 + 6);
    expect(rest.filter((c) => c === "moon").length + hands.reduce((sum, h) => sum + h.moon - 1, 0)).toBe(14 + 6);
    expect(s.players.every((p) => p.lanterns === 35 && p.offer!.length === 5)).toBe(true);
  });

  it("leaves three face-up locomotives where they are", () => {
    const { s, me } = game({});
    s.market = ["moon", "moon", "moon", "coral", "kelp"];
    s.deck.push("plum");
    expect(act(s, me, { type: "take", card: "coral" }).market.filter((c) => c === "moon")).toHaveLength(3);
  });

  it("stops selling the gambles once the deck has been shuffled again", () => {
    const { s, me } = game({ moon: 6 });
    const offered = () => viewFor(s, me).legal.choices.map((c) => c.id.split("/")[1]);
    expect(offered()).toEqual(expect.arrayContaining(["risky", "beam", "heading"]));
    s.reshuffled = true;
    expect(offered()).not.toContain("risky");
    expect(offered()).not.toContain("beam");
    expect(offered()).toContain("heading");
  });

  it("opens only short English routes at first", () => {
    const { s, me } = game(rich);
    const open = Object.keys(viewFor(s, me).legal.light).map((id) => chart!.lanes.find((l) => l.id === id)!);
    expect(open.length).toBeGreaterThan(10);
    expect(open.every((l) => l.length <= 2 && !l.tags)).toBe(true);
  });

  it("opens a ferry only with concessions, propellers and stoker, for a locomotive", () => {
    for (const without of crossing) {
      const { s, me } = game(rich, crossing.filter((x) => x !== without));
      expect(viewFor(s, me).legal.light[ferry.id]).toBeUndefined();
    }
    const { s, me } = game(rich, crossing);
    expect(viewFor(s, me).legal.light[ferry.id]!.every((o) => o.moonCount === 1 || o.cargo === "moon")).toBe(true);
  });

  it("needs the stoker for 3 spaces even with the boiler", () => {
    const three = lane((tags, length) => tags.length === 0 && length === 3), four = lane((tags, length) => tags.length === 0 && length === 4);
    const { s, me } = game(rich, ["boiler"]);
    const { light } = viewFor(s, me).legal;
    expect(light[three.id]).toBeUndefined();
    expect(light[four.id]).toBeDefined();
  });

  it("takes any 4 cards for a locomotive, 3 with the booster, once a turn and before the action", () => {
    const { s, me } = game({ moon: 1, coral: 1, kelp: 3 });
    const after = buy(s, me, "boiler");
    expect(handOf(after, me)).toBe(0);
    expect(after.players[after.turn]!.id).toBe(me);
    expect(viewFor(after, me).legal.choices).toEqual([]);
    const booster = game({ coral: 1, kelp: 2 }, ["booster"]);
    expect(viewFor(booster.s, booster.me).legal.choices.map((c) => c.id)).toContain("united-kingdom/stoker");
    const without = game({ coral: 1, kelp: 2 });
    expect(viewFor(without.s, without.me).legal.choices).toEqual([]);
    const drawn = act(after, me, { type: "blind" });
    expect(data(act(drawn, me, { type: "blind" })).bought).toBe(false);
  });

  it("takes any 4 cards for a locomotive on a route too", () => {
    const { s, me } = game({ coral: 2, kelp: 3, jet: 1, azure: 1 }, crossing);
    expect(viewFor(s, me).legal.light[ferry.id]).toContainEqual(expect.objectContaining({ cargo: "kelp", cargoCount: 2, moonCount: 0, with: "swap" }));
    const after = act(s, me, { type: "light", lane: ferry.id, cargo: "kelp", with: "swap" });
    expect(after.lit[ferry.id]).toBe(me);
    expect(handOf(after, me)).toBe(1);
    const poor = game({ coral: 2, kelp: 3 }, crossing);
    expect(viewFor(poor.s, poor.me).legal.light[ferry.id]).toBeUndefined();
  });

  it("adds 1 for lagging and 2 more for turbines on ferries", () => {
    const { s, me } = game(rich, [...crossing, "lagging", "turbines"]);
    const after = act(s, me, { type: "light", lane: ferry.id, cargo: "coral" });
    expect(after.players.find((p) => p.id === me)!.lanePoints).toBe(4 + 3);
  });

  it("saves a card with diesel power, but not a ferry's locomotive", () => {
    const two = lane((tags, length, cargo) => tags.length === 0 && length === 2 && cargo !== null);
    const { s, me } = game({ [two.cargo!]: 1 }, ["diesel"]);
    expect(viewFor(s, me).legal.light[two.id]).toEqual([{ cargo: two.cargo, cargoCount: 1, moonCount: 0 }]);
    const sea = game({ coral: 3, moon: 1 }, [...crossing, "diesel"]);
    expect(viewFor(sea.s, sea.me).legal.light[ferry.id]).toEqual([{ cargo: "coral", cargoCount: 1, moonCount: 1 }]);
  });

  it("gives a third card with the tenders after two from the deck only", () => {
    const { s, me } = game({}, ["tenders"]);
    s.market = ["coral", "coral", "kelp", "kelp", "jet"];
    const blind = act(s, me, { type: "blind" });
    expect(handOf(act(blind, me, { type: "blind" }), me)).toBe(3);
    expect(handOf(act(blind, me, { type: "take", card: "coral" }), me)).toBe(2);
  });

  it("shares a rival's route by Right of Way, and gives the card back", () => {
    const two = lane((tags, length, cargo) => tags.length === 0 && length === 2 && cargo !== null);
    const { s, me } = game({ moon: 4, [two.cargo!]: 2 });
    const rival = s.players.find((p) => p.id !== me)!.id;
    s.lit[two.id] = rival;
    const after = buy(s, me, `right ${two.id} ${two.cargo}`);
    const mine = after.players.find((p) => p.id === me)!;
    expect(mine).toMatchObject({ lanterns: 33, lanePoints: 2 });
    expect(handOf(after, me)).toBe(0);
    expect(after.lit[two.id]).toBe(rival);
    expect(viewFor(after, me).shared).toEqual([two.id]);
    expect(data(after).owned[me]).toEqual([]);
    expect(after.turn).not.toBe(s.turn);
  });

  it("claims two routes with the Thermocompressor", () => {
    const { s, me } = game(rich);
    const [a, b] = chart!.lanes.filter((l) => !l.tags && l.length === 2 && l.cargo && !l.side);
    const bought = buy(s, me, "thermo");
    const first = act(bought, me, { type: "light", lane: a!.id, cargo: a!.cargo! });
    expect(viewFor(first, me).legal.must).toBe(true);
    const both = buy(first, me, `second ${b!.id} ${b!.cargo}`);
    expect([both.lit[a!.id], both.lit[b!.id]]).toEqual([me, me]);
    expect(both.players.find((p) => p.id === me)).toMatchObject({ lanterns: 31, lanePoints: 4 });
    expect(both.turn).not.toBe(s.turn);
    expect(data(both).owned[me]).toEqual([]);
    expect(buy(first, me, "stop").turn).not.toBe(s.turn);
  });

  it("lets 3 players claim both routes of a double, but not 2", () => {
    const [a, b] = chart!.lanes.filter((l) => !l.tags && l.side && l.length <= 2);
    for (const n of [2, 3]) {
      const { s, me } = game(rich, [], n);
      s.lit[a!.id] = s.players.find((p) => p.id !== me)!.id;
      expect(viewFor(s, me).legal.light[b!.id] !== undefined).toBe(n === 3);
    }
  });

  it("scores the cards for the end, and no path bonus", () => {
    const { s, me } = game(rich, ["heading"]);
    s.players[s.turn]!.commissions = chart!.commissions.slice(0, 2).map((c) => c.id);
    joinAll(s, me);
    s.phase = "over";
    const mine = viewFor(s, me).final!.find((f) => f.player === me)!;
    expect(mine.bonuses).toEqual([{ label: "Technology", points: 4 }]);
    expect(mine.pathBonus).toBe(0);
    const { owned } = data(s);
    const points = (who: string) => viewFor(s, me).final!.find((f) => f.player === who)!.bonuses[0]!.points;
    owned[me] = ["risky", "beam"];
    expect(points(me)).toBe(35);
    const rival = s.players.find((q) => q.id !== me)!.id;
    owned[rival] = ["risky", "beam"];
    expect(points(rival)).toBe(-35);
  });
});
