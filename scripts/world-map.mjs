/**
 * Turns real coastlines into the cartoon map behind a chart. Run a file in scripts/maps to redraw one.
 * The map is bent so that every city lies under its place on the chart; land data is Natural Earth (public domain).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { feature, mesh } from "topojson-client";

/** What a chart's background has to cover. */
const AREA = { left: -500, top: -500, right: 1500, bottom: 1150 };
const REACH = 190;

/**
 * cities: [longitude, latitude, x, y, looseness?]. Looseness 0 (the default) pins the map to the city; about 1 only pulls it.
 * lakes: rings of [longitude, latitude], for lakes the land data leaves out.
 */
export function drawMap({ cities, lakes = [] }) {
  const bend = bender(cities);
  const world = JSON.parse(readFileSync(createRequire(import.meta.url).resolve("world-atlas/countries-50m.json"), "utf8"));
  const middle = cities.reduce((sum, c) => sum + c[0], 0) / cities.length;
  const window = { left: middle - 75, right: middle + 75, top: -60, bottom: 80 };
  const near = ([lon, lat]) => lon > window.left && lon < window.right && lat > window.top && lat < window.bottom;
  // Longitude jumps at the date line: run it on past 180, then look one turn of the globe either way too.
  const turns = (line) => {
    let round = 0;
    const steady = line.map(([lon, lat], i) => {
      if (i > 0 && Math.abs(lon - line[i - 1][0]) > 180) round += lon < line[i - 1][0] ? 360 : -360;
      return [lon + round, lat];
    });
    return [-360, 0, 360].map((turn) => steady.map(([lon, lat]) => [lon + turn, lat]));
  };

  const rings = feature(world, world.objects.land).features
    .flatMap(({ geometry: g }) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates))
    .map((polygon) => polygon[0]);
  const land = rings.flatMap(turns).map((ring) => shape(cut(ring, window).map(bend)));
  const borders = mesh(world, world.objects.countries, (a, b) => a !== b).coordinates.flatMap(turns)
    .flatMap((line) => runs(line, near)).flatMap((line) => runs(line.map(bend), inArea)).map((run) => curve(simplify(run, 1.5), false));
  return { land: land.join(""), borders: borders.join(""), lakes: lakes.map((ring) => shape(ring.map(bend))).join("") };
}

/** Writes the paths as a module for the web client. */
export function saveMap(file, paths) {
  const lines = Object.entries(paths).map(([name, d]) => `export const ${name} = ${JSON.stringify(d)};`);
  writeFileSync(file, `// Drawn by scripts/world-map.mjs; do not edit by hand.\n${lines.join("\n")}\n`);
}

const inArea = ([x, y]) => x > AREA.left && x < AREA.right && y > AREA.top && y < AREA.bottom;

/** Best straight fit of the cities, plus a pull towards each one that fades with distance. */
function bender(cities) {
  const slant = Math.cos((cities.reduce((sum, c) => sum + c[1], 0) / cities.length) * (Math.PI / 180));
  const flat = cities.map(([lon, lat]) => [lon * slant, lat, 1]);
  const normal = [0, 1, 2].map((i) => [0, 1, 2].map((j) => flat.reduce((sum, p) => sum + p[i] * p[j], 0)));
  const [ax, ay] = [2, 3].map((axis) => solve(normal, [0, 1, 2].map((i) => flat.reduce((sum, p, k) => sum + p[i] * cities[k][axis], 0))));
  const straight = ([lon, lat]) => [ax, ay].map((a) => a[0] * lon * slant + a[1] * lat + a[2]);
  const from = cities.map(straight);
  const pull = (p, q) => Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) / (2 * REACH ** 2));
  const grid = from.map((p, i) => from.map((q, j) => pull(p, q) + (i === j ? 0.02 + (cities[i][4] ?? 0) : 0)));
  const [wx, wy] = [0, 1].map((axis) => solve(grid, from.map((p, i) => cities[i][axis + 2] - p[axis])));
  return (place) => {
    const p = straight(place);
    const pulls = from.map((q) => pull(p, q));
    return [p[0] + pulls.reduce((sum, w, i) => sum + w * wx[i], 0), p[1] + pulls.reduce((sum, w, i) => sum + w * wy[i], 0)];
  };
}

