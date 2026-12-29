import { describe, expect, it } from "vitest";
import { teamAsia } from "../../shared/expansions/team-asia.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action, Card, Hand } from "../../shared/types.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const chart = teamAsia.chart!;
const voyage = { chart: "team-asia", addons: [] };
const act = (s: GameState, player: string, action: Action) => {
  const r = applyAction(freeze(s), player, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
interface Data { racks: Hand[]; before: Hand[]; held: Record<string, number>; shown: Record<string, string[]> }
const dataOf = (s: GameState) => s.twists["team-asia"] as Data;
const none = (): Hand => Object.fromEntries(Object.keys(createGame(seats(4), 1, voyage).players[0]!.hand).map((c) => [c, 0])) as Hand;
/** A game under way with p0 to move, whose hands and tickets the test sets. */
function table(change: (s: GameState) => void = () => {}): GameState {
  const s = structuredClone(createGame(seats(4), 1, voyage));
  s.phase = "playing"; s.first = s.turn = 0;
  for (const p of s.players) { p.offer = null; p.commissions = []; p.hand = none(); }
  change(s);
  const data = dataOf(s);
  data.before = s.players.map((p) => ({ ...p.hand }));
  for (const p of s.players) data.held[p.id] = p.commissions.length;
  return s;
}
const choices = (s: GameState, player: string) => viewFor(s, player).legal.choices.map((c) => c.id.replace("team-asia/", ""));
const pick = (s: GameState, player: string, id: string) => act(s, player, { type: "choose", id: `team-asia/${id}` });
const total = (hand: Hand) => Object.values(hand).reduce((a, b) => a + b, 0);

describe("Caravan Alliance", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));
  it("can be played, and never makes or loses a card", { timeout: 60_000 }, () => {
    for (const wild of [false, true]) for (const seed of [3, 4]) play(voyage, 4, seed, wild, (s) => {
      const { racks } = dataOf(s);
      const cards = s.deck.length + s.discards.length + s.market.length + s.players.reduce((n, p) => n + total(p.hand), 0) - racks.reduce((n, r) => n + total(r), 0);
      expect(cards).toBe(110);
      for (const [i, p] of s.players.entries()) for (const c of Object.keys(p.hand) as Card[]) expect(p.hand[c]).toBeGreaterThanOrEqual(racks[i % 2]![c]);
    });
  });

  it("gives everyone 27 trains", () => expect(viewFor(table(), "p0").players.map((p) => p.lanterns)).toEqual([27, 27, 27, 27]));

  it("counts a partner's routes for connecting, but not a rival's", () => {
    const ticket = chart.commissions.find((c) => !chart.lanes.some((l) => [l.from, l.to].includes(c.from) && [l.from, l.to].includes(c.to)))!;
    const ownedBy = (other: string) => table((g) => {
      g.players[0]!.commissions = [ticket.id];
      // p0 holds only the routes at one end; the other player holds all the rest.
      for (const l of chart.lanes) g.lit[l.id] = l.from === ticket.from || l.to === ticket.from ? "p0" : other;
    });
    expect(viewFor(ownedBy("p2"), "p0").commissions[0]!.done).toBe(true);
    expect(viewFor(ownedBy("p1"), "p0").commissions[0]!.done).toBe(false);
  });

  it("puts one of two drawn cards on the rack, which both partners hold", () => {
    let s = table((g) => { g.market = ["coral", "kelp", "azure", "plum", "jet"]; });
    s = act(act(s, "p0", { type: "take", card: "coral" }), "p0", { type: "take", card: "kelp" });
    expect(s.turn).toBe(0);
    expect(choices(s, "p0").sort()).toEqual(["put:coral", "put:kelp"]);
    expect(applyAction(s, "p1", { type: "blind" }).ok).toBe(false);
    s = pick(s, "p0", "put:coral");
    expect(s.turn).toBe(1);
    expect([s.players[0]!.hand.coral, s.players[0]!.hand.kelp]).toEqual([1, 1]);
    expect([s.players[2]!.hand.coral, s.players[2]!.hand.kelp]).toEqual([1, 0]);
    expect(viewFor(s, "p2").extras.status).toContain("1 red");
    expect(viewFor(s, "p1").extras.status).toContain("empty so far");
    expect(viewFor(s, "p1").log.filter((e) => e.kind === "note").map((e) => JSON.stringify(e)).join()).not.toMatch(/\bred\b|coral/);
  });

  it("lets the player choose where a single drawn card goes", () => {
    const s = act(table((g) => { g.market = ["moon", "kelp", "azure", "plum", "jet"]; }), "p0", { type: "take", card: "moon" });
    expect(choices(s, "p0")).toEqual(["put:moon", "keep"]);
    expect(pick(s, "p0", "keep").players[2]!.hand.moon).toBe(0);
    expect(pick(s, "p0", "put:moon").players[2]!.hand.moon).toBe(1);
  });

  it("spends one's own cards before the rack, and the rack for both", () => {
    const lane = chart.lanes.find((l) => l.length === 3 && l.cargo)!;
    const cargo = lane.cargo!;
    const s = act(table((g) => {
      dataOf(g).racks[0]![cargo] = 3;
      g.players[0]!.hand[cargo] = 5; // two of them their own
      g.players[2]!.hand[cargo] = 4; // one of them their own
    }), "p0", { type: "light", lane: lane.id, cargo });
    expect(dataOf(s).racks[0]![cargo]).toBe(2);
    expect([s.players[0]!.hand[cargo], s.players[2]!.hand[cargo]]).toEqual([2, 3]);
    expect(s.discards.filter((c) => c === cargo).length - createGame(seats(4), 1, voyage).discards.filter((c) => c === cargo).length).toBe(3);
  });

  it("makes everyone show their partner a ticket after keeping some, and nobody else", () => {
    let s = structuredClone(createGame(seats(4), 1, voyage));
    for (const p of [...s.players]) s = act(s, p.id, { type: "keep", commissions: p.offer! });
    expect(s.phase).toBe("setup");
    const [shown, hidden] = s.players[0]!.commissions;
    expect(choices(s, "p0")).toHaveLength(3);
    s = pick(s, "p0", `show:${shown}`);
    expect(choices(s, "p0")).toEqual([]);
    expect(viewFor(s, "p2").extras.tallies).toHaveLength(1);
    expect(viewFor(s, "p2").extras.marks).toHaveLength(2);
    expect(JSON.stringify(viewFor(s, "p2"))).not.toContain(hidden);
    for (const rival of ["p1", "p3"]) {
      expect(viewFor(s, rival).extras).toMatchObject({ tallies: [], marks: [] });
      expect(JSON.stringify(viewFor(s, rival))).not.toContain(shown);
    }
    for (const p of ["p1", "p2", "p3"]) s = act(s, p, { type: "choose", id: viewFor(s, p).legal.choices[0]!.id });
    expect(s.phase).toBe("playing");
  });

  it("adds up the partners' points, with 10 for the longest path", () => {
    let s = table((g) => {
      g.lit = { [chart.lanes[0]!.id]: "p0" }; g.lastTurns = 1;
      g.players[0]!.lanePoints = 7; g.players[2]!.lanePoints = 11; g.players[1]!.lanePoints = 20;
    });
    s = act(act(s, "p0", { type: "blind" }), "p0", { type: "blind" });
    s = act(s, "p0", { type: "choose", id: viewFor(s, "p0").legal.choices[0]!.id });
    const final = viewFor(s, "p1").final!;
    expect(final.map((f) => f.pathBonus)).toEqual([10, 0, 0, 0]);
    expect(final.map((f) => f.total)).toEqual([28, 20, 28, 20]);
    expect(final.map((f) => f.winner)).toEqual([true, false, true, false]);
    expect(final[0]!.team).toEqual(["p0", "p2"]);
  });
});
