import { describe, expect, it } from "vitest";
import { france, MARKERS } from "../../shared/expansions/france.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { cheapestWay } from "../../shared/expansions/france-ways.ts";
import type { Table } from "../../shared/expansion.ts";
import { ADDONS } from "../../shared/expansions/index.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const voyage = { chart: "france", addons: [] };

it("has a sound chart", () => expect(chartFaults(france.chart!)).toEqual([]));
it("can be played with every add-on", { timeout: 60_000 }, () => { play({ ...voyage, addons: ADDONS.map((a) => a.id) }, 3, 11, true); });
it.each([2,3,4,5])("can be played by %i", { timeout: 120_000 }, (n) => {
  for (const seed of [3, 8]) for (const wild of [false, true]) play(voyage, n, seed, wild);
});

function start(n: number, id: string): { s: GameState; me: string } {
  const s = createGame(seats(n), 4, voyage);
  s.phase = "playing";
  for (const p of s.players) { p.commissions = p.offer!.slice(0, 2); p.offer = null; }
  const p = s.players[s.turn]!;
  p.hand = { plum: 9, pearl: 9, azure: 9, amber: 9, copper: 9, jet: 9, coral: 9, kelp: 9, moon: 9 };
  expect(s.twists[id]).toBeDefined();
  return { s, me: p.id };
}
const draw = (s: GameState, me: string) => act(act(s, me, { type: "blind" }), me, { type: "blind" });
const act = (s: GameState, me: string, action: Action) => {
  const r = applyAction(freeze(s), me, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

/** Claims the shortest way for each of the player's tickets. */
function joinAll(s: GameState, me: string) {
  const { lanes, commissions } = france.chart!;
  const t = { lanesAt: (id: string) => lanes.filter((l) => l.from === id || l.to === id) } as unknown as Table;
  for (const id of s.players.find((p) => p.id === me)!.commissions) {
    const { from, to } = commissions.find((c) => c.id === id)!;
    for (const l of cheapestWay(t, from, to, (lane) => lane.length)!.lanes) s.lit[l.id] = me;
  }
}

describe("charting", () => {
  const lanes = france.chart!.lanes;
  const blank = lanes.filter((l) => l.tags?.includes("track-bed"));
  interface Data { charted: Record<string, string>; owing: string | null; page: number }
  const data = (s: GameState) => s.twists.france as Data;

  it("has 64 track pieces", () => expect(8 * MARKERS.reduce((a, b) => a + b, 0)).toBe(64));

  it("shuts uncharted lanes, not the others", () => {
    const { s, me } = start(4, "france");
    const { light } = viewFor(s, me).legal;
    expect(blank.every((l) => light[l.id] === undefined && l.length > 1)).toBe(true);
    expect(lanes.filter((l) => !blank.includes(l)).every((l) => light[l.id])).toBe(true);
    expect(viewFor(s, me).closed).toEqual([]);
  });

  it("makes whoever draws chart a lane, which then takes that cargo", () => {
    const { s, me } = start(4, "france");
    const drawn = draw(s, me);
    const { choices, must } = viewFor(drawn, me).legal;
    expect(must).toBe(true);
    expect(choices).toHaveLength(9);
    expect(choices.at(-1)!.id).toBe("france/more");
    const more = act(drawn, me, { type: "choose", id: "france/more" });
    expect(viewFor(more, me).legal.choices[0]!.id).not.toBe(choices[0]!.id);
    const [cargo, lane] = choices[0]!.id.slice("france/".length).split(" ") as [string, string];
    const done = act(drawn, me, { type: "choose", id: choices[0]!.id });
    expect(viewFor(done, me).cargo[lane]).toBe(cargo);
    expect(done.turn).not.toBe(s.turn);
    done.players[done.turn]!.hand.moon = 9;
    expect(viewFor(done, done.players[done.turn]!.id).legal.light[lane]).toBeDefined();
  });

  it("leafs through every lane and never offers a marker that is used up", () => {
    const { s, me } = start(4, "france");
    const used = blank.filter((l) => l.length === 2).slice(0, MARKERS[2]);
    for (const l of used) data(s).charted[l.id] = "coral";
    const ids = (from: GameState) => {
      const seen = new Set<string>();
      let at = draw(from, me);
      for (let i = 0; i < 80; i++) {
        for (const c of viewFor(at, me).legal.choices) seen.add(c.id);
        at = act(at, me, { type: "choose", id: "france/more" });
      }
      return [...seen].filter((id) => id !== "france/more").map((id) => id.slice(7).split(" ") as [string, string]);
    };
    const short = (list: [string, string][]) => list.filter(([cargo, lane]) => cargo === "coral" && lanes.find((l) => l.id === lane)!.length === 2);
    const all = ids(structuredClone(s));
    expect(new Set(all.map(([, lane]) => lane)).size).toBe(blank.length - used.length);
    expect(short(all)).toEqual([]);
    s.lit[used[0]!.id] = me; // lighting the lane frees its marker
    expect(short(ids(s)).length).toBeGreaterThan(0);
  });

  // it("charts one lane of a pair with 3 players", () => {
  //   const { s, me } = start(3, "france");
  //   const [a, b] = blank.filter((l) => l.side && blank.some((o) => o.id === `${l.id}-2` || `${o.id}-2` === l.id));
  //   data(s).charted[a!.id] = "kelp";
  //   expect(viewFor(s, me).closed).toContain(b!.id);
  // });

  it("skips the choice when everything is charted", () => {
    const { s, me } = start(4, "france");
    for (const l of blank) data(s).charted[l.id] = "plum";
    expect(draw(s, me).turn).not.toBe(s.turn);
  });

  it("scores the longest path and most tickets", () => {
    const { s, me } = start(3, "france");
    joinAll(s, me);
    s.phase = "over";
    const mine = viewFor(s, me).final!.find((f) => f.player === me)!;
    expect(mine.pathBonus).toBe(10);
    expect(mine.bonuses).toEqual([{ label: "Most tickets", points: 15 }]);
  });
});
