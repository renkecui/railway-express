/** Where everything on the chart is drawn. Pure and fixed: computed once from the chart data. */
import { ISLANDS, LANES, type Island, type Lane } from "../shared/chart.ts";

export interface Point { x: number; y: number }
export interface DrawnIsland extends Island {
  shore: string;
  /** Middle of the name's baseline. */
  label: Point;
}
/** One space of a route: its middle, and its angle in degrees, never upside down. */
export interface Space extends Point { angle: number }
export interface DrawnLane extends Lane { hit: string; spaces: Space[]; /** Length of one space. */ size: number }

/** Routes stop this far from the middle of a city. */
const SHORE = 17;
const TWIN_GAP = 8;
const MAX_SPACE = 29;

function randomFrom(text: string) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const f = (n: number) => n.toFixed(1);

function closedCurve(points: Point[]) {
  const at = (i: number) => points[(i + points.length) % points.length]!;
  const parts = points.map((p, i) => {
    const before = at(i - 1), next = at(i + 1), after = at(i + 2);
    return `C${f(p.x + (next.x - before.x) / 6)} ${f(p.y + (next.y - before.y) / 6)} ${f(next.x - (after.x - p.x) / 6)} ${f(next.y - (after.y - p.y) / 6)} ${f(next.x)} ${f(next.y)}`;
  });
  return `M${f(points[0]!.x)} ${f(points[0]!.y)}${parts.join("")}Z`;
}

function coast(island: Island) {
  const random = randomFrom(island.id);
  const base = 10 + random() * 2;
  const turn = random() * Math.PI;
  const count = 11;
  const radii = Array.from({ length: count }, () => base * (0.74 + random() * 0.52));
  return closedCurve(radii.map((radius, i) => {
    const angle = (i / count) * Math.PI * 2;
    const x = Math.cos(angle) * radius * 1.18, y = Math.sin(angle) * radius * 0.9;
    return { x: island.x + x * Math.cos(turn) - y * Math.sin(turn), y: island.y + x * Math.sin(turn) + y * Math.cos(turn) };
  }));
}

const islandById = new Map(ISLANDS.map((i) => [i.id, i]));

/** Points along the straight line of every route, for the others to keep away from. */
const LINES = LANES.flatMap((lane) => {
  const a = islandById.get(lane.from)!, b = islandById.get(lane.to)!;
  const distance = Math.hypot(b.x - a.x, b.y - a.y), points: (Point & { lane: string })[] = [];
  for (let d = SHORE; d <= distance - SHORE; d += 8) points.push({ lane: lane.id, x: a.x + ((b.x - a.x) * d) / distance, y: a.y + ((b.y - a.y) * d) / distance });
  return points;
});

/** Bends a single route away from the cities and routes it passes, and a little even when nothing is near. */
function bendOf(lane: Lane, a: Point, along: Point, distance: number): number {
  if (lane.side) return 0;
  const cities = ISLANDS.filter((i) => i.id !== lane.from && i.id !== lane.to);
  const others = [...cities, ...LINES.filter((p) => p.lane !== lane.id)]
    .map((i) => ({ d: (i.x - a.x) * along.x + (i.y - a.y) * along.y, off: (i.y - a.y) * along.x - (i.x - a.x) * along.y }))
    .filter(({ d }) => d > SHORE && d < distance - SHORE);
  const sign = randomFrom(lane.id)() < 0.5 ? -1 : 1;
  const clearance = (bend: number) => Math.min(30, ...others.map(({ d, off }) => Math.abs(off - bend * 4 * (d / distance) * (1 - d / distance))));
  return [0.04 * sign, -0.04 * sign, 0.08 * sign, -0.08 * sign].map((share) => share * distance)
    .reduce((best, bend) => (clearance(bend) > clearance(best) + 1 ? bend : best));
}

