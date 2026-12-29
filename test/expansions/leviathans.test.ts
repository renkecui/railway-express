import { describe, expect, it } from "vitest";
import { ADDONS, CHARTS, chartOf, HOME } from "../../shared/expansions/index.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["leviathans"] });
interface Data { at: Record<string, string>; tokens: Record<string, Record<string, number>>; moved: boolean }
const dataOf = (s: GameState) => s.twists!.leviathans as Data;

function game(): GameState {
  const s = createGame(seats(3), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [], hand: { coral: 6, amber: 6, kelp: 6, azure: 6, pearl: 6, plum: 6, moon: 2 } });
  dataOf(s).at = { gulper: "dunlin", marrow: "osprey" };
  return s;
}
const act = (s: GameState, player: string, action: Action) => { const r = applyAction(s, player, action); if (!r.ok) throw new Error(r.error); return r.state; };

describe("leviathans", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it.each([2, 3, 4, 5])("plays with every add-on on chart 'france', %i players", (n) => {
    for (const wild of [false, true]) play({ chart: "france", addons: ADDONS.map((a) => a.id) }, n, 5, wild);
  });

  it.each([HOME, ...CHARTS.map((c) => c.id)])("starts at two places away from ports on chart '%s'", (id) => {
    const { gulper, marrow } = dataOf(createGame(seats(2), 4, on(id))).at;
    const ports = chartOf(on(id)).islands.filter((i) => i.port).map((i) => i.id);
    expect(gulper).not.toBe(marrow);
    expect(ports).not.toContain(gulper);
    expect(ports).not.toContain(marrow);
  });

  it("closes the lanes at its place, for now", () => {
    const view = viewFor(game(), "p0");
    expect(view.legal.light["merrow-dunlin"]).toBeUndefined();
    expect(view.legal.light["merrow-candle"]).toBeDefined();
    expect(view.closed).not.toContain("merrow-dunlin");
  });

  it("moves once a turn for moonlight, up to three lanes each, and leaves a token", () => {
    let s = act(game(), "p0", { type: "choose", id: "leviathans/gulper 1" });
    expect(s.players[0]!.hand.moon).toBe(1);
    const { choices, must } = viewFor(s, "p0").legal;
    expect(must).toBe(true);
    expect(choices.length).toBeLessThanOrEqual(10);
    const ports = chartOf(on("")).islands.filter((i) => i.port).map((i) => i.id);
    for (const c of choices) expect([...ports, "dunlin", "osprey", "tamsin", "skerrin"]).not.toContain(c.at);
    s = act(s, "p0", { type: "choose", id: choices[0]!.id });
    expect(dataOf(s)).toMatchObject({ at: { gulper: choices[0]!.at }, tokens: { gulper: { p0: 1 } }, moved: true });
    expect(s.turn).toBe(0);
    expect(viewFor(s, "p0").legal.choices).toEqual([]);
    s = act(s, "p0", { type: "blind" });
    expect(viewFor(s, "p1").legal.choices.length).toBeGreaterThan(0);
  });

  it("halves completed commissions there, rounded up, and pays 15 for the most tokens", () => {
    const s = game();
    s.players[0]!.commissions = ["kestrel>brack"]; // 5
    s.players[1]!.commissions = ["kestrel>brack"];
    s.lit["fogmere-kestrel"] = s.lit["fogmere-brack"] = "p0";
    dataOf(s).at.gulper = "brack";
    dataOf(s).tokens = { gulper: { p0: 2, p1: 2, p2: 1 }, marrow: {} };
    s.phase = "over";
    const { final } = viewFor(s, "p0");
    expect(final!.map((f) => f.commissionPoints)).toEqual([3, -5, 0]);
    expect(final!.map((f) => f.bonuses.map((b) => b.points))).toEqual([[15, 0], [15, 0], [0, 0]]);
  });
});
