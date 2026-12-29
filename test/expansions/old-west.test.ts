import { describe, expect, it } from "vitest";
import { LANE_POINTS } from "../../shared/chart.ts";
import { oldWest } from "../../shared/expansions/old-west.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = oldWest.chart!;
const voyage = { chart: "old-west", addons: [] };
const data = (s: GameState) => s.twists!["old-west"] as {
  towns: Record<string, string>; home: Record<string, string>; asking: unknown; moving: string | null; light: { at: string; holder: string | null }; captures: Record<string, number>;
};
const act = (s: GameState, who: string, action: Action) => {
  const r = applyAction(s, who, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const lane = (id: string) => chart.lanes.find((l) => l.id === id)!;
const between = (a: string, b: string) => chart.lanes.find((l) => [l.from, l.to].includes(a) && [l.from, l.to].includes(b))!;

/** Past setup, with homes put where the test wants them and everyone rich in locomotives. */
function started(homes: string[]): GameState {
  let s = createGame(seats(homes.length), 7, voyage);
  for (const p of s.players) s = act(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 3) });
  while (s.phase === "setup") s = act(s, waitingOn(s)[0]!, { type: "choose", id: viewFor(s, waitingOn(s)[0]!).legal.choices[0]!.id });
  const d = data(s);
  d.home = Object.fromEntries(homes.map((h, i) => [`p${i}`, h]));
  d.towns = Object.fromEntries(homes.map((h, i) => [h, `p${i}`]));
  for (const p of s.players) { p.hand = { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, copper: 0, jet: 0, moon: 20 }; p.commissions = []; }
  s.turn = s.first = 0;
  return s;
}
const light = (s: GameState, who: string, id: string) => act({ ...s, turn: s.players.findIndex((p) => p.id === who) }, who, { type: "light", lane: id, cargo: "moon" });
const decline = (s: GameState) => (waitingOn(s).length === 1 && data(s).asking ? act(s, waitingOn(s)[0]!, { type: "choose", id: "old-west/no-town" }) : s);
const score = (s: GameState, who: string) => s.players.find((p) => p.id === who)!.lanePoints;

