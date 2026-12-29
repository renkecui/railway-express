import { describe, expect, it } from "vitest";
import { COMPANIES, ESTATE, pennsylvania } from "../../shared/expansions/pennsylvania.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { cheapestWay } from "../../shared/expansions/france-ways.ts";
import type { Table } from "../../shared/expansion.ts";
import { ADDONS } from "../../shared/expansions/index.ts";
import { chartFaults, freeze, play, seats } from "./harness.ts";

const voyage = { chart: "pennsylvania", addons: [] };

it("has a sound chart", () => expect(chartFaults(pennsylvania.chart!)).toEqual([]));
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
const act = (s: GameState, me: string, action: Action) => {
  const r = applyAction(freeze(s), me, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

/** Claims the shortest way for each of the player's tickets. */
function joinAll(s: GameState, me: string) {
  const { lanes, commissions } = pennsylvania.chart!;
  const t = { lanesAt: (id: string) => lanes.filter((l) => l.from === id || l.to === id) } as unknown as Table;
  for (const id of s.players.find((p) => p.id === me)!.commissions) {
    const { from, to } = commissions.find((c) => c.id === id)!;
    for (const l of cheapestWay(t, from, to, (lane) => lane.length)!.lanes) s.lit[l.id] = me;
  }
}

describe("shares", () => {
  const lanes = pennsylvania.chart!.lanes;
  const both = lanes.find((l) => l.tags?.length === 2)!, single = lanes.find((l) => l.tags?.length === 1 && !l.tags.includes("ferry"))!, none = lanes.find((l) => !l.tags)!;
  interface Data { taken: Record<string, { by: string; lot?: number }[]>; owing: unknown }
  const data = (s: GameState) => s.twists.pennsylvania as Data;
  const light = (s: GameState, me: string, lane: string) => act(s, me, { type: "light", lane, cargo: "moon" });
  it("hides what the others hold until the end", () => {
    const { s } = start(2, "pennsylvania");
    data(s).taken.keystone = [{ by: "p0" }, { by: "p1" }, { by: ESTATE, lot: 0.5 }];
    const shown = (who: string, phase: GameState["phase"]) => viewFor({ ...s, phase }, who).extras;
    expect(shown("p0", "playing").tallies.map((t) => t.value)).toEqual(["Keystone 1", "1 face down"]);
    expect(shown("p0", "playing").status).toContain("The estate holds 1 face down.");
    expect(shown("p0", "over").tallies.map((t) => t.value)).toEqual(["Keystone 1", "Keystone 1"]);
  });

  it("asks a locomotive for the ferries to Ontario", () => {
    const { s, me } = start(3, "pennsylvania");
    const ferry = lanes.find((l) => l.tags?.includes("ferry"))!;
    expect(viewFor(s, me).legal.light[ferry.id]!.every((o) => o.moonCount > 0)).toBe(true);
    expect(Object.values(data(light(s, me, ferry.id)).taken).flat()).toEqual([]);
  });

  const row = (s: GameState, who: string) => viewFor({ ...s, phase: "over" }, who).final!.find((f) => f.player === who)!;

  it("has 60 shares, and every tag is a company", () => {
    expect(COMPANIES.reduce((sum, c) => sum + c.shares, 0)).toBe(60);
    for (const tag of lanes.flatMap((l) => l.tags ?? []).filter((t) => t !== "ferry")) expect(COMPANIES.map((c) => c.tag)).toContain(tag);
  });

  it("asks only when there is a choice", () => {
    const { s, me } = start(3, "pennsylvania");
    const asked = light(s, me, both.id);
    expect(viewFor(asked, me).legal).toMatchObject({ must: true });
    expect(viewFor(asked, me).legal.choices.map((c) => c.id)).toEqual(expect.arrayContaining(both.tags!.map((t) => `pennsylvania/${t}`)));
    const done = act(asked, me, { type: "choose", id: `pennsylvania/${both.tags![1]}` });
    expect(data(done).taken[both.tags![1]!]).toEqual([{ by: me }]);
    expect(done.turn).not.toBe(s.turn);
    expect(data(light(s, me, single.id)).taken[single.tags![0]!]).toEqual([{ by: me }]);
    expect(Object.values(data(light(s, me, none.id)).taken).flat()).toEqual([]);
  });

  it("offers only what is left", () => {
    const { s, me } = start(3, "pennsylvania");
    const gone = COMPANIES.find((c) => c.tag === both.tags![0])!;
    data(s).taken[gone.tag] = Array.from({ length: gone.shares }, () => ({ by: "p0" }));
    expect(data(light(s, me, both.id)).taken[both.tags![1]!]).toEqual([{ by: me }]);
  });

  it("ranks holders, the earlier investor first between equals", () => {
    const { s } = start(4, "pennsylvania");
    data(s).taken.keystone = ["p1", "p0", "p0", "p1", "p2"].map((by) => ({ by }));
    data(s).taken.oil = ["p3", "p2"].map((by) => ({ by }));
    const shares = ["p0", "p1", "p2", "p3"].map((p) => row(s, p).bonuses.find((b) => b.label === "Shares")!.points);
    expect(shares).toEqual([21, 30, 14 + 2, 4]);
  });

  it("gives the estate a share with 2 players and counts half of them", () => {
    const { s, me } = start(2, "pennsylvania");
    const mine = act(light(s, me, both.id), me, { type: "choose", id: `pennsylvania/${both.tags![0]}` });
    const after = data(mine).owing ? act(mine, me, { type: "choose", id: `pennsylvania/${both.tags![1]}` }) : mine;
    expect(Object.values(data(after).taken).flat().filter((x) => x.by === ESTATE)).toHaveLength(1);
    const end = structuredClone(s);
    data(end).taken.potomac = [{ by: ESTATE, lot: 0.9 }, { by: ESTATE, lot: 0.1 }, { by: ESTATE, lot: 0.2 }, { by: "p0" }];
    expect(row(end, "p0").bonuses.find((b) => b.label === "Shares")!.points).toBe(14);
  });

  it("scores 15 for most tickets and nothing for the longest path", () => {
    const { s, me } = start(3, "pennsylvania");
    joinAll(s, me);
    expect(row(s, me)).toMatchObject({ pathBonus: 0 });
    expect(row(s, me).bonuses).toContainEqual({ label: "Most tickets", points: 15 });
  });
});
