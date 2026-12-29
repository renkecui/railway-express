import { describe, expect, it } from "vitest";
import { CARGOES, CHART, COMMISSIONS, ISLANDS, LANES, type Lane } from "../shared/chart.ts";
import { drawingOf } from "../web/geometry.ts";

const pairs = new Map<string, Lane[]>();
for (const l of LANES) pairs.set(`${l.from}>${l.to}`, [...(pairs.get(`${l.from}>${l.to}`) ?? []), l]);

function distance(from: string, to: string): number {
  const best = new Map([[from, 0]]);
  for (let changed = true; changed;) {
    changed = false;
    for (const l of LANES) for (const [a, b] of [[l.from, l.to], [l.to, l.from]] as const) {
      const d = (best.get(a) ?? Infinity) + l.length;
      if (d < (best.get(b) ?? Infinity)) { best.set(b, d); changed = true; }
    }
  }
  return best.get(to) ?? Infinity;
}

/** Counts known from the published US board. */
describe("the US board", () => {
  it("has 36 cities, 78 connections, 100 routes and 30 tickets, all with unique ids", () => {
    expect([ISLANDS.length, pairs.size, LANES.length, COMMISSIONS.length]).toEqual([36, 78, 100, 30]);
    const cities = new Set(ISLANDS.map((i) => i.id));
    for (const list of [ISLANDS, LANES, COMMISSIONS]) expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    for (const { from, to } of [...LANES, ...COMMISSIONS]) expect(cities.has(from) && cities.has(to) && from !== to).toBe(true);
  });

  it("gives every colour 7 routes and 27 spaces, and leaves 44 routes grey", () => {
    for (const cargo of CARGOES) {
      const lanes = LANES.filter((l) => l.cargo === cargo);
      expect([cargo, lanes.length, lanes.reduce((n, l) => n + l.length, 0)]).toEqual([cargo, 7, 27]);
    }
    expect(LANES.filter((l) => l.cargo === null)).toHaveLength(44);
  });

  it("puts the two routes of a double side by side with equal lengths", () => {
    for (const lanes of pairs.values()) {
      expect(lanes.map((l) => l.side)).toEqual(lanes.length === 1 ? [undefined] : [-1, 1]);
      expect(new Set(lanes.map((l) => l.length)).size).toBe(1);
    }
  });

  it("prices tickets at the shortest way, except the five that are printed a little higher", () => {
    const higher = COMMISSIONS.map((c) => [c.id, c.value - distance(c.from, c.to)] as const).filter(([, extra]) => extra !== 0);
    expect(Object.fromEntries(higher)).toEqual({
      "sault>oklahoma": 1, "losangeles>chicago": 1, "losangeles>miami": 1, "losangeles>newyork": 1, "seattle>newyork": 2,
    });
  });

  it("draws a space big enough to see for every train", () => {
    for (const l of drawingOf(CHART).lanes) {
      expect(l.spaces).toHaveLength(l.length);
      expect(l.size).toBeGreaterThan(17);
    }
  });
});
