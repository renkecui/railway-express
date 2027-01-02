/**
 * How much room a map's landmarks leave: the gap between each drawing and the trains on every route (all claimed),
 * the names of the cities, and the other cities. Works for any chart and its landmarks, so each map's test can use it.
 */
import type { Chart } from "../shared/chart.ts";
import { drawingOf } from "../web/geometry.ts";
import type { Art, Landmark } from "../web/landmarkKit.ts";

export interface Point { x: number; y: number }
/** A point of ink and the half-width of the line through it. */
interface Dot extends Point { r: number }

/**
 * How the map writes a city's name, in map units: the advance of each letter, and the ink above and below the baseline.
 * Measure a map's own font in a browser with a canvas's measureText (font weight and size as .island-name has them).
 */
export interface NameFont {
  widths: Readonly<Record<string, number>>;
  /** For a letter the table lacks. */
  wide: number;
  ascent: number;
  /** Below the baseline, for a name with a letter that hangs down. */
  descent: number;
  /** Half the width of the dark line round every name. */
  halo: number;
}

/** The home map: the larger of Iowan Old Style and Palatino, the first two faces of --serif, at 600 14px. */
export const HOME_NAME_FONT: NameFont = {
  widths: {
    " ": 4.2, ".": 4.2, A: 10.9, B: 9.6, C: 10.3, D: 11.7, E: 9.5, F: 8.8, H: 11.9, K: 10.9, L: 8.8, M: 14, N: 11.8, O: 11.8,
    P: 9.1, R: 10.6, S: 8.6, T: 9.7, V: 10.9, W: 15.1, Y: 9.8, a: 7.4, b: 8.6, c: 6.8, d: 8.6, e: 7.5, g: 7.8, h: 8.8, i: 4.7,
    k: 8.6, l: 4.7, m: 12.9, n: 8.7, o: 8.3, p: 8.6, r: 6, s: 6.8, t: 5.6, u: 8.8, v: 7.8, w: 11.7, x: 8.2, y: 7.8, é: 7.5,
  },
  wide: 15.1, ascent: 10.9, descent: 3.7, halo: 1.75,
};

/** Points along path data, at most `step` apart, for absolute and relative M, L, H, V, C, S, Q, T and Z. */
export function outline(d: string, step = 0.25): Point[] {
  const points: Point[] = [];
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  let i = 0, op = "", x = 0, y = 0, startX = 0, startY = 0, lastC = null as Point | null, lastQ = null as Point | null;
  const num = () => Number(tokens[i++]);
  const segment = (at: (t: number) => Point, length: number) => {
    const n = Math.max(1, Math.ceil(length / step));
    for (let k = 1; k <= n; k++) points.push(at(k / n));
  };
  const lineTo = (nx: number, ny: number) => {
    const ax = x, ay = y;
    segment((t) => ({ x: ax + (nx - ax) * t, y: ay + (ny - ay) * t }), Math.hypot(nx - ax, ny - ay));
    x = nx; y = ny;
  };
  const cubic = (c1: Point, c2: Point, end: Point) => {
    const a = { x, y }, length = Math.hypot(c1.x - a.x, c1.y - a.y) + Math.hypot(c2.x - c1.x, c2.y - c1.y) + Math.hypot(end.x - c2.x, end.y - c2.y);
    segment((t) => {
      const u = 1 - t;
      return { x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * end.x, y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * end.y };
    }, length * 2);
    x = end.x; y = end.y; lastC = c2; lastQ = null;
  };
  const quadratic = (c: Point, end: Point) => {
    const a = { x, y }, length = Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(end.x - c.x, end.y - c.y);
    segment((t) => {
      const u = 1 - t;
      return { x: u * u * a.x + 2 * u * t * c.x + t * t * end.x, y: u * u * a.y + 2 * u * t * c.y + t * t * end.y };
    }, length * 2);
    x = end.x; y = end.y; lastQ = c; lastC = null;
  };
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i]!)) op = tokens[i++]!;
    const rel = op === op.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    switch (op.toUpperCase()) {
      case "M": x = num() + ox; y = num() + oy; startX = x; startY = y; points.push({ x, y }); op = rel ? "l" : "L"; lastC = lastQ = null; break;
      case "L": lineTo(num() + ox, num() + oy); lastC = lastQ = null; break;
      case "H": lineTo(num() + ox, y); lastC = lastQ = null; break;
      case "V": lineTo(x, num() + oy); lastC = lastQ = null; break;
      case "C": cubic({ x: num() + ox, y: num() + oy }, { x: num() + ox, y: num() + oy }, { x: num() + ox, y: num() + oy }); break;
      case "S": {
        const c1: Point = lastC ? { x: 2 * x - lastC.x, y: 2 * y - lastC.y } : { x, y };
        cubic(c1, { x: num() + ox, y: num() + oy }, { x: num() + ox, y: num() + oy });
        break;
      }
      case "Q": quadratic({ x: num() + ox, y: num() + oy }, { x: num() + ox, y: num() + oy }); break;
      case "T": quadratic(lastQ ? { x: 2 * x - lastQ.x, y: 2 * y - lastQ.y } : { x, y }, { x: num() + ox, y: num() + oy }); break;
      case "Z": lineTo(startX, startY); lastC = lastQ = null; break;
      default: throw new Error(`path command ${op} is not drawn by landmarks: ${d}`);
    }
  }
  return points;
}

