import { describe, expect, it } from "vitest";
import { chooseAction } from "../../shared/bot.ts";
import { CARGO, DRAFT, engineSpaces, FESTIVALS, iberia, type Data } from "../../shared/expansions/iberia.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action, Card } from "../../shared/types.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const VOYAGE = { chart: "iberia", addons: [] as string[] };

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

it("has a sound chart", () => expect(chartFaults(iberia.chart!)).toEqual([]));
it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
  for (const seed of [3, 44]) for (const wild of [false, true]) play(VOYAGE, n, seed, wild);
});

const route = (id: string) => iberia.chart!.lanes.find((l) => l.id === id)!;
const colour = (id: string): Card => route(id).cargo ?? "coral";
const holding = (id: string) => ({ ...NO_CARDS, [colour(id)]: route(id).length });
const data = (s: GameState) => s.twists!.iberia as Data;
const number = (name: string) => FESTIVALS.findIndex((f) => f.name === name);
const choicesOf = (s: GameState, p: string) => viewFor(s, p).legal.choices.map((c) => c.id);

describe("the draft", () => {
  it("hides picks until everyone has made one, then passes to the left", () => {
    let s = createGame(seats(3), 5, VOYAGE);
    const packets = structuredClone(data(s).draft!.packets);
    expect(choicesOf(s, "p0")).toHaveLength(6);
    const before = viewFor(s, "p1");
    s = after(s, "p0", { type: "choose", id: choicesOf(s, "p0")[0]! });
    expect(viewFor(s, "p1").extras).toEqual(before.extras);
    expect(viewFor(s, "p1").legal).toEqual(before.legal);
    expect(viewFor(s, "p0").legal.choices).toEqual([]);
    s = after(s, "p1", { type: "choose", id: choicesOf(s, "p1")[0]! });
    s = after(s, "p2", { type: "choose", id: choicesOf(s, "p2")[0]! });
    expect(data(s).draft!.packets.p1).toEqual(packets.p0!.slice(1));
    expect(data(s).draft!.packets.p0).toEqual(packets.p2!.slice(1));
  });
  it("leaves everyone with exactly 4 and keeps the pile out of reach", () => {
    const s = ready(4, () => {});
    expect(s.players.map((p) => p.commissions.length)).toEqual([4, 4, 4, 4]);
    expect(new Set(s.players.flatMap((p) => p.commissions)).size).toBe(16);
    expect(data(s).reserve).toHaveLength(iberia.chart!.commissions.length - 16);
    expect(viewFor(s, "p0").legal.commissions).toBe(false);
  });
  it("comes again from the deck, to the right, before the turn ends", () => {
    let s = ready(3, (g) => { data(g).coming = [CARGO, CARGO, DRAFT]; });
    s = after(after(s, "p0", { type: "blind" }), "p0", { type: "blind" });
    expect([s.turn, waitingOn(s)]).toEqual([0, ["p0", "p1", "p2"]]);
    const packets = structuredClone(data(s).draft!.packets);
    for (const p of ["p0", "p1", "p2"]) s = after(s, p, { type: "choose", id: choicesOf(s, p)[0]! });
    expect(data(s).draft!.packets.p0).toEqual(packets.p1!.slice(1));
    while (data(s).draft) { const p = waitingOn(s)[0]!; s = after(s, p, chooseAction(viewFor(s, p))); }
    expect(s.turn).toBe(1);
    expect(s.players.map((p) => p.commissions.length)).toEqual([8, 8, 8]);
    expect(viewFor(s, "p1").legal.commissions).toBe(true);
  });
});

describe("festivals", () => {
  it("have 54 cards", () => expect(FESTIVALS.reduce((sum, f) => sum + f.cards, 0)).toBe(54));
  it("turn up as train cards are taken, one stretch for each card", () => {
    const v = number("Valencia"), m = number("Madrid");
    const s = ready(2, (g) => { data(g).coming = [v, CARGO, m, CARGO, v, v]; });
    const next = after(after(s, "p0", { type: "blind" }), "p0", { type: "blind" }); // two cards: past two train cards
    expect([data(next).out[v], data(next).out[m]]).toEqual([2, 1]);
    expect(data(next).coming).toEqual([v]);
  });
  it("give all their cards to whoever lights a lane there", () => {
    const v = number("Valencia");
    const s = ready(2, (g) => { data(g).out[v] = 3; g.players[0]!.hand = holding("teruel-valencia"); });
    const next = after(s, "p0", { type: "light", lane: "teruel-valencia", cargo: colour("teruel-valencia") });
    expect([data(next).out[v], data(next).held.p0![v], next.turn]).toEqual([0, 3, 1]);
  });
  it("ask for a choice when a lane joins two of them", () => {
    const [b, p] = [number("Bilbao"), number("Pamplona")];
    const s = ready(2, (g) => { data(g).out[b] = 1; data(g).out[p] = 2; g.players[0]!.hand = holding("bilbao-pamplona"); });
    let next = after(s, "p0", { type: "light", lane: "bilbao-pamplona", cargo: colour("bilbao-pamplona") });
    expect(choicesOf(next, "p0").sort()).toEqual([`iberia/visit-${p}`, `iberia/visit-${b}`].sort());
    expect(next.turn).toBe(0);
    next = after(next, "p0", { type: "choose", id: `iberia/visit-${b}` });
    expect([data(next).out[b], data(next).out[p], data(next).held.p0![b], next.turn]).toEqual([0, 2, 1, 1]);
  });
  it("count Porto and Coimbra as one", () => {
    const i = number("Porto and Coimbra");
    const s = ready(2, (g) => { data(g).out[i] = 2; g.players[0]!.hand = holding("porto-coimbra"); });
    const next = after(s, "p0", { type: "light", lane: "porto-coimbra", cargo: colour("porto-coimbra") });
    expect([data(next).held.p0![i], next.turn]).toEqual([2, 1]);
  });
  it("score by set, without a longest path", () => {
    const s = ready(2, (g) => {
      data(g).held.p0![number("Sevilla")] = 3;  // 6, published
      data(g).held.p0![number("Valencia")] = 7; // 22, published
      g.lit["teruel-valencia"] = "p0";
      g.phase = "over";
    });
    const mine = viewFor(s, "p0").final!.find((f) => f.player === "p0")!;
    expect([mine.bonuses, mine.pathBonus]).toEqual([[{ label: "Festivals", points: 28 }], 0]);
  });
});

describe("ferries", () => {
  const ferry = "barcelona-palma"; // 6 spaces, 2 of them locomotives
  const ways = (engines: number, cards: number) => {
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, [colour(ferry)]: cards, moon: engines }; });
    return (viewFor(s, "p0").legal.light[ferry] ?? []).map((o) => [o.cargoCount, o.moonCount]);
  };
  it("need a locomotive for each space that shows one", () => {
    expect([route(ferry).length, engineSpaces(route(ferry))]).toEqual([6, 2]);
    expect(ways(2, 6)).toEqual([[4, 2]]);
    expect(ways(1, 6)).toEqual([]);
    expect(ways(3, 3)).toEqual([[3, 3]]);
  });
});

it("gives 35 trains and 50 tickets", () => {
  expect([createGame(seats(2), 5, VOYAGE).players[0]!.lanterns, iberia.chart!.commissions.length]).toEqual([35, 50]);
});
