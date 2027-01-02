import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CHART, ISLANDS } from "../shared/chart.ts";
import { drawingOf } from "../web/geometry.ts";
import { placeWith } from "../web/landmarks.tsx";
import { HOME_LANDMARKS } from "../web/landmarksHome.ts";
import { inkOf, roomOf } from "./landmarkRoom.ts";

describe("the home map's landmarks", () => {
  it("draw every city, and only cities", () => {
    expect(Object.keys(HOME_LANDMARKS).sort()).toEqual(ISLANDS.map((i) => i.id).sort());
    for (const landmark of Object.values(HOME_LANDMARKS)) expect(landmark.sight).not.toBe("");
  });

  it("are drawn without arcs, so every outline can be followed", () => {
    for (const landmark of Object.values(HOME_LANDMARKS)) for (const part of landmark.parts) expect(part.d).toMatch(/^[MLHVCSQTZmlhvcsqtz\d\s.,-]+$/);
  });

  it("keep within 22 units of their city, as a theme's Place must", () => {
    for (const [id, landmark] of Object.entries(HOME_LANDMARKS)) {
      const far = Math.max(...inkOf(landmark, { x: 0, y: 0 }).map((d) => Math.hypot(d.x, d.y) + d.r));
      expect(far, id).toBeLessThanOrEqual(22);
    }
  });

  it("keep at least 1 unit from every train with every route claimed, from every name and from every other city", () => {
    const tight = roomOf(CHART, HOME_LANDMARKS).filter((r) => r.gap < 1);
    expect(tight).toEqual([]);
  });

  it("are decoration, so a screen reader reads the city's name instead", () => {
    const Place = placeWith(HOME_LANDMARKS);
    const city = drawingOf(CHART).islands.find((i) => i.id === "seattle")!;
    const html = renderToStaticMarkup(createElement(Place, { island: city }));
    expect(html).toMatch(/^<g class="landmark" aria-hidden="true"/);
    expect(html).not.toMatch(/<(text|title|desc)/);
  });

  it("leave a city without a drawing as a plain city", () => {
    const Place = placeWith({});
    const city = drawingOf(CHART).islands[0]!;
    expect(renderToStaticMarkup(createElement(Place, { island: city }))).toBe(`<path class="shore" d="${city.shore}"></path>`);
  });
});

describe("the room check", () => {
  it("finds a landmark that covers a name", () => {
    // Moved onto the middle of its own name.
    const seattle = drawingOf(CHART).islands.find((i) => i.id === "seattle")!;
    const onName = { seattle: { ...HOME_LANDMARKS.seattle!, at: [seattle.label.x - seattle.x, seattle.label.y - seattle.y - 4] as const } };
    expect(roomOf(CHART, onName)).toEqual([expect.objectContaining({ city: "seattle", nearest: "the name Seattle" })]);
    expect(roomOf(CHART, onName)[0]!.gap).toBeLessThan(0);
  });

  it("finds a landmark that covers a claimed train", () => {
    const space = drawingOf(CHART).lanes.find((l) => l.id === "vancouver-seattle")!.spaces[0]!;
    const seattle = ISLANDS.find((i) => i.id === "seattle")!;
    const onTrain = { seattle: { ...HOME_LANDMARKS.seattle!, at: [space.x - seattle.x, space.y - seattle.y] as const } };
    expect(roomOf(CHART, onTrain)[0]).toEqual(expect.objectContaining({ nearest: expect.stringMatching(/^route /) }));
  });
});