/** Every point of ink of a landmark, where it stands on the chart. A filled shape is followed along its edge. */
export function inkOf(landmark: Landmark, city: Point): Dot[] {
  const [dx, dy, scale = 1] = landmark.at ?? [0, 0, 1];
  return landmark.parts.flatMap((p) => {
    const r = p.stroke && p.width ? (p.width / 2) * scale : 0;
    return outline(p.d).map((q) => ({ x: city.x + dx + q.x * scale, y: city.y + dy + q.y * scale, r }));
  });
}

/** A claimed train on one space, with its shadow, as SeaChart draws it. */
function trainAt(what: string, { x, y, angle }: { x: number; y: number; angle: number }, size: number): Obstacle {
  const cos = Math.cos((angle * Math.PI) / 180), sin = Math.sin((angle * Math.PI) / 180), half = (size + 1.5) / 2 + 1.2;
  return {
    what,
    gap: (p) => {
      const u = (p.x - x) * cos + (p.y - y) * sin, v = -(p.x - x) * sin + (p.y - y) * cos;
      return Math.hypot(Math.max(Math.abs(u) - half, 0), Math.max(-8 - v, v - 10.6, 0));
    },
  };
}

/** The box a name's letters and their dark line take. */
export function nameBox(name: string, label: Point, font: NameFont) {
  const width = [...name].reduce((sum, c) => sum + (font.widths[c] ?? font.wide), 0);
  const below = /[gjpqy,;Q]/.test(name) ? font.descent : 0.3;
  return { left: label.x - width / 2 - font.halo, right: label.x + width / 2 + font.halo, top: label.y - font.ascent - font.halo, bottom: label.y + below + font.halo };
}
const boxGap = (b: ReturnType<typeof nameBox>, p: Point) => Math.hypot(Math.max(b.left - p.x, p.x - b.right, 0), Math.max(b.top - p.y, p.y - b.bottom, 0));

export interface Room {
  city: string;
  /** The smallest gap between the landmark's ink and anything else, and what that is. */
  gap: number;
  nearest: string;
}

export interface Obstacle { what: string; gap(p: Point): number }

/** What a landmark must keep clear of, other cities aside: a claimed train on every space, and every name. */
export function obstaclesOf(chart: Chart, font: NameFont = HOME_NAME_FONT): Obstacle[] {
  const drawing = drawingOf(chart);
  return [
    ...drawing.lanes.flatMap((l) => l.spaces.map((s, i) => trainAt(`route ${l.id}, space ${i + 1}`, s, l.size))),
    ...drawing.islands.map((i): Obstacle => {
      const box = nameBox(i.name, i.label, font);
      return { what: `the name ${i.name}`, gap: (p) => boxGap(box, p) };
    }),
  ];
}

/** Ink as an obstacle: quick while far, exact when near. */
function inkObstacle(what: string, ink: Dot[]): Obstacle {
  const left = Math.min(...ink.map((d) => d.x - d.r)), right = Math.max(...ink.map((d) => d.x + d.r));
  const top = Math.min(...ink.map((d) => d.y - d.r)), bottom = Math.max(...ink.map((d) => d.y + d.r));
  return {
    what,
    gap: (p) => {
      const far = Math.hypot(Math.max(left - p.x, p.x - right, 0), Math.max(top - p.y, p.y - bottom, 0));
      return far > 4 ? far : Math.min(...ink.map((q) => Math.hypot(q.x - p.x, q.y - p.y) - q.r));
    },
  };
}

/**
 * The room each landmark of `art` has on `chart`, with every route claimed. Cities without a landmark count with their
 * plain shape. A landmark is clear when its gap is at least the margin wanted, such as 1 unit.
 */
export function roomOf(chart: Chart, art: Art, font: NameFont = HOME_NAME_FONT): Room[] {
  const drawing = drawingOf(chart), fixed = obstaclesOf(chart, font);
  const cities = new Map(drawing.islands.map((i) => {
    const landmark = art[i.id];
    return [i.id, inkObstacle(`the city ${i.name}`, landmark ? inkOf(landmark, i) : outline(i.shore).map((p) => ({ ...p, r: 0.75 })))];
  }));
  return drawing.islands.filter((i) => art[i.id]).map((island) => {
    const ink = inkOf(art[island.id]!, island);
    const obstacles = [...fixed, ...drawing.islands.filter((o) => o !== island).map((o) => cities.get(o.id)!)].filter((o) => o.gap(island) < 60);
    let gap = Infinity, nearest = "";
    for (const o of obstacles) {
      for (const dot of ink) {
        const g = o.gap(dot) - dot.r;
        if (g < gap) { gap = g; nearest = o.what; }
      }
    }
    return { city: island.id, gap, nearest };
  });
}
