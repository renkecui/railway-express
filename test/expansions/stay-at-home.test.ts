import { describe, expect, it } from "vitest";
import { ADDONS } from "../../shared/expansions/index.ts";
import { stayAtHome } from "../../shared/expansions/stay-at-home.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { chartFaults, play, seats } from "./harness.ts";

const voyage = { chart: "stay-at-home", addons: [] };

/** p0 is to move, holds plenty and has no commissions; p1 owns Bunk Beds to Laundry (3 azure, family). */
function game(n = 4): GameState {
  const s = createGame(seats(n), 7, voyage);
  s.phase = "playing";
  s.first = s.turn = 0;
  for (const p of s.players) Object.assign(p, { offer: null, commissions: [], hand: { coral: 2, amber: 2, kelp: 2, azure: 2, pearl: 2, plum: 2, moon: 2 } });
  s.lit["bunks-laundry"] = "p1";
  return s;
}
const join = (s: GameState, player: string, lane = "bunks-laundry") => applyAction(s, player, { type: "choose", id: `stay-at-home/${lane}` });
const must = (r: ReturnType<typeof applyAction>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("stay-at-home", () => {
  it("has a sound chart", () => expect(chartFaults(stayAtHome.chart!)).toEqual([]));
  it.each([2, 3, 4])("can be played by %i", (n) => {
    for (const wild of [false, true]) for (const seed of [3, 8]) play(voyage, n, seed, wild);
  });

  it.each([2, 3, 4])("plays with every add-on on chart 'stay-at-home', %i players", (n) => {
    for (const wild of [false, true]) play({ chart: "stay-at-home", addons: ADDONS.map((a) => a.id) }, n, 5, wild);
  });

  it("lets a rival join a lit family lane for a card and a lantern, as a turn", () => {
    const s = must(join(game(), "p0"));
    expect(s.players[0]).toMatchObject({ lanterns: 29, lanePoints: 0, hand: { azure: 1, moon: 2 } });
    expect(s.turn).toBe(1);
    expect(s.lit["bunks-laundry"]).toBe("p1");
    expect(viewFor(s, "p0").shared).toEqual(["bunks-laundry"]);
    expect(viewFor(s, "p2").shared).toEqual([]);
  });

  it("takes moonlight if the cargo is missing, and nothing without either", () => {
    const s = game();
    s.players[0]!.hand.azure = 0;
    expect(must(join(s, "p0")).players[0]!.hand.moon).toBe(1);
    s.players[0]!.hand.moon = 0;
    expect(join(s, "p0").ok).toBe(false);
  });

  it("counts a joined lane for commissions but not for the longest path", () => {
    const s = game();
    s.lit["trunk-bunks"] = "p0";
    s.lit["laundry-kitchen"] = "p0";
    s.players[0]!.commissions = ["bunks>kitchen"];
    expect(viewFor(s, "p0").commissions[0]!.done).toBe(false);
    const after = must(join(s, "p0"));
    expect(viewFor(after, "p0").commissions[0]!.done).toBe(true);
    after.phase = "over";
    expect(viewFor(after, "p0").final![0]).toMatchObject({ commissionPoints: 5, longestPath: 3 });
  });

  it("has as many spaces as its length, the owner's included", () => {
    let s = game();
    s = must(join(s, "p0"));
    s.turn = 2;
    s = must(join(s, "p2"));
    expect(join(s, "p3").ok).toBe(false);
  });

  it("is not for the owner, other lanes or places already joined", () => {
    const s = game();
    s.turn = 1;
    expect(join(s, "p1").ok).toBe(false);
    s.turn = 0;
    s.lit["bath-landing"] = "p1";
    expect(join(s, "p0", "bath-landing").ok).toBe(false);
    s.lit["bunks-bath"] = s.lit["bath-laundry"] = "p0";
    expect(join(s, "p0").ok).toBe(false);
  });
});
