import { describe, expect, it } from "vitest";
import type { Lane } from "../../shared/chart.ts";
import { ferryMoons, india, twoWays } from "../../shared/expansions/india.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Card } from "../../shared/types.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const chart = india.chart!;
const voyage = { chart: "india", addons: [] };
function table(change: (s: GameState) => void): GameState {
  const s = structuredClone(createGame(seats(2), 1, voyage));
  s.phase = "playing"; s.first = s.turn = 0;
  for (const p of s.players) { p.offer = null; p.commissions = []; for (const c of Object.keys(p.hand) as Card[]) p.hand[c] = 0; }
  change(s);
  return freeze(s);
}
const lane = (from: string, to: string): Lane => ({ id: `${from}-${to}`, from, to, length: 2, cargo: null });
const ferries = chart.lanes.filter((l) => l.tags?.includes("ferry"));
const shortFerry = ferries.find((l) => l.length === 3)!, longFerry = ferries.find((l) => l.length > 3)!;
/** As few lanes as make six commissions grand tours. */
const loops = chart.lanes.reduce<{ lanes: Lane[] }>(({ lanes }, l) => {
  const fewer = lanes.filter((o) => o !== l);
  return { lanes: chart.commissions.filter((c) => twoWays(fewer, c.from, c.to)).length >= 6 ? fewer : lanes };
}, { lanes: [...chart.lanes] }).lanes;
const toured = chart.commissions.filter((c) => twoWays(loops, c.from, c.to));
const allLit = (owner: string) => Object.fromEntries(chart.lanes.map((l) => [l.id, owner]));

describe("Monsoon Ferries", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));
  it("can be played", { timeout: 60_000 }, () => { for (const n of [2, 3, 4]) for (const wild of [false, true]) for (const seed of [3, 4]) play(voyage, n, seed, wild); });

  it.each([shortFerry, longFerry])("asks for locomotives on $id", (l) => {
    const cargo = l.cargo ?? "coral";
    const moons = ferryMoons(l);
    expect(moons).toBe(l.length > 3 ? 2 : 1);
    const ways = (cargoes: number, moon: number) => viewFor(table((s) => { s.players[0]!.hand[cargo] = cargoes; s.players[0]!.hand.moon = moon; }), "p0").legal.light[l.id];
    expect(ways(6, moons - 1)).toBeUndefined();
    expect(ways(6, moons)).toEqual([expect.objectContaining({ cargo, cargoCount: l.length - moons, moonCount: moons })]);
    expect(ways(0, l.length)).toEqual([expect.objectContaining({ cargo: "moon", moonCount: l.length })]);
  });

  it("finds two separate ways", () => {
    const ring = [lane("a", "b"), lane("b", "c"), lane("c", "d"), lane("d", "a")];
    expect(twoWays(ring, "a", "c")).toBe(true);
    expect(twoWays(ring.slice(1), "a", "c")).toBe(false);
    expect(twoWays([...ring, lane("c", "e")], "a", "e")).toBe(false);
    // Two rings that meet at one place still give two ways.
    expect(twoWays([...ring, lane("c", "e"), lane("e", "f"), lane("f", "c")], "a", "e")).toBe(true);
    // The first way found, a-b-c-d, has to be rearranged.
    expect(twoWays([lane("a", "b"), lane("b", "c"), lane("c", "d"), lane("a", "x"), lane("x", "w"), lane("w", "c"), lane("b", "y"), lane("y", "z"), lane("z", "d")], "a", "d")).toBe(true);
  });

  it("scores 5, 10, 20, 30 and 40 for grand tours", () => {
    for (const [n, points] of [0, 5, 10, 20, 30, 40, 40].entries()) {
      const first = applyAction(table((s) => { s.lit = Object.fromEntries(loops.map((l) => [l.id, "p0"])); s.lastTurns = 1; s.players[0]!.commissions = toured.slice(0, n).map((c) => c.id); }), "p0", { type: "blind" });
      const r = first.ok ? applyAction(first.state, "p0", { type: "blind" }) : first;
      if (!r.ok) throw new Error(r.error);
      expect(viewFor(r.state, "p0").final!.map((f) => f.bonuses)).toEqual([[{ label: "Grand tours", points }], [{ label: "Grand tours", points: 0 }]]);
    }
  });

  it("tells you about your own tours only", () => {
    const s = table((g) => { g.players[1]!.commissions = [chart.commissions[0]!.id]; g.lit = allLit("p1"); });
    expect(viewFor(s, "p0").extras.tallies.map((x) => x.player)).toEqual(["p0"]);
    expect(viewFor(s, "p1").extras.tallies[0]!.value).toBe("1 (5 points)");
  });
});
