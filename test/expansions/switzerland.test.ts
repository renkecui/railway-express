import { describe, expect, it } from "vitest";
import { switzerland } from "../../shared/expansions/switzerland.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Card } from "../../shared/types.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = switzerland.chart!;
const voyage = { chart: "switzerland", addons: [] };
const none = { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0 };
const tunnel = chart.lanes.find((l) => l.tags?.includes("tunnel") && l.cargo && l.length >= 2)!;
const plain = chart.lanes.find((l) => !l.tags && !l.shoal && l.cargo && l.length === 2)!;

/** p0 to move, holding `hand`, with these cards on top of the deck. */
function table(hand: Partial<Record<Card, number>>, top: Card[] = []): GameState {
  const s = createGame(seats(2), 3, voyage);
  s.phase = "playing"; s.turn = s.first = 0;
  for (const p of s.players) p.offer = null;
  s.players[0]!.hand = { ...none, ...hand };
  s.deck.push(...[...top].reverse());
  return s;
}
const light = (s: GameState, lane: string, cargo: Card) => {
  const result = applyAction(s, "p0", { type: "light", lane, cargo });
  if (!result.ok) throw new Error(result.error);
  return result.state;
};

describe("switzerland", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));
  it.each([2, 3])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [1, 2]) for (const wild of [false, true]) play(voyage, n, seed, wild);
  });

  const cargo = tunnel.cargo!, other: Card = cargo === "coral" ? "amber" : "coral";
  it("takes moonlight only in tunnels", () => {
    const s = table({ moon: 6, [plain.cargo!]: 1 });
    const { light: ways } = viewFor(s, "p0").legal;
    expect(ways[plain.id]).toBeUndefined();
    expect(ways[tunnel.id]?.some((o) => o.cargo === "moon")).toBe(true);
    expect(applyAction(s, "p0", { type: "light", lane: plain.id, cargo: "moon" }).ok).toBe(false);
  });
  it("charges for matches, cargo first and then moonlight", () => {
    const after = light(table({ [cargo]: tunnel.length + 1, moon: 2 }, [cargo, "moon", other]), tunnel.id, cargo);
    expect(after.lit[tunnel.id]).toBe("p0");
    expect(after.players[0]!.hand).toEqual({ ...none, moon: 1 });
  });
  it("fails when the matches cannot be paid, and gives the cards back", () => {
    const after = light(table({ [cargo]: tunnel.length }, [other, cargo, other]), tunnel.id, cargo);
    expect(after.lit[tunnel.id]).toBeUndefined();
    expect(after.players[0]!.hand[cargo]).toBe(tunnel.length);
    expect(after.players[0]!.lanterns).toBe(switzerland.tuning!.lanterns);
    expect(after.turn).toBe(1);
  });
  it("counts only moonlight against a payment in moonlight", () => {
    const after = light(table({ moon: tunnel.length }, [cargo, cargo, other]), tunnel.id, "moon");
    expect(after.lit[tunnel.id]).toBe("p0");
    expect(light(table({ moon: tunnel.length }, [cargo, "moon", other]), tunnel.id, "moon").lit[tunnel.id]).toBeUndefined();
  });
  it("scores the best country joined, and loses the lowest value otherwise", () => {
    const s = table({});
    s.players[0]!.commissions = ["oesterreich>abroad"];
    expect(viewFor(s, "p0").commissions[0]).toMatchObject({ value: 5, done: false });
    for (const l of chart.lanes) s.lit[l.id] = "p0";
    expect(viewFor(s, "p0").commissions[0]).toMatchObject({ value: 14, to: "france", done: true });
  });
  it("takes rejected commissions out of the game", () => {
    let s = createGame(seats(2), 3, voyage);
    const total = s.pile.length;
    for (const p of ["p0", "p1"]) {
      const r = applyAction(s, p, { type: "keep", commissions: viewFor(s, p).offer!.commissions.slice(0, 2).map((c) => c.id) });
      if (!r.ok) throw new Error(r.error);
      s = r.state;
    }
    const act = (a: Parameters<typeof applyAction>[2]) => {
      const r = applyAction(s, `p${s.turn}`, a);
      if (!r.ok) throw new Error(r.error);
      s = r.state;
    };
    act({ type: "blind" });
    expect(s.pile).toHaveLength(total);
    const next = s.pile.slice(3), me = s.turn;
    act({ type: "commissions" });
    act({ type: "keep", commissions: [s.players[me]!.offer![1]!] });
    expect(s.pile).toEqual(next);
  });
});
