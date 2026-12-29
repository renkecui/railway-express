import { describe, expect, it } from "vitest";
import { chooseAction } from "../../shared/bot.ts";
import { italy, pointsForRegions, REGIONS, regionsOf, seaSpaces } from "../../shared/expansions/italy.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const VOYAGE = { chart: "italy", addons: [] as string[] };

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

it("has a sound chart", () => expect(chartFaults(italy.chart!)).toEqual([]));
it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
  for (const seed of [3, 44]) for (const wild of [false, true]) play(VOYAGE, n, seed, wild);
});

const ferries = (s: GameState) => (s.twists!.italy as { ferries: Record<string, number> }).ferries;
const waysFor = (s: GameState, lane: string) => (viewFor(s, "p0").legal.light[lane] ?? []).map((o) => [o.cargo, o.cargoCount, o.moonCount, o.with]);

describe("ferries", () => {
  it("need locomotives or ferry cards for their sea spaces", () => {
    // Napoli to Palermo: 4 long, 2 of them sea, any cargo.
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, coral: 4, moon: 2 }; });
    expect(waysFor(s, "napoli-palermo")).toEqual([["coral", 2, 2, undefined]]);
    const dry = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, coral: 4, moon: 1 }; });
    expect(waysFor(dry, "napoli-palermo")).toEqual([]);
  });
  it("one card covers two sea spaces and is used up", () => {
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, coral: 4 }; ferries(g).p0 = 1; });
    expect(waysFor(s, "napoli-palermo")).toEqual([["coral", 2, 0, "ferry-1"]]);
    const lit = after(s, "p0", { type: "light", lane: "napoli-palermo", cargo: "coral", with: "ferry-1" });
    expect(ferries(lit).p0).toBe(0);
    expect(lit.players[0]!.hand.coral).toBe(2);
    expect(lit.players[0]!.lanterns).toBe(s.players[0]!.lanterns - 4);
  });
  it("with three sea spaces need two cards, or one and a locomotive", () => {
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS, amber: 5, moon: 1 }; ferries(g).p0 = 2; });
    expect(waysFor(s, "roma-olbia")).toEqual([["amber", 2, 1, "ferry-1"], ["amber", 2, 0, "ferry-2"]]);
  });
  it("ferry cards do not help on land", () => {
    const s = ready(2, (g) => { g.players[0]!.hand = { ...NO_CARDS }; ferries(g).p0 = 2; });
    expect(viewFor(s, "p0").legal.light).toEqual({});
  });
  it("taking a card is the whole turn, and two is the most", () => {
    let s = ready(2, () => {});
    s = after(s, "p0", { type: "choose", id: "italy/ferry" });
    expect([ferries(s).p0, s.turn]).toEqual([1, 1]);
    const full = ready(2, (g) => { ferries(g).p0 = 2; });
    expect(viewFor(full, "p0").legal.choices).toEqual([]);
    expect(applyAction(full, "p0", { type: "choose", id: "italy/ferry" }).ok).toBe(false);
  });
  it("are all the grey routes and no others, with one to four sea spaces", () => {
    for (const lane of italy.chart!.lanes) expect(lane.tags?.includes("ferry") ?? false, lane.id).toBe(lane.cargo === null);
    for (const lane of italy.chart!.lanes.filter((l) => l.cargo === null)) {
      expect(seaSpaces(lane)).toBeLessThanOrEqual(4);
      expect(seaSpaces(lane)).toBeGreaterThanOrEqual(1);
      expect(seaSpaces(lane)).toBeLessThan(lane.length);
    }
  });
});

describe("regions", () => {
  it("score by the published table", () => {
    expect(Array.from({ length: 18 }, (_, n) => pointsForRegions(n))).toEqual([0, 0, 0, 0, 0, 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56, 56, 56]);
    expect(REGIONS.size).toBe(17);
  });
  it("count Sardegna twice only when all of it is joined", () => {
    expect(regionsOf(new Set(["sassari", "olbia"]))).toBe(1);
    expect(regionsOf(new Set(["sassari", "olbia", "cagliari"]))).toBe(2);
    expect(regionsOf(new Set(["francia", "torino"]))).toBe(1);
  });
  it("each network scores on its own, and there is no longest path", () => {
    const north = ["torino-milano", "milano-genova", "genova-parma", "spezia-parma", "spezia-pisa", "bergamo-parma", "bergamo-verona"]; // 6 regions
    const south = ["roma-napoli", "pescara-napoli", "salerno-foggia", "napoli-salerno", "salerno-reggio"]; // 5 regions
    const s = ready(2, (g) => {
      for (const lane of [...north, ...south]) { expect(italy.chart!.lanes.some((l) => l.id === lane), lane).toBe(true); g.lit[lane] = "p0"; }
      g.phase = "over";
    });
    const mine = viewFor(s, "p0").final!.find((f) => f.player === "p0")!;
    // Piemonte, Lombardia, Liguria, Emilia-Romagna, Toscana and Veneto are 6; Lazio, Campania, Abruzzo, Puglia and Calabria 5.
    expect(mine.bonuses).toEqual([{ label: "Regions", points: 2 + 1 }]);
    expect(mine.pathBonus).toBe(0);
  });
});

it("lets routes end at a neighbour but not run through it", () => {
  const s = ready(2, (g) => {
    g.players[0]!.commissions = ["slovenia>genova"];
    g.lit["trieste-slovenia"] = "p0";
    g.phase = "over";
  });
  expect(italy.chart!.islands.filter((i) => i.deadEnd).map((i) => i.name)).toEqual(["Francia", "Monaco", "Slovenia"]);
  expect(viewFor(s, "p0").commissions[0]!.done).toBe(false);
  expect(regionsOf(new Set(["trieste", "slovenia"]))).toBe(1);
});

it("gives 45 trains and 56 tickets", () => {
  expect([createGame(seats(2), 5, VOYAGE).players[0]!.lanterns, italy.chart!.commissions.length]).toEqual([45, 56]);
});

it("deals 5 tickets to keep 3, then 4 to keep 1", () => {
  const s = createGame(seats(2), 5, VOYAGE);
  expect([viewFor(s, "p0").offer!.commissions.length, viewFor(s, "p0").offer!.min]).toEqual([5, 3]);
  const later = after(ready(2, () => {}), "p0", { type: "commissions" });
  expect([viewFor(later, "p0").offer!.commissions.length, viewFor(later, "p0").offer!.min]).toEqual([4, 1]);
});
