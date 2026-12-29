import { describe, expect, it } from "vitest";
import { ADDONS } from "../../shared/expansions/index.ts";
import { stayAtHome } from "../../shared/expansions/stay-at-home.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { chartFaults, play, seats } from "./harness.ts";

const voyage = { chart: "stay-at-home", addons: [] };

/** p0 is to move; everyone holds plenty and has no tickets. Bunk Beds to Laundry is a family route of 3. */
function game(n = 4): GameState {
  const s = createGame(seats(n), 7, voyage);
  s.phase = "playing";
  s.first = s.turn = 0;
  const hand = { plum: 2, pearl: 2, azure: 2, amber: 2, copper: 2, jet: 2, coral: 2, kelp: 2, moon: 2 };
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [], hand: { ...hand } });
  return s;
}
const FAMILY = "bunks-laundry";
const colour = stayAtHome.chart!.lanes.find((l) => l.id === FAMILY)!.cargo!;
const join = (s: GameState, player: string, trains = 1) => applyAction(s, player, { type: "choose", id: `stay-at-home/${FAMILY} ${trains}` });
const must = (r: ReturnType<typeof applyAction>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("stay-at-home", () => {
  it("has a sound chart", () => expect(chartFaults(stayAtHome.chart!)).toEqual([]));
  it.each([2, 3, 4])("can be played by %i", (n) => {
    for (const wild of [false, true]) for (const seed of [3, 8]) play(voyage, n, seed, wild);
  });

  it.each([2, 3, 4])("plays with every add-on on chart 'stay-at-home', %i players", (n) => {
    for (const wild of [false, true]) play({ chart: "stay-at-home", addons: ADDONS.map((a) => a.id) }, n, 5, wild);
  });

  it("has room for everyone's 32 trains", () => {
    expect(stayAtHome.tuning).toMatchObject({ lanterns: 32, setupOffer: 4, setupKeep: 2, pathPoints: 0 });
    expect(stayAtHome.chart!.lanes.reduce((sum, l) => sum + l.length, 0)).toBeGreaterThan(1.15 * 32 * 3);
  });

  it("deals two of your own family tickets and two others, and drops those not kept", () => {
    let s = createGame(seats(4), 3, voyage);
    const offers = s.players.map((p) => p.offer!);
    const { roles } = s.twists["stay-at-home"] as { roles: Record<string, string> };
    expect(new Set(Object.values(roles)).size).toBe(4);
    const family = stayAtHome.chart!.commissions.slice(0, 16).map((c) => c.id);
    for (const offer of offers) expect(offer.map((id) => family.includes(id))).toEqual([true, true, false, false]);
    expect(s.pile.some((id) => family.includes(id))).toBe(false);
    for (const p of s.players) s = must(applyAction(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 2) }));
    const player = s.players[s.turn]!.id;
    s = must(applyAction(must(applyAction(s, player, { type: "blind" })), player, { type: "blind" }));
    expect(s.pile).toHaveLength(stayAtHome.chart!.commissions.length - 16 - 8);
    for (const id of offers.flat()) expect(s.pile).not.toContain(id);
  });

  it("puts one train on a family route for a card, a point and the turn", () => {
    const s = must(join(game(), "p0"));
    expect(s.players[0]).toMatchObject({ lanterns: 31, lanePoints: 1, hand: { [colour]: 1, moon: 2 } });
    expect(s.turn).toBe(1);
    expect(s.lit[FAMILY]).toBeUndefined();
    expect(join(game(), "p0", 2).ok).toBe(false);
    expect(viewFor(s, "p1").extras.marks).toMatchObject([{ at: FAMILY, text: "1/3" }]);
  });

  it("lets two players place one or two at once", () => {
    const s = must(join(game(2), "p0", 2));
    expect(s.players[0]).toMatchObject({ lanterns: 30, lanePoints: 2, hand: { [colour]: 0 } });
  });

  it("takes a locomotive if the colour is missing, and nothing without either", () => {
    const s = game();
    s.players[0]!.hand[colour] = 0;
    expect(must(join(s, "p0")).players[0]!.hand.moon).toBe(1);
    s.players[0]!.hand.moon = 0;
    expect(join(s, "p0").ok).toBe(false);
  });

  it("cannot be claimed whole", () => {
    const s = game();
    s.players[0]!.hand[colour] = 6;
    expect(applyAction(s, "p0", { type: "light", lane: FAMILY, cargo: colour }).ok).toBe(false);
  });

  it("joins its ends for everyone on it, but only once it is full", () => {
    let s = game();
    s.lit["laundry-kitchen"] = "p0";
    for (const i of [0, 1]) s.players[i]!.commissions = ["bunks>kitchen"];
    s.players[3]!.commissions = ["bunks>kitchen"];
    for (const p of ["p0", "p1"]) s = must(join(s, p));
    expect(viewFor(s, "p0").commissions[0]!.done).toBe(false);
    s = must(join(s, "p2"));
    expect(join(s, "p3").ok).toBe(false);
    expect(viewFor(s, "p0").commissions[0]!.done).toBe(true);
    expect(viewFor(s, "p1").commissions[0]!.done).toBe(false); // on it, but without the rest of the way
    s.lit["laundry-kitchen-2"] = "p1";
    expect(viewFor(s, "p1").commissions[0]!.done).toBe(true);
    s.lit["laundry-kitchen-2"] = "p3";
    expect(viewFor(s, "p3").commissions[0]!.done).toBe(false);
  });
});