function solve(matrix, right) {
  const m = matrix.map((row, i) => [...row, right[i]]);
  for (let i = 0; i < m.length; i++) {
    const best = m.slice(i).reduce((b, row, k) => (Math.abs(row[i]) > Math.abs(m[b][i]) ? i + k : b), i);
    [m[i], m[best]] = [m[best], m[i]];
    for (let r = 0; r < m.length; r++) {
      if (r === i) continue;
      const times = m[r][i] / m[i][i];
      for (let c = i; c <= m.length; c++) m[r][c] -= times * m[i][c];
    }
  }
  return m.map((row, i) => row[m.length] / row[i]);
}

/** The part of a ring that lies in a box. */
function cut(ring, { left, right, top, bottom }) {
  let points = ring;
  for (const [axis, edge, sign] of [[0, left, 1], [0, right, -1], [1, top, 1], [1, bottom, -1]]) {
    const within = (p) => (p[axis] - edge) * sign >= 0;
    points = points.flatMap((p, i) => {
      const before = points.at(i - 1);
      if (within(p) === within(before)) return within(p) ? [p] : [];
      const t = (edge - before[axis]) / (p[axis] - before[axis]);
      const crossing = [before[0] + (p[0] - before[0]) * t, before[1] + (p[1] - before[1]) * t];
      return within(p) ? [crossing, p] : [crossing];
    });
  }
  return points;
}

/** A closed outline cut to the area; "" if it is too small to see. */
function shape(ring) {
  const points = cut(ring, AREA);
  const area = Math.abs(points.reduce((sum, p, i) => sum + points.at(i - 1)[0] * p[1] - p[0] * points.at(i - 1)[1], 0)) / 2;
  if (area < 60) return "";
  // Start from the two points farthest apart, so that simplifying never collapses the ring.
  const far = points.reduce((b, p, i) => (Math.hypot(p[0] - points[0][0], p[1] - points[0][1]) > Math.hypot(points[b][0] - points[0][0], points[b][1] - points[0][1]) ? i : b), 0);
  return curve([...simplify(points.slice(0, far + 1), 2.2).slice(0, -1), ...simplify([...points.slice(far), points[0]], 2.2).slice(0, -1)], true);
}

/** The unbroken stretches of a line whose points all pass. */
function runs(line, passes) {
  const found = [[]];
  for (const p of line) {
    if (passes(p)) found.at(-1).push(p);
    else if (found.at(-1).length > 0) found.push([]);
  }
  return found.filter((run) => run.length > 1);
}

/** Drops points that lie within `slack` of the line between their neighbours. */
function simplify(points, slack) {
  if (points.length < 3) return points;
  const a = points[0], b = points.at(-1), length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let worst = 0, at = 0;
  points.forEach((p, i) => {
    const off = length === 0 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
    if (off > worst) { worst = off; at = i; }
  });
  if (worst <= slack) return [a, b];
  return [...simplify(points.slice(0, at + 1), slack).slice(0, -1), ...simplify(points.slice(at), slack)];
}

/** Rounds every corner, which is what makes the coast look drawn by hand. */
function curve(points, closed) {
  const say = (p) => `${Math.round(p[0])} ${Math.round(p[1])}`;
  const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  if (!closed) return `M${say(points[0])}${points.slice(1, -1).map((p, i) => `Q${say(p)} ${say(half(p, points[i + 2]))}`).join("")}L${say(points.at(-1))}`;
  return `M${say(half(points.at(-1), points[0]))}${points.map((p, i) => `Q${say(p)} ${say(half(p, points[(i + 1) % points.length]))}`).join("")}Z`;
}
