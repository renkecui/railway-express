/** A letterpress broadside at dusk: wood type, halftone ink and layered mesas under a violet sky. */
import type { ReactNode } from "react";
import type { DrawnIsland } from "../geometry.ts";
import { borders, lakes, land } from "./old-west-map.ts";
import type { Theme } from "./theme.ts";
import "./old-west.css";

/** A skyline of flat-topped rock from the left edge to the right, closed far below. */
function mesas(base: number, height: number, seed: number): string {
  let s = seed, x = -500, d = `M-500 1100V${base}`;
  const next = () => (s = (s * 48271) % 2147483647) / 2147483647;
  while (x < 1500) {
    const rise = height * (0.35 + next() * 0.65), top = 40 + next() * 90, gap = 30 + next() * 80, step = 8 + next() * 10;
    d += `h${gap.toFixed(0)}l${step.toFixed(0)} ${(-rise * 0.45).toFixed(0)}h8l4 ${(-rise * 0.55).toFixed(0)}h${top.toFixed(0)}l4 ${(rise * 0.6).toFixed(0)}h9l${step.toFixed(0)} ${(rise * 0.4).toFixed(0)}`;
    x += gap + top + 2 * step + 25;
  }
  return `${d}V1100Z`;
}

const CACTUS = "M-3 14V-10a3 3 0 0 1 6 0V2h3.5V-4a2.4 2.4 0 0 1 4.8 0v7.5a3.5 3.5 0 0 1-3.5 3.5H3V14ZM-3 6h-4.5a3.5 3.5 0 0 1-3.5-3.5V-1a2.4 2.4 0 0 1 4.8 0v2.6H-3Z";
const TOWER = "M-8-12 0-18 8-12ZM-7-11H7V0H-7ZM-7 1h2.5L-7 14h-2.5ZM7 1H4.5L7 14h2.5ZM-1.2 1h2.4v13h-2.4ZM-7 6H7v1.6H-7Z";
const PINES = "M0-22 9-6H5l8 12H7l9 13H2v7h-4v-7h-14l9-13h-6l8-12h-4Z";
const PEAKS = "M-46 20-20-20-8-4 8-30 44 20Z";
const SNOW = "M-20-20-28-8l6-2 4 5 4-4ZM8-30-3-14l7-2 5 6 4-5 6 3Z";
const HILLS = "M-34 12c8-14 18-14 24-4 8-18 26-18 40 4Z";
const WINDMILL = "M-1.5-14h3L6 24H-6ZM0-14-4-34h8ZM0-14 20-18v8ZM0-14 4 6h-8ZM0-14-20-10v-8Z";
const BISON = "M-30 14c-3-12 2-22 13-24 5-9 18-12 26-5 8 1 13 5 15 12l5 3-1 6-7 3c-3 3-7 4-9 3l-2 12h-5l-1-10h-16l-3 10h-5l-1-11c-3-2-4-5-4-8-2 3-2 6-2 9Z";
const STAGE = "M-24-12h32l4 6v14h-36ZM-20-8v7h8v-7ZM-8-8v7h8v-7ZM12 2h16v3H12Z";
const LOCO = "M-34 10V-14h14V-4h24v-10h6v10h8l4 6v8ZM-36-18h18v4h-18ZM3-20h8l-2 6h-4ZM22 10l10 6H20Z";

function Icon({ at, d, size = 1, tone = "ow-ink", children }: { at: string; d: string; size?: number; tone?: string; children?: ReactNode }) {
  return <g className={tone} transform={`translate(${at}) scale(${size})`}><path d={d} />{children}</g>;
}
const wheels = (...at: number[]) => at.map((x) => <circle key={x} className="ow-wheel" cx={x} cy={12} r={6.5} />);

function Ground() {
  return (
    <>
      <rect x="-500" y="-400" width="2000" height="1500" fill="url(#ow-sea)" />
      <circle cx="-30" cy="455" r="74" fill="url(#ow-sun)" />
      <path className="ow-glint" d="M-90 548h110M-70 560h84M-104 572h130M-60 584h70M-84 596h80" />
      <path className="ow-shadow" d={land} transform="translate(-5 6)" />
      <path d={land} fill="url(#ow-land)" />
      <g clipPath="url(#ow-clip)">
        <path className="ow-rays" d="M-30 455 1300-330V-190ZM-30 455 1300-60V70ZM-30 455 1300 190V310ZM-30 455 1300 420V530ZM-30 455 1300 640V760ZM-30 455 700-330H480ZM-30 455 240-330H90Z" />
        <path className="ow-mesa-1" d={mesas(352, 64, 11)} />
        <path className="ow-mesa-2" d={mesas(470, 72, 29)} />
        <path className="ow-mesa-3" d={mesas(590, 70, 73)} />
        <rect x="-500" y="-400" width="2000" height="1500" fill="url(#ow-dots)" />
      </g>
      <path className="ow-coast" d={land} />
      <path className="ow-lake" d={lakes} />
      <path className="ow-border" d={borders} />
      <Icon at="200 212" d={PINES} /> <Icon at="222 220" d={PINES} size={0.7} />
      <Icon at="176 220" d={PINES} size={0.75} />
      <Icon at="352 138" d={PEAKS} size={0.8}><path className="ow-snow" d={SNOW} /></Icon>
      <Icon at="660 62" d={PEAKS} size={1.2}><path className="ow-snow" d={SNOW} /></Icon>
      <Icon at="532 52" d={PEAKS} size={0.8}><path className="ow-snow" d={SNOW} /></Icon>
      <Icon at="384 258" d={HILLS} size={0.9} />
      <Icon at="826 212" d={BISON} size={1.05} />
      <Icon at="866 116" d={BISON} size={0.55} />
      <Icon at="952 190" d={WINDMILL} size={0.9} />
      <Icon at="842 312" d={LOCO} size={0.9}>{wheels(-24, -8, 8)}</Icon>
      <Icon at="700 402" d={STAGE} size={0.9}>{wheels(-16, 4, 24)}</Icon>
      <Icon at="548 502" d={CACTUS} size={1.5} /> <Icon at="578 512" d={CACTUS} size={0.9} />
      <Icon at="336 606" d={CACTUS} size={1.3} /> <Icon at="452 622" d={CACTUS} size={1.5} />
      <Icon at="978 446" d={CACTUS} size={0.9} />
      <Icon at="806 610" d={HILLS} size={1.3} />
      <g className="ow-star" transform="translate(150 548)"><path d="M0-30 7-9l22 0-18 13 7 21L0 12l-18 13 7-21-18-13h22Z" /><circle r="36" /><circle r="40" /></g>
    </>
  );
}

