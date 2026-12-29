import { describe, expect, it } from "vitest";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../shared/game.ts";
import { ADDON_LISTINGS, listing, MAP_LISTINGS, seatsFor } from "../shared/catalogue.ts";
import { ADDONS, CHARTS, checkVoyage } from "../shared/expansions/index.ts";
import { definitionOf, download, themeOf } from "../web/expansions.ts";
import { CLASHES, OFFERED_ADDONS, savedVoyage, WITHHELD } from "../shared/withheld.ts";
import { autoplay } from "../worker/autoplay.ts";

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));

describe("checkVoyage", () => {
  it("accepts what is on offer, without repeats", () => {
    const [a, b] = OFFERED_ADDONS.map((l) => l.id) as [string, string];
    expect(checkVoyage({ chart: "", addons: [] })).toEqual({ chart: "", addons: [] });
    expect(checkVoyage({ chart: "india", addons: [b, a, a] })).toEqual({ chart: "india", addons: [a, b] });
  });
  it("accepts every map with every add-on, except what is withheld", () => {
    for (const chart of ["", ...CHARTS.map((e) => e.id)]) {
      expect(checkVoyage({ chart, addons: [] }) !== null, chart).toBe(!(chart in WITHHELD));
      for (const { id } of ADDONS) {
        const allowed = !(chart in WITHHELD) && !(id in WITHHELD) && !CLASHES.some((c) => c.chart === chart && c.addon === id);
        expect(checkVoyage({ chart, addons: [id] }) !== null, `${chart} with ${id}`).toBe(allowed);
      }
    }
  });
  it("names only things that exist", () => {
    for (const id of [...Object.keys(WITHHELD), ...CLASHES.flatMap((c) => [c.chart, c.addon])]) expect(listing(id).id).toBe(id);
  });
  it("a saved lobby loses a withheld choice, but a saved game goes on", () => {
    const home = { chart: "", addons: [] }, fine = { chart: "india", addons: ["storehouses"] };
    expect(savedVoyage(undefined, false)).toEqual(home);
    expect(savedVoyage(fine, false)).toEqual(fine);
    for (const old of [{ chart: "pennsylvania", addons: [] }, { chart: "", addons: ["storm-dice"] }, { chart: "stay-at-home", addons: ["storehouses"] }]) {
      expect(savedVoyage(old, false)).toEqual(home);
      expect(savedVoyage(old, true)).toEqual(old);
      const saved = JSON.parse(JSON.stringify(createGame(seats(3), 1, old))) as GameState;
      expect(viewFor(saved, "p0").voyage).toEqual(old);
      expect(waitingOn(saved).length).toBeGreaterThan(0);
    }
  });
  it("refuses anything else", () => {
    for (const bad of [undefined, null, 3, "india", [], {}, { chart: "nowhere", addons: [] }, { chart: "__proto__", addons: [] }, { chart: "" }, { chart: "", addons: "x" }, { chart: "", addons: ["india"] }, { chart: "", addons: Array(99).fill(ADDONS[0]!.id) }]) {
      expect(checkVoyage(bad)).toBeNull();
    }
  });
});

it("the catalogue matches the full definitions", () => {
  expect(MAP_LISTINGS.map((l) => l.id)).toEqual(CHARTS.map((e) => e.id));
  expect(ADDON_LISTINGS.map((l) => l.id)).toEqual(ADDONS.map((e) => e.id));
  for (const e of [...CHARTS, ...ADDONS]) expect(e).toMatchObject(listing(e.id));
  for (const e of CHARTS) expect(e.chart).toBeDefined();
});

it("the browser can download every expansion, and a look for every map", async () => {
  const all = [...CHARTS, ...ADDONS].map((e) => e.id);
  await Promise.all([download(all, ""), ...CHARTS.map((e) => download([], e.id))]);
  for (const id of all) expect(definitionOf(id).id).toBe(id);
  for (const { id } of CHARTS) expect(themeOf(id).Ground).toBeDefined();
});

it("ids are unique and seats make sense", () => {
  const ids = [...CHARTS, ...ADDONS].map((e) => e.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const { id } of CHARTS) {
    const { min, max } = seatsFor({ chart: id, addons: ADDONS.map((a) => a.id) });
    expect(min).toBeLessThanOrEqual(max);
  }
});

it("refuses choices nobody offered", () => {
  const s = createGame(seats(2), 1);
  for (const id of [undefined, null, {}, "", "india/x", "__proto__"]) {
    expect(applyAction(s, "p0", { type: "choose", id } as never)).toMatchObject({ ok: false });
  }
});
