import { describe, expect, it } from "vitest";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../shared/game.ts";
import { ADDONS, CHARTS, checkVoyage, seatsFor } from "../shared/expansions/index.ts";
import { autoplay } from "../worker/autoplay.ts";

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));

describe("checkVoyage", () => {
  it("accepts what exists, without repeats", () => {
    const [a, b] = ADDONS;
    expect(checkVoyage({ chart: "", addons: [] })).toEqual({ chart: "", addons: [] });
    expect(checkVoyage({ chart: CHARTS[0]!.id, addons: [b!.id, a!.id, a!.id] })).toEqual({ chart: CHARTS[0]!.id, addons: [a!.id, b!.id] });
  });
  it("refuses anything else", () => {
    for (const bad of [undefined, null, 3, "india", [], {}, { chart: "nowhere", addons: [] }, { chart: "__proto__", addons: [] }, { chart: "" }, { chart: "", addons: "x" }, { chart: "", addons: ["india"] }, { chart: "", addons: Array(99).fill(ADDONS[0]!.id) }]) {
      expect(checkVoyage(bad)).toBeNull();
    }
  });
});

it("ids are unique and seats make sense", () => {
  const ids = [...CHARTS, ...ADDONS].map((e) => e.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const { id } of CHARTS) {
    const { min, max } = seatsFor({ chart: id, addons: ADDONS.map((a) => a.id) });
    expect(min).toBeLessThanOrEqual(max);
  }
});

it("carries on with a game stored before there were expansions", () => {
  const { voyage: _, twists: __, owed: ___, ...old } = createGame(seats(3), 7);
  let s = JSON.parse(JSON.stringify(old)) as GameState;
  expect(viewFor(s, "p0").voyage).toEqual({ chart: "", addons: [] });
  for (let n = 0; n < 1000 && waitingOn(s).length > 0; n++) s = autoplay(s, waitingOn(s)[0]!)!;
  expect(viewFor(s, "p0").final).toHaveLength(3);
});

it("refuses choices nobody offered", () => {
  const s = createGame(seats(2), 1);
  for (const id of [undefined, null, {}, "", "india/x", "__proto__"]) {
    expect(applyAction(s, "p0", { type: "choose", id } as never)).toMatchObject({ ok: false });
  }
});
