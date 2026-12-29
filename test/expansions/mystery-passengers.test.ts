import { describe, expect, it } from "vitest";
import { ADDONS } from "../../shared/expansions/index.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["mystery-passengers"] });
interface Data { beside: Record<string, string>; with: Record<string, string[]>; top: string[]; size: number }
const dataOf = (s: GameState) => s.twists!["mystery-passengers"] as Data;

function game(n = 3): GameState {
  const s = createGame(seats(n), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [] });
  return s;
}
const act = (s: GameState, player: string, action: Action) => { const r = applyAction(s, player, action); if (!r.ok) throw new Error(r.error); return r.state; };
const choose = (s: GameState, id: string) => act(s, "p0", { type: "choose", id: `mystery-passengers/${id}` });
const claimed = (s: GameState, player: string, ...lanes: string[]) => { for (const l of lanes) s.lit[l] = player; };
const bonus = (s: GameState, i: number) => viewFor({ ...s, phase: "over" }, "p0").final![i]!.bonuses[0]!.points;

describe("mystery-passengers", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  // The same check is spread over the tests of long-hauls (italy), leviathans (france) and stay-at-home.
  it.each([2, 3, 4, 5])("plays with every other add-on on the home chart, %i players", (n) => {
    for (const wild of [false, true]) play({ chart: "", addons: ADDONS.map((a) => a.id) }, n, 5, wild);
  });

  it("hides five passengers and four short tickets in the pile after the first deal", () => {
    const s = createGame(seats(3), 11, on(""));
    const { beside } = dataOf(s);
    expect(Object.values(beside).sort()).toEqual(["auditor", "magnate", "scout", "scout2", "traveller"]);
    for (const id of Object.keys(beside)) expect(s.pile).toContain(id);
    expect([...s.pile, ...s.players.flatMap((p) => p.offer!)].filter((id) => id.startsWith("short:"))).toHaveLength(4);
  });

  it("brings the passenger beside a drawn ticket, even if that ticket goes back, and tells only you who", () => {
    const s = game();
    const [a, b, , d] = s.pile as [string, string, string, string];
    dataOf(s).beside = { [b]: "magnate", [d]: "auditor" };
    const after = act(act(s, "p0", { type: "commissions" }), "p0", { type: "keep", commissions: [a] });
    expect(after.pile).toContain(b);
    expect(dataOf(after)).toMatchObject({ with: { p0: ["magnate"], p1: [] }, beside: { [d]: "auditor" } });
    expect(viewFor(after, "p0").extras.status).toContain("the Magnate");
    expect(JSON.stringify(viewFor(after, "p1"))).not.toMatch(/magnate/i);
    expect(viewFor(after, "p1").extras.tallies).toEqual([{ player: "p0", label: "passengers", value: 1 }]);
    // Other turns bring nobody.
    const next = act(act(after, "p1", { type: "blind" }), "p1", { type: "blind" });
    expect(dataOf(next).with).toEqual(dataOf(after).with);
  });

  it("sends a scout as a whole turn, once, for any ticket in the pile", () => {
    let s = game();
    dataOf(s).with.p0 = ["scout"];
    const size = s.pile.length, want = s.pile.at(-1)!;
    s = choose(s, "scout");
    expect(viewFor(s, "p0").legal.must).toBe(true);
    s = choose(s, `from ${want.split(":").at(-1)!.split(">")[0]}`);
    s = choose(s, `take ${want}`);
    expect(s.players[0]!.commissions).toEqual([want]);
    expect(s.pile).toHaveLength(size - 1);
    expect(s.turn).toBe(1);
    expect(dataOf(s).with.p0).toEqual([]);
  });

  it("pays the traveller 10 for the most places, also when level", () => {
    const s = game();
    dataOf(s).with.p0 = ["traveller"];
    expect(bonus(s, 0)).toBe(0);
    claimed(s, "p0", "denver-santafe");
    claimed(s, "p1", "helena-omaha");
    expect(bonus(s, 0)).toBe(10);
    claimed(s, "p1", "duluth-omaha");
    expect(bonus(s, 0)).toBe(0);
    expect(bonus(s, 1)).toBe(0);
  });

  it("pays the magnate 10 for joining a west coast city to an east coast city", () => {
    const s = game();
    dataOf(s).with.p0 = ["magnate"];
    claimed(s, "p0", "seattle-helena", "helena-duluth", "duluth-toronto", "toronto-pittsburgh");
    expect(bonus(s, 0)).toBe(0);
    claimed(s, "p0", "newyork-pittsburgh");
    expect(bonus(s, 0)).toBe(10);
  });

  it("lets the auditor double the best completed ticket of 10 or less", () => {
    const s = game();
    dataOf(s).with.p0 = ["auditor"];
    s.players[0]!.commissions = ["denver>elpaso", "duluth>elpaso", "denver>pittsburgh"]; // 4, 10, 11
    expect(bonus(s, 0)).toBe(0);
    claimed(s, "p0", "denver-santafe", "santafe-elpaso", "denver-omaha", "omaha-chicago", "chicago-pittsburgh");
    expect(bonus(s, 0)).toBe(4);
    claimed(s, "p0", "duluth-omaha");
    expect(bonus(s, 0)).toBe(10);
  });
});