function drawLane(lane: Lane): DrawnLane {
  const a = islandById.get(lane.from)!, b = islandById.get(lane.to)!;
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const along = { x: (b.x - a.x) / distance, y: (b.y - a.y) / distance };
  const across = { x: -along.y, y: along.x };
  const shift = (lane.side ?? 0) * TWIN_GAP;
  const bend = bendOf(lane, a, along, distance);
  const at = (d: number): Point => {
    const t = d / distance;
    const sideways = shift + bend * 4 * t * (1 - t);
    return { x: a.x + along.x * d + across.x * sideways, y: a.y + along.y * d + across.y * sideways };
  };
  const size = Math.min(MAX_SPACE, (distance - SHORE * 2) / lane.length);
  const start = (distance - size * lane.length) / 2;
  const spaces = Array.from({ length: lane.length }, (_, i): Space => {
    const middle = start + size * (i + 0.5);
    const before = at(middle - 1), after = at(middle + 1);
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * (180 / Math.PI);
    return { ...at(middle), angle: angle > 90 ? angle - 180 : angle <= -90 ? angle + 180 : angle };
  });
  const hit = "M" + Array.from({ length: 9 }, (_, i) => at(start + ((distance - start * 2) * i) / 8)).map((p) => `${f(p.x)} ${f(p.y)}`).join("L");
  return { ...lane, hit, spaces, size: size - 2.5 };
}

export const DRAWN_LANES: readonly DrawnLane[] = LANES.map(drawLane);

const halfWidthOf = (name: string) => name.length * 3.5 + 2;
/** Names already placed, which later ones keep clear of. */
const placed: (Point & { halfWidth: number })[] = [];
const SPOTS = DRAWN_LANES.flatMap((l) => l.spaces.flatMap(({ x, y, angle }) => [-1, 0, 1].map((end) => ({
  x: x + (end * l.size * Math.cos((angle * Math.PI) / 180)) / 3, y: y + (end * l.size * Math.sin((angle * Math.PI) / 180)) / 3, r: 7,
}))));

/** Puts a name beside its city, where it covers the least of the routes, other cities and other names. */
function placeLabel(island: Island): Point {
  const halfWidth = halfWidthOf(island.name), halfHeight = 7;
  const gap = (dx: number, dy: number) => Math.hypot(Math.max(Math.abs(dx) - halfWidth, 0), Math.max(Math.abs(dy) - halfHeight, 0));
  const obstacles = [...SPOTS, ...ISLANDS.filter((i) => i !== island).map((i) => ({ x: i.x, y: i.y, r: 14 }))]
    .filter((o) => Math.hypot(o.x - island.x, o.y - island.y) < 130);
  let best = { x: island.x, y: island.y + 21 }, bestCost = Infinity;
  for (const radius of [14, 18, 23]) {
    for (let step = 0; step < 48; step++) {
      // Start below the city and work round, so that below wins a draw.
      const angle = Math.PI / 2 + (step * Math.PI) / 24;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      let reach = radius;
      while (gap(dx * reach, dy * reach) < radius) reach += 1;
      const x = island.x + dx * reach, y = island.y + dy * reach;
      if (x - halfWidth < -12 || x + halfWidth > 1022 || y - halfHeight < 2 || y + halfHeight > 648) continue;
      const covered = obstacles.reduce((sum, o) => sum + Math.max(0, o.r + 1 - gap(x - o.x, y - o.y)), 0);
      const names = placed.filter((o) => Math.abs(x - o.x) < halfWidth + o.halfWidth + 4 && Math.abs(y - o.y) < halfHeight * 2 + 2).length;
      const cost = covered + names * 200 + (radius - 14) * 0.6;
      if (cost < bestCost - 0.5) { best = { x, y }; bestCost = cost; }
    }
  }
  placed.push({ ...best, halfWidth });
  return { x: best.x, y: best.y + 4.5 };
}

export const DRAWN_ISLANDS: readonly DrawnIsland[] = ISLANDS.map((island) => ({ ...island, shore: coast(island), label: placeLabel(island) }));

/** Whether a drawing this big would touch a route or a city. */
export const isBusy = (x: number, y: number, reach: number) =>
  [...SPOTS, ...ISLANDS].some((p) => Math.hypot(p.x - x, p.y - y) < reach + 8);
