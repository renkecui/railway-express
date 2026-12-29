import { describe, expect, it } from "vitest";
import { ADDONS, seatsFor } from "../../shared/expansions/index.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { play, seats } from "./harness.ts";

const on = (chart: string) => ({ chart, addons: ["mystery-passengers"] });
interface Data { carries: Record<string, string>; advised: string[]; looking: { player: string; ids: string[] } | null }
const dataOf = (s: GameState) => s.twists!["mystery-passengers"] as Data;

function game(n = 3): GameState {
  const s = createGame(seats(n), 11, on(""));
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [] });
  return s;
}
const bonus = (s: GameState, i: number) => viewFor({ ...s, phase: "over" }, "p0").final![i]!.bonuses[0]!.points;

describe("mystery-passengers", () => {
  it.each(["", "stay-at-home", "india"])("plays on chart '%s'", (chart) => {
    for (const n of [2, 4]) for (const wild of [false, true]) for (const seed of [3, 8]) play(on(chart), n, seed, wild);
  });
  it("plays with 5", () => { for (const wild of [false, true]) play(on(""), 5, 3, wild); });

  it.each(["", "stay-at-home", "india", "switzerland"])("plays with every other add-on on chart '%s'", { timeout: 60_000 }, (chart) => {
    const voyage = { chart, addons: ADDONS.map((a) => a.id) };
    const { min, max } = seatsFor(voyage);
    for (let n = min; n <= max; n++) for (const wild of [false, true]) play(voyage, n, 5, wild);
  });

  it("deals different passengers and shows each only to its owner", () => {
    const s = game(5);
    expect(new Set(Object.values(dataOf(s).carries)).size).toBe(5);
    Object.assign(dataOf(s).carries, { p0: "hermit", p1: "banker" });
    expect(viewFor(s, "p0").extras.status).toContain("Hermit");
    expect(JSON.stringify(viewFor(s, "p0"))).not.toContain("Banker");
  });

  it("gives advice once: one of the top five, without using the turn", () => {
    const s = game();
    const top = s.pile.slice(0, 5), size = s.pile.length;
    const looking = applyAction(s, "p0", { type: "choose", id: "mystery-passengers/advice" });
    if (!looking.ok) throw new Error(looking.error);
    expect(viewFor(looking.state, "p0").legal).toMatchObject({ must: true, blind: false });
    expect(viewFor(looking.state, "p0").legal.choices.map((c) => c.id)).toEqual(top.map((id) => `mystery-passengers/${id}`));
    expect(viewFor(looking.state, "p1").legal.choices).toEqual([]);
    const taken = applyAction(looking.state, "p0", { type: "choose", id: `mystery-passengers/${top[2]}` });
    if (!taken.ok) throw new Error(taken.error);
    expect(taken.state.players[0]!.commissions).toEqual([top[2]]);
    expect(taken.state.pile).toHaveLength(size - 1);
    expect(taken.state.turn).toBe(0);
    expect(viewFor(taken.state, "p0").legal.choices).toEqual([]);
  });

  it("pays for wishes that come true", () => {
    const s = game();
    Object.assign(dataOf(s).carries, { p0: "carrier", p1: "engineer", p2: "lamplighter" });
    expect([0, 1, 2].map((i) => bonus(s, i))).toEqual([0, 0, 6]); // nobody has a lane; everyone is level on lanterns
    s.lit["fogmere-merrow"] = s.lit["fogmere-brack"] = "p0";
    s.lit["wrenhaven-merrow"] = "p1";
    s.players[0]!.lanterns = 25;
    expect([0, 1, 2].map((i) => bonus(s, i))).toEqual([8, 5, 0]);
    s.lit["pellin-farrow"] = s.lit["ombry-pellin"] = "p2";
    expect(bonus(s, 0)).toBe(8); // level
    Object.assign(dataOf(s).carries, { p0: "hermit" });
    s.players[0]!.commissions = ["kestrel>brack"];
    expect(bonus(s, 0)).toBe(0);
  });
});