function Place({ island: { x, y, port } }: { island: DrawnIsland }) {
  const desert = y > 380 && x < 760;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="ow-plate" d={port ? "M-17-22H17L22-17V17L17 22H-17L-22 17V-17Z" : "M-13-18H13L18-13V13L13 18H-13L-18 13V-13Z"} />
      <path className="ow-rule" d={port ? "M-15-19H15L19-15V15L15 19H-15L-19 15V-15Z" : "M-11-15H11L15-11V11L11 15H-11L-15 11V-11Z"} />
      {!port && <path className="ow-icon" transform={desert ? "translate(0 -1) scale(.86)" : "translate(0 1.5) scale(.82)"} d={desert ? CACTUS : TOWER} />}
    </g>
  );
}

/** Each landmark is a small block print. */
const LANDMARKS: Record<string, string> = {
  seattle: "M-13 9h26l-4 6H-9ZM-8 7V1H8v6ZM-4-1v-10h4v10ZM2-1v-7h4v7Z",
  sanfrancisco: "M-15 6h30v3h-30ZM-8-13h3V14h-3ZM5-13h3V14H5ZM-15 4C-12 2-9-4-7-10-3 2 3 2 7-10 9-4 12 2 15 4v2H-15Z",
  omaha: "M-14 8V-8h8v6H2v-6h4v6h4l4 5v5ZM-15-11h10v2h-10ZM-11 9a3.5 3.5 0 1 0 .1 0ZM-1 9a3.5 3.5 0 1 0 .1 0ZM8 9a3.5 3.5 0 1 0 .1 0Z",
  santafe: "M-14 14V-6h7v-7h4v4h6v-4h4v7h7v20H3V6a3 3 0 0 0-6 0v8ZM-1-16h2v5h-2Z",
  sandiego: "M-4-6h8l3 20H-7ZM-5-13H5v5H-5ZM-6-14 0-18 6-14ZM-15-11l8 1v2l-8 1ZM15-11 7-10v2l8 1Z",
};

export const oldWest: Theme = {
  Defs: () => (
    <>
      <linearGradient id="ow-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#241a45" /><stop offset=".55" stopColor="#5b2c5a" /><stop offset=".72" stopColor="#a2474b" /><stop offset="1" stopColor="#3f2350" />
      </linearGradient>
      <linearGradient id="ow-land" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="650">
        <stop offset="0" stopColor="#4a2f63" /><stop offset=".4" stopColor="#73395a" /><stop offset=".75" stopColor="#974a3f" /><stop offset="1" stopColor="#a8562f" />
      </linearGradient>
      <radialGradient id="ow-sun"><stop offset="0" stopColor="#ffd98a" /><stop offset=".8" stopColor="#ff9a55" /><stop offset="1" stopColor="#f07a4a" /></radialGradient>
      <pattern id="ow-dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r=".9" fill="#1f0f22" opacity=".28" /></pattern>
      <clipPath id="ow-clip"><path d={land} /></clipPath>
    </>
  ),
  Ground, Place,
  Landmark: ({ island: { id, x, y } }) => <path className="ow-landmark" transform={`translate(${x} ${y})`} d={LANDMARKS[id]} />,
  Way: ({ lane, lit }) => (
    <>
      <path className={lit ? "ow-bed ow-bed-lit" : "ow-bed"} d={lane.rope} />
      <path className={lit ? "lit-rope" : "rope"} d={lane.rope} />
    </>
  ),
  Space: () => <path className="float" d="M-6.5-9.5h13l3 3v13l-3 3h-13l-3-3v-13Z" />,
  Lantern: () => (
    <g className="ow-lantern">
      <path className="ow-bail" d="M-6-8a6 5.5 0 0 1 12 0" />
      <path d="M-8.5-9h17l1.5 3-2 2.5a9.5 9.5 0 0 1 0 10l2 2.5-1.5 3h-17l-1.5-3 2-2.5a9.5 9.5 0 0 1 0-10l-2-2.5Z" />
      <circle className="flame" r="7" />
    </g>
  ),
  terms: {
    place: "town", places: "towns", tide: "sky", tides: { high: "Dawn", falling: "Noon", low: "Storm", rising: "Dusk" },
    shoal: "desert trail", shoals: "Desert trails", ending: "The last wagon is loaded",
  },
};
