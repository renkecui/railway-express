import { describe, expect, it } from "vitest";
import { teamAsia } from "../../shared/expansions/team-asia.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action, Card } from "../../shared/types.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const chart = teamAsia.chart!;
const voyage = { chart: "team-asia", addons: [] };
const act = (s: GameState, player: string, action: Action) => {
  const r = applyAction(freeze(s), player, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
/** A game under way with p0 to move, whose hands and commissions the test sets. */
function table(change: (s: GameState) => void = () => {}): GameState {
  const s = structuredClone(createGame(seats(4), 1, voyage));
  s.phase = "playing"; s.first = s.turn = 0;
  for (const p of s.players) { p.offer = null; p.commissions = []; for (const c of Object.keys(p.hand) as Card[]) p.hand[c] = 0; }
  change(s);
  return s;
}

describe("Caravan Alliance", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));
  it("can be played", { timeout: 60_000 }, () => { for (const wild of [false, true]) for (const seed of [3, 4]) play(voyage, 4, seed, wild); });

  it("counts a partner's lanes for joining, but not a rival's", () => {
    const commission = chart.commissions.find((c) => !chart.lanes.some((l) => [l.from, l.to].includes(c.from) && [l.from, l.to].includes(c.to)))!;
    const ownedBy = (other: string) => table((g) => {
      g.players[0]!.commissions = [commission.id];
      // p0 holds only the lanes at one end; the other player holds all the rest.
      for (const l of chart.lanes) g.lit[l.id] = l.from === commission.from || l.to === commission.from ? "p0" : other;
    });
    expect(viewFor(ownedBy("p2"), "p0").commissions[0]!.done).toBe(true);
    expect(viewFor(ownedBy("p1"), "p0").commissions[0]!.done).toBe(false);
  });

  it("sends two cards once per turn without using the turn", () => {
    let s = table((g) => { g.players[0]!.hand.coral = 3; g.players[0]!.hand.moon = 2; });
    s = act(s, "p0", { type: "choose", id: "team-asia/send:coral" });
    expect([s.players[0]!.hand.coral, s.players[2]!.hand.coral]).toEqual([1, 2]);
    expect(s.turn).toBe(0);
    expect(viewFor(s, "p0").legal.choices).toEqual([]);
    expect(applyAction(s, "p0", { type: "choose", id: "team-asia/send:moon" }).ok).toBe(false);
    expect(JSON.stringify(viewFor(s, "p1").log)).not.toContain("coral");
    for (const p of ["p0", "p1", "p2", "p3"]) s = act(s, p, { type: "blind" });
    const moons = s.players.map((p) => p.hand.moon);
    s = act(s, "p0", { type: "choose", id: "team-asia/send:moon" });
    expect(s.players.map((p) => p.hand.moon)).toEqual([moons[0]! - 1, moons[1], moons[2]! + 1, moons[3]]);
  });

  it("shows a commission to the partner only", () => {
    const { id } = chart.commissions[20]!;
    const s = act(table((g) => { g.players[0]!.commissions = [id]; }), "p0", { type: "choose", id: `team-asia/show:${id}` });
    expect(viewFor(s, "p2").extras.tallies).toHaveLength(1);
    expect(viewFor(s, "p2").extras.marks).toHaveLength(2);
    for (const rival of ["p1", "p3"]) {
      expect(viewFor(s, rival).extras.tallies).toEqual([]);
      expect(viewFor(s, rival).extras.marks).toEqual([]);
      expect(JSON.stringify(viewFor(s, rival))).not.toContain(id);
    }
  });

  it("adds up the partners' points, with 10 for the longest path", () => {
    const s = act(table((g) => {
      g.lit = { [chart.lanes[0]!.id]: "p0" }; g.lastTurns = 1;
      g.players[0]!.lanePoints = 7; g.players[2]!.lanePoints = 11; g.players[1]!.lanePoints = 20;
    }), "p0", { type: "blind" });
    const final = viewFor(s, "p1").final!;
    expect(final.map((f) => f.pathBonus)).toEqual([10, 0, 0, 0]);
    expect(final.map((f) => f.total)).toEqual([28, 20, 28, 20]);
    expect(final.map((f) => f.winner)).toEqual([true, false, true, false]);
    expect(final[0]!.team).toEqual(["p0", "p2"]);
  });
});
