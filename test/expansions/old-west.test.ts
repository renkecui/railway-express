import { describe, expect, it } from "vitest";
import { LANE_POINTS } from "../../shared/chart.ts";
import { oldWest } from "../../shared/expansions/old-west.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action } from "../../shared/types.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = oldWest.chart!;
const voyage = { chart: "old-west", addons: [] };
const data = (s: GameState) => s.twists!["old-west"] as {
  towns: Record<string, string>; home: Record<string, string>; asking: unknown; light: { at: string; holder: string | null }; captures: Record<string, number>;
};
const act = (s: GameState, who: string, action: Action) => {
  const r = applyAction(s, who, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const lane = (id: string) => chart.lanes.find((l) => l.id === id)!;
const between = (a: string, b: string) => chart.lanes.find((l) => [l.from, l.to].includes(a) && [l.from, l.to].includes(b))!;

/** Past setup, with homes put where the test wants them and everyone rich in moonlight. */
function started(homes: string[]): GameState {
  let s = createGame(seats(homes.length), 7, voyage);
  for (const p of s.players) s = act(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 3) });
  while (s.phase === "setup") s = act(s, waitingOn(s)[0]!, { type: "choose", id: viewFor(s, waitingOn(s)[0]!).legal.choices[0]!.id });
  const d = data(s);
  d.home = Object.fromEntries(homes.map((h, i) => [`p${i}`, h]));
  d.towns = Object.fromEntries(homes.map((h, i) => [h, `p${i}`]));
  for (const p of s.players) { p.hand = { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 20 }; p.commissions = []; }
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

  it("asks for homes in reverse turn order once commissions are kept", () => {
    let s = createGame(seats(3), 4, voyage);
    expect(viewFor(s, "p0").offer).toMatchObject({ min: 3 });
    for (const p of s.players) {
      expect(viewFor(s, p.id).legal.choices).toEqual([]);
      s = act(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 3) });
    }
    const order: string[] = [];
    while (s.phase === "setup") {
      const [who] = waitingOn(s) as [string];
      const { choices } = viewFor(s, who).legal;
      expect(choices).toHaveLength(8);
      expect(choices.some((c) => c.at === "roswell" || Object.values(data(s).home).includes(c.at!))).toBe(false);
      order.push(who);
      s = act(s, who, { type: "choose", id: choices[0]!.id });
    }
    expect(order).toEqual([2, 1, 0].map((i) => `p${(s.first + i) % 3}`));
    expect(new Set(Object.values(data(s).home)).size).toBe(3);
  });

  it("makes lanes grow from home", () => {
    let s = started(["boise", "tucson"]);
    const far = between("seattle", "portland").id;
    expect(applyAction(s, "p0", { type: "light", lane: far, cargo: "moon" })).toMatchObject({ ok: false, error: expect.stringContaining("Boise") });
    s = decline(light(s, "p0", between("boise", "spokane").id));
    s.turn = 0;
    expect(applyAction(s, "p0", { type: "light", lane: far, cargo: "moon" })).toMatchObject({ ok: false });
    expect(viewFor(s, "p0").legal.light[between("seattle", "spokane").id]).toBeDefined();
    expect(viewFor(s, "p0").legal.blind).toBe(true);
  });

  it("pays the owners of towns instead of the visitor", () => {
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

  it("sells a town for a pair, three at most", () => {
    let s = started(["boise", "tucson"]);
    s.players[0]!.hand.coral = 2; s.players[0]!.hand.kelp = 1;
    s = light(s, "p0", between("boise", "elko").id);
    expect(viewFor(s, "p0").legal).toMatchObject({ must: true });
    expect(viewFor(s, "p0").legal.choices.map((c) => c.id)).toEqual(["old-west/town:elko:coral:coral", "old-west/no-town"]);
    s = act(s, "p0", { type: "choose", id: "old-west/town:elko:coral:coral" });
    expect(data(s).towns.elko).toBe("p0");
    expect(s.players[0]!.hand.coral).toBe(0);
    expect(s.players[s.turn]!.id).toBe("p1");
    data(s).towns.omaha = "p0";
    s = light(s, "p0", between("boise", "spokane").id);
    expect(data(s).asking).toBeNull();
  });

  it("scores the strange light for each capture and for holding it", () => {
    let s = started(["santafe", "elpaso"]);
    s = light(s, "p0", between("santafe", "roswell").id);
    expect(viewFor(s, "p0").legal.choices.some((c) => c.at === "roswell")).toBe(false);
    s = decline(s);
    expect(data(s).light).toEqual({ at: "santafe", holder: "p0" });
    s = decline(light(s, "p1", between("santafe", "elpaso").id));
    expect(data(s).light).toEqual({ at: "elpaso", holder: "p1" });
    const end = viewFor({ ...s, phase: "over" }, "p0").final!;
    const bonus = (who: string, label: string) => end.find((f) => f.player === who)!.bonuses.find((b) => b.label === label)!.points;
    expect([bonus("p0", "Capturing the light"), bonus("p0", "Holding the light")]).toEqual([10, 0]);
    expect([bonus("p1", "Capturing the light"), bonus("p1", "Holding the light")]).toEqual([10, 10]);
  });

  it("gives 15 for the most completed commissions and nothing for the longest path", () => {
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
    expect(a!.bonuses).toContainEqual({ label: "Most commissions", points: 15 });
    expect(b!.bonuses).toContainEqual({ label: "Most commissions", points: 0 });
    expect(a!.pathBonus).toBe(0);
  });
});