describe("Old West", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));

  it.each([2, 3, 4, 5])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [3, 8]) { play(voyage, n, seed); play(voyage, n, seed, true); }
  });

  it("asks for starting cities in reverse turn order once tickets are kept", () => {
    let s = createGame(seats(3), 4, voyage);
    expect(viewFor(s, "p0").offer).toMatchObject({ min: 3 });
    expect(viewFor(s, "p0").offer!.commissions).toHaveLength(5);
    expect(s.players[0]!.lanterns).toBe(40);
    expect(chart.commissions).toHaveLength(50);
    for (const p of s.players) {
      expect(viewFor(s, p.id).legal.choices).toEqual([]);
      s = act(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 3) });
    }
    const order: string[] = [];
    while (s.phase === "setup") {
      const [who] = waitingOn(s) as [string];
      const { choices } = viewFor(s, who).legal;
      expect(choices).toHaveLength(chart.islands.length - 1 - order.length);
      expect(choices.some((c) => c.at === "roswell" || Object.values(data(s).home).includes(c.at!))).toBe(false);
      order.push(who);
      s = act(s, who, { type: "choose", id: choices[0]!.id });
    }
    expect(order).toEqual([2, 1, 0].map((i) => `p${(s.first + i) % 3}`));
    expect(new Set(Object.values(data(s).home)).size).toBe(3);
  });

  it("makes routes grow from home", () => {
    let s = started(["boise", "tucson"]);
    const far = between("seattle", "portland").id;
    expect(applyAction(s, "p0", { type: "light", lane: far, cargo: "moon" })).toMatchObject({ ok: false, error: expect.stringContaining("Boise") });
    s = decline(light(s, "p0", between("boise", "spokane").id));
    s.turn = 0;
    expect(applyAction(s, "p0", { type: "light", lane: far, cargo: "moon" })).toMatchObject({ ok: false });
    expect(viewFor(s, "p0").legal.light[between("seattle", "spokane").id]).toBeDefined();
    expect(viewFor(s, "p0").legal.blind).toBe(true);
  });

  it("pays the owners of cities instead of the visitor", () => {
    const way = between("boise", "elko"), points = LANE_POINTS[way.length]!;
    let s = light(started(["boise", "elko", "tucson"]), "p0", way.id);
    expect([score(s, "p0"), score(s, "p1")]).toEqual([points, points]); // one town each
    s = started(["boise", "elko", "tucson"]);
    data(s).towns.elko = "p0"; data(s).home.p1 = "reno"; data(s).towns.reno = "p1";
    expect(score(light(s, "p0", way.id), "p0")).toBe(2 * points); // both his
    s = started(["spokane", "boise", "tucson"]);
    data(s).towns = { boise: "p1", elko: "p2" }; data(s).home = { p0: "elko", p1: "boise", p2: "tucson" };
    s = light(s, "p0", way.id);
    expect([score(s, "p0"), score(s, "p1"), score(s, "p2")]).toEqual([0, points, points]);
  });

  it("sells a city for a pair, three at most", () => {
    let s = started(["boise", "tucson"]);
    s.players[0]!.hand.coral = 2; s.players[0]!.hand.kelp = 1;
    s = light(s, "p0", between("boise", "elko").id);
    expect(viewFor(s, "p0").legal).toMatchObject({ must: true });
    expect(viewFor(s, "p0").legal.choices.map((c) => c.id)).toEqual(["coral:coral", "kelp:moon", "moon:moon"].map((pay) => `old-west/town:elko:${pay}`).concat("old-west/no-town"));
    s = act(s, "p0", { type: "choose", id: "old-west/town:elko:coral:coral" });
    expect(data(s).towns.elko).toBe("p0");
    expect(s.players[0]!.hand.coral).toBe(0);
    expect(s.players[s.turn]!.id).toBe("p1");
    data(s).towns.omaha = "p0";
    s = light(s, "p0", between("boise", "spokane").id);
    expect(data(s).asking).toBeNull();
  });

  it("scores the alien at once for each capture, lets the captor place it, and pays the last holder", () => {
    let s = started(["santafe", "elpaso"]);
    const way = between("santafe", "roswell");
    s = light(s, "p0", way.id);
    expect(viewFor(s, "p0").legal.choices.some((c) => c.at === "roswell")).toBe(false);
    s = decline(s);
    expect(data(s).light).toEqual({ at: "santafe", holder: "p0" }); // the only city p0 controls
    expect(score(s, "p0")).toBe(LANE_POINTS[way.length]! + 10);
    data(s).towns.omaha = "p1";
    s = decline(light(s, "p1", between("santafe", "elpaso").id));
    expect(viewFor(s, "p1").legal).toMatchObject({ must: true });
    expect(viewFor(s, "p1").legal.choices.map((c) => c.id).sort()).toEqual(["old-west/take:elpaso", "old-west/take:omaha"]);
    s = act(s, "p1", { type: "choose", id: "old-west/take:omaha" });
    expect(data(s)).toMatchObject({ light: { at: "omaha", holder: "p1" }, moving: null, captures: { p0: 1, p1: 1 } });
    expect(s.players[s.turn]!.id).toBe("p0");
    const end = viewFor({ ...s, phase: "over" }, "p0").final!;
    expect(end.map((f) => f.bonuses.find((b) => b.label === "Holding the alien")!.points)).toEqual([0, 10]);
  });

  it("does not let the holder capture the alien again", () => {
    let s = decline(light(started(["santafe", "boise"]), "p0", between("santafe", "roswell").id));
    s = decline(light(s, "p0", between("santafe", "amarillo").id));
    expect(data(s).captures).toEqual({ p0: 1 });
  });

  it("asks for a locomotive on every ferry space that shows one", () => {
    const ferry = chart.lanes.find((l) => l.tags?.includes("ferry2"))!;
    const s = started([ferry.from, "omaha"]);
    const ways = (coral: number, moon: number) => {
      Object.assign(s.players[0]!.hand, { coral, moon });
      return (viewFor(s, "p0").legal.light[ferry.id] ?? []).map((o) => [o.cargo, o.cargoCount, o.moonCount]);
    };
    expect(ways(ferry.length, 0)).toEqual([]);
    expect(ways(ferry.length, 1)).toEqual([]);
    expect(ways(ferry.length, 2)).toEqual([["coral", ferry.length - 2, 2]]);
  });

  it("gives 15 for the most completed tickets and nothing for the longest path", () => {
    const s = started(["boise", "tucson"]);
    const c = chart.commissions[0]!;
    s.players[0]!.commissions = [c.id];
    const way = (from: string, seen: string[] = []): string[] | null => {
      if (from === c.to) return [];
      for (const l of chart.lanes.filter((l) => l.from === from || l.to === from)) {
        const next = l.from === from ? l.to : l.from;
        if (seen.includes(next)) continue;
        const rest = way(next, [...seen, from]);
        if (rest) return [l.id, ...rest];
      }
      return null;
    };
    for (const id of way(c.from)!) s.lit[lane(id).id] = "p0";
    const [a, b] = viewFor({ ...s, phase: "over" }, "p0").final!;
    expect(a!.bonuses).toContainEqual({ label: "Most tickets completed", points: 15 });
    expect(b!.bonuses).toContainEqual({ label: "Most tickets completed", points: 0 });
    expect(a!.pathBonus).toBe(0);
  });
});
