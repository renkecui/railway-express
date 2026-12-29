/** The cartoon map under the chart. Fixed, so it is drawn once. */
import type { ReactNode } from "react";
import { CHART } from "../shared/chart.ts";
import { drawingOf } from "./geometry.ts";
import { borders, lakes, land } from "./homeMap.ts";

const { isBusy } = drawingOf(CHART);
type Spot = [x: number, y: number, size?: number];

/** Leaves out whatever would sit under a route. */
const scatter = (spots: Spot[], drawing: ReactNode) => spots.filter(([x, y, size = 1]) => !isBusy(x, y, 17 * size)).map(([x, y, size = 1]) => (
  <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${size})`}>{drawing}</g>
));

const MOUNTAIN = <><path className="map-rock" d="M-24 14Q-10-12-4-18Q0-22 5-15L24 14Z" /><path className="map-snow" d="M-13-5Q-6-17-4-18Q0-22 5-15L11-6L5-9L0-3L-6-8Z" /></>;
const PINE = <><path className="map-trunk" d="M-1.5 8h3v6h-3Z" /><path className="map-pine" d="M0-15L7-3H4L10 9H-10L-4-3H-7Z" /></>;
const CACTUS = <path className="map-cactus" d="M0 13V-12M0 4H-7V-4M0 0H7V-8" />;
const WAVE = <path className="map-wave" d="M-16 0q4-6 8 0t8 0t8 0t8 0" />;
const WHALE = <><path className="map-whale" d="M-26 4C-26-12 2-16 14-2C18 2 22 0 24-8C18-10 18-16 22-18Q27-16 28-12Q31-17 36-16Q38-9 30-7C30 8 18 14 2 14C-16 14-26 12-26 4Z" /><path className="map-spout" d="M-10-14V-22M-10-22q-6-7-10 0M-10-22q6-7 10 0" /><circle className="map-eye" cx="-17" cy="1" r="1.8" /></>;
const BOAT = <><path className="map-sail" d="M-2-20V4H-16ZM2-15L14 4H2Z" /><path className="map-hull" d="M-19 7H18L11 16H-12Z" /></>;

export const WORLD_MAP = (
  <g className="map" aria-hidden="true">
    <rect className="map-sea" x="-3000" y="-3000" width="7000" height="7000" />
    <path className="map-shallows is-wide" d={land} />
    <path className="map-shallows" d={land} />
    <path className="map-land" d={land} />
    <path className="map-lake" d={lakes} />
    <path className="map-border" d={borders} />
    {scatter([[160, 256], [130, 336], [264, 114, 0.95], [252, 272, 0.8], [120, 172, 0.8], [277, 416], [262, -45, 1.3], [215, -30], [865, 508, 0.8]], MOUNTAIN)}
    {scatter([[299, 13], [420, 13], [437, 20, 0.8], [605, 17], [622, 22, 0.8], [745, 14], [540, 132], [845, 118], [710, 432], [610, 430], [622, 437, 0.8], [395, 252], [90, -60, 1.3], [118, -52], [480, -70, 1.3], [508, -60], [760, -50, 1.3]], PINE)}
    {scatter([[182, 410], [315, 515], [155, 592], [205, 600, 0.8], [415, 530], [455, 516, 0.8], [300, 680, 1.2]], CACTUS)}
    {scatter([[0, 195], [0, 505], [-15, 330], [1000, 200], [1000, 555], [590, 638], [760, 640, 0.8], [640, 710], [-60, 600]], WAVE)}
    {scatter([[5, 350], [560, 745, 1.2]], WHALE)}
    {scatter([[1000, 335], [30, 640, 0.9], [960, 60, 0.8]], BOAT)}
  </g>
);
