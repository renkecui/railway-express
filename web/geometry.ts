/** Where everything on the chart is drawn. Pure and fixed: computed once from the chart data. */
import { ISLANDS, LANES, type Island, type Lane } from "../shared/chart.ts";

export interface Point { x: number; y: number }
export interface DrawnIsland extends Island {
  shore: string;
  /** Middle of the name's baseline. */
  label: Point;
}
export interface DrawnLane extends Lane { rope: string; hit: string; floats: Point[]; middle: Point }

const SHORE = 27;
const TWIN_GAP = 11.8;
const FLOAT_SPACING = 27;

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
  const base = island.port ? 22 : 17 + random() * 4;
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

function drawLane(lane: Lane): DrawnLane {
  const a = islandById.get(lane.from)!, b = islandById.get(lane.to)!;
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const along = { x: (b.x - a.x) / distance, y: (b.y - a.y) / distance };
  const across = { x: -along.y, y: along.x };
  const shift = (lane.side ?? 0) * TWIN_GAP;
  const bend = lane.side ? 0 : distance * 0.05 * (randomFrom(lane.id)() < 0.5 ? -1 : 1);
  const at = (d: number): Point => {
    const t = d / distance;
    const sideways = shift + bend * 4 * t * (1 - t);
    return { x: a.x + along.x * d + across.x * sideways, y: a.y + along.y * d + across.y * sideways };
  };
  const line = (from: number, to: number) =>
    "M" + Array.from({ length: 9 }, (_, i) => at(from + ((to - from) * i) / 8)).map((p) => `${f(p.x)} ${f(p.y)}`).join("L");
  const spacing = Math.min(FLOAT_SPACING, (distance - SHORE * 2) / lane.length);
  const first = distance / 2 - (spacing * (lane.length - 1)) / 2;
  return {
    ...lane,
    rope: line(8, distance - 8),
    hit: line(Math.max(SHORE, first - 14), Math.min(distance - SHORE, distance - first + 14)),
    floats: Array.from({ length: lane.length }, (_, i) => at(first + spacing * i)),
    middle: at(distance / 2),
  };
}

export const DRAWN_LANES: readonly DrawnLane[] = LANES.map(drawLane);

const halfWidthOf = (name: string) => name.length * 3.5 + 2;
/** Names already placed, which later ones keep clear of. */
const placed: (Point & { halfWidth: number })[] = [];

/** Puts a name beside its island, where it covers the fewest floats, other islands and other names. */
function placeLabel(island: Island): Point {
  const halfWidth = halfWidthOf(island.name), halfHeight = 7;
  const radius = island.port ? 26 : 22;
  const gap = (dx: number, dy: number) => Math.hypot(Math.max(Math.abs(dx) - halfWidth, 0), Math.max(Math.abs(dy) - halfHeight, 0));
  const obstacles = [
    ...DRAWN_LANES.flatMap((l) => l.floats.map((p) => ({ ...p, r: 13 }))),
    ...ISLANDS.filter((i) => i !== island).map((i) => ({ x: i.x, y: i.y, r: 24 })),
  ];
  let best = { x: island.x, y: island.y + radius + halfHeight }, bestScore = -Infinity;
  for (let step = 0; step < 32; step++) {
    // Start below the island and work round, so that below wins a draw.
    const angle = Math.PI / 2 + (step * Math.PI) / 16;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let reach = radius;
    while (gap(dx * reach, dy * reach) < radius) reach += 1;
    const x = island.x + dx * reach, y = island.y + dy * reach;
    if (x - halfWidth < -12 || x + halfWidth > 1012 || y - halfHeight < 2 || y + halfHeight > 648) continue;
    const covers = placed.some((o) => Math.abs(x - o.x) < halfWidth + o.halfWidth + 4 && Math.abs(y - o.y) < halfHeight * 2 + 2);
    const score = Math.min(8, ...obstacles.map((o) => gap(x - o.x, y - o.y) - o.r)) - (covers ? 100 : 0);
    if (score > bestScore + 0.5) { best = { x, y }; bestScore = score; }
  }
  placed.push({ ...best, halfWidth });
  return { x: best.x, y: best.y + 4.5 };
}

export const DRAWN_ISLANDS: readonly DrawnIsland[] = ISLANDS.map((island) => ({ ...island, shore: coast(island), label: placeLabel(island) }));
