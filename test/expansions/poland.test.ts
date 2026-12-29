import { describe, expect, it } from "vitest";
import { poland } from "../../shared/expansions/poland.ts";
import { applyAction, createGame, viewFor, type GameState } from "../../shared/game.ts";
import { chartFaults, play, seats } from "./harness.ts";

const chart = poland.chart!;
const voyage = { chart: "poland", addons: [] };
const data = (s: GameState) => s.twists!.poland as { stacks: Record<string, number[]>; cards: Record<string, number[]> };
const between = (a: string, b: string) => chart.lanes.find((l) => [l.from, l.to].includes(a) && [l.from, l.to].includes(b))!.id;

function started(n = 2): GameState {
  let s = createGame(seats(n), 7, voyage);
  for (const p of s.players) {
    const r = applyAction(s, p.id, { type: "keep", commissions: p.offer!.slice(0, 2) });
    if (!r.ok) throw new Error(r.error);
    s = r.state;
  }
  for (const p of s.players) { p.hand.moon = 40; p.lanterns = 30; }
  return s;
}
function light(s: GameState, who: number, a: string, b: string): GameState {
  const r = applyAction({ ...s, turn: who, round: 1 }, `p${who}`, { type: "light", lane: between(a, b), cargo: "moon" });
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe("Poland", () => {
  it("has a sound chart", () => expect(chartFaults(chart)).toEqual([]));

  it("has seven countries with 20 cards, each one place with a route or more for every card, and no route between two", () => {
    const { stacks } = data(createGame(seats(2), 7, voyage));
    const countries = chart.islands.filter((i) => i.tags).map((i) => i.id);
    expect(countries.sort()).toEqual(Object.keys(stacks).sort());
    expect(Object.values(stacks).flat()).toHaveLength(20);
    for (const c of countries) expect(chart.lanes.filter((l) => l.from === c || l.to === c).length).toBeGreaterThanOrEqual(stacks[c]!.length);
    for (const l of chart.lanes) expect(countries.includes(l.from) && countries.includes(l.to)).toBe(false);
  });

  it.each([2, 3, 4])("can be played by %i", { timeout: 60_000 }, (n) => {
    for (const seed of [3, 8]) { play(voyage, n, seed); play(voyage, n, seed, true); }
  });

  it("deals 4 tickets of 35 and 35 trains", () => {
    const s = createGame(seats(2), 7, voyage);
    expect(viewFor(s, "p0").offer).toMatchObject({ min: 2 });
    expect(viewFor(s, "p0").offer!.commissions).toHaveLength(4);
    expect(s.players[0]!.lanterns).toBe(35);
    expect(chart.commissions).toHaveLength(35);
  });

  it("closes the second route of a double with few players, except towards another country", () => {
    const abroad = (id: string) => chart.islands.find((i) => i.id === id)!.tags !== undefined;
    const pairs = chart.lanes.filter((l) => l.side === 1);
    const inside = pairs.find((l) => !abroad(l.from) && !abroad(l.to))!, border = pairs.find((l) => abroad(l.from) !== abroad(l.to))!;
    const second = (n: number, lane: typeof inside, who: number) => {
      const s = started(n);
      s.lit[lane.id.replace(/-2$/, "")] = "p0";
      s.turn = who;
      return applyAction(s, `p${who}`, { type: "light", lane: lane.id, cargo: "moon" }).ok;
    };
    expect([2, 3, 4].map((n) => second(n, inside, 1))).toEqual([false, false, true]);
    expect([2, 3, 4].map((n) => second(n, border, 1))).toEqual([true, true, true]);
    expect(second(2, border, 0)).toBe(false); // never both for one player
  });

  it("pays when a network joins two countries, and again for a third", () => {
    let s = light(started(), 0, "germany", "gorzow");
    s = light(s, 0, "gorzow", "zielona");
    expect(data(s).cards.p0).toEqual([]);
    s = light(s, 0, "zielona", "czechia");
    expect([...data(s).cards.p0!].sort((a, b) => a - b)).toEqual([7, 10]);
    s = light(s, 0, "zielona", "wroclaw");
    s = light(s, 0, "wroclaw", "opole");
    s = light(s, 0, "opole", "katowice"); // nothing new
    expect(data(s).cards.p0).toHaveLength(2);
    s = light(s, 0, "katowice", "slovakia"); // a third country: all three give a card
    expect([...data(s).cards.p0!].sort((a, b) => a - b)).toEqual([4, 6, 7, 7, 10]);
    expect(data(s).stacks).toMatchObject({ germany: [3], czechia: [4, 2], slovakia: [4, 2] });
    const final = viewFor({ ...s, phase: "over" }, "p0").final!;
    expect(final[0]!.bonuses).toEqual([{ label: "Country cards", points: 34 }]);
    expect(final[0]!.pathBonus).toBe(0);
  });

  it("gives nothing for linking networks that have already paid, or from empty stacks", () => {
    let s = started();
    s = light(light(light(s, 0, "lithuania", "suwalki"), 0, "suwalki", "bialystok"), 0, "bialystok", "belarus");
    expect([...data(s).cards.p0!].sort()).toEqual([6, 7]);
    s = light(light(light(s, 0, "ukraine", "rzeszow"), 0, "rzeszow", "krakow"), 0, "krakow", "slovakia");
    expect(data(s).cards.p0).toHaveLength(4);
    s = light(light(s, 0, "bialystok", "siedlce"), 0, "siedlce", "lublin");
    s = light(s, 0, "lublin", "rzeszow");
    expect(data(s).cards.p0).toHaveLength(4);
    expect(data(s).stacks.lithuania).toEqual([]);
    s.lit["lithuania-suwalki-2"] = "p1";
    s = light(light(s, 1, "olsztyn", "suwalki"), 1, "olsztyn", "russia");
    expect(data(s).cards.p1).toEqual([7]); // Russia only
  });
});
