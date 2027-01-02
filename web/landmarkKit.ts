/**
 * What every map's city landmarks share: how a drawing is written down, the ink, the pad a city stands on, and small helpers.
 * A drawing is plain data (no React), so that tests can measure it. Each map keeps its own drawings: the home map's are in
 * landmarksHome.ts, and another map's belong with its theme in web/themes/, so that they load with it and not before.
 */

/** One shape of a drawing, in map units about the city's point. */
export interface Part {
  /** SVG path data. Arcs are not used, so that tests can follow every outline. */
  d: string;
  /** Left out for a bare line. */
  fill?: string;
  /** The outline, or the line itself when there is no fill. */
  stroke?: string;
  width?: number;
}

export interface Landmark {
  /** What it shows, in words, for whoever draws the next one. */
  sight: string;
  parts: readonly Part[];
  /** Where it sits about the city's point, and how large, so that it keeps clear of the names and routes there. */
  at?: readonly [dx: number, dy: number, scale?: number];
}

/** A map's landmarks by city id. */
export type Art = Readonly<Record<string, Landmark>>;

/** The ink of every outline: the one the home map's whale and boats are drawn in. */
export const INK = "#0f3a45";
/** A city's own colours, as each map sets them, so that the pad under a landmark is what a plain city is. */
export const LAND = "var(--land)";
export const LAND_EDGE = "var(--land-edge)";

/** Every outline is this wide, unless a small part needs less. */
export const LINE = 1.5;

const f = (n: number) => String(Math.round(n * 100) / 100);

/** An ellipse as four curves, since paths here have no arcs. */
export function oval(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5523, kx = rx * k, ky = ry * k;
  return `M${f(cx - rx)} ${f(cy)}C${f(cx - rx)} ${f(cy - ky)} ${f(cx - kx)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)}` +
    `C${f(cx + kx)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - ky)} ${f(cx + rx)} ${f(cy)}` +
    `C${f(cx + rx)} ${f(cy + ky)} ${f(cx + kx)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)}` +
    `C${f(cx - kx)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + ky)} ${f(cx - rx)} ${f(cy)}Z`;
}

/** A filled shape with the ink round it. */
export const shape = (d: string, fill: string, width = LINE): Part => ({ d, fill, stroke: INK, width });
/** A filled shape without an outline. */
export const flat = (d: string, fill: string): Part => ({ d, fill });
/** A bare line. */
export const line = (d: string, stroke: string, width: number): Part => ({ d, stroke, width });
/** A line drawn twice, ink under colour, so that it keeps an outline. */
export const cased = (d: string, colour: string, width: number, edge = LINE): Part[] => [line(d, INK, width + edge * 2), line(d, colour, width)];
/** The low pad a landmark stands on, in the colours of a plain city. */
export const pad = (rx: number, ry: number, cy: number): Part => ({ d: oval(0, cy, rx, ry), fill: LAND, stroke: LAND_EDGE, width: 1.4 });
