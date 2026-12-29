import { describe, expect, it } from "vitest";
import { CARGOES, COMMISSIONS, ISLANDS, LANES } from "../shared/chart.ts";

const islands = new Map(ISLANDS.map((i) => [i.id, i]));

function distances(from: string) {
  const best = new Map([[from, 0]]);
  for (let changed = true; changed;) {
    changed = false;
    for (const { from: a, to: b, length } of LANES) {
      for (const [x, y] of [[a, b], [b, a]] as const) {
        const d = (best.get(x) ?? Infinity) + length;
        if (d < (best.get(y) ?? Infinity)) { best.set(y, d); changed = true; }
      }
    }
  }
  return best;
}

describe("the sea chart", () => {
  it("has unique ids and lanes between real islands", () => {
    for (const list of [ISLANDS, LANES, COMMISSIONS]) expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    for (const { from, to } of [...LANES, ...COMMISSIONS]) {
      expect(islands.has(from) && islands.has(to) && from !== to).toBe(true);
    }
  });

  it("connects every island, with five beacon ports", () => {
    expect(distances(ISLANDS[0]!.id).size).toBe(ISLANDS.length);
    expect(ISLANDS.filter((i) => i.port)).toHaveLength(5);
  });

  it("prices each commission at its shortest route", () => {
    for (const c of COMMISSIONS) expect([c.id, distances(c.from).get(c.to)]).toEqual([c.id, c.value]);
  });

  it("pairs twin lanes on opposite sides with equal lengths", () => {
    const groups = Map.groupBy(LANES, (l) => `${l.from}>${l.to}`);
    for (const lanes of groups.values()) {
      expect(lanes.length).toBeLessThanOrEqual(2);
      if (lanes.length === 1) expect(lanes[0]!.side).toBeUndefined();
      else {
        expect(lanes.map((l) => l.side).sort()).toEqual([-1, 1]);
        expect(lanes[0]!.length).toBe(lanes[1]!.length);
      }
    }
  });

  it("gives every cargo a similar amount of sea", () => {
    const totals = CARGOES.map((c) => LANES.filter((l) => l.cargo === c).reduce((n, l) => n + l.length, 0));
    expect(Math.max(...totals) - Math.min(...totals)).toBeLessThanOrEqual(4);
  });
});
