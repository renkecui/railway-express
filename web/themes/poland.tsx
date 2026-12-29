/** Wycinanki: Polish paper cut-outs. Every country is its own sheet, with folded-and-cut flowers and roosters pasted on. */
import type { ReactNode } from "react";
import type { DrawnIsland } from "../geometry.ts";
import { belarus, czechia, germany, land, lithuania, poland as home, russia, slovakia, ukraine } from "./poland-map.ts";
import type { Theme } from "./theme.ts";
import "./poland.css";

const SHEETS: Record<string, string> = { germany, czechia, slovakia, ukraine, belarus, lithuania, russia };

/** A round flower with cut petals; r is the outer radius. */
function petals(count: number, r: number, inner: number): string {
  const at = (angle: number, d: number) => `${(Math.cos(angle) * d).toFixed(1)} ${(Math.sin(angle) * d).toFixed(1)}`;
  const step = (Math.PI * 2) / count;
  return Array.from({ length: count }, (_, i) => {
    const a = i * step - Math.PI / 2;
    return `${i === 0 ? "M" : "L"}${at(a - step / 2, inner)}C${at(a - step * 0.55, r * 1.05)} ${at(a + step * 0.55, r * 1.05)} ${at(a + step / 2, inner)}`;
  }).join("") + "Z";
}
const PETALS_8 = petals(8, 11, 7.5), PETALS_12 = petals(12, 21, 15.5), PETALS_10 = petals(10, 17.5, 12.5);
const BIG = petals(12, 30, 20), MIDDLE = petals(10, 20, 13), SMALL = petals(8, 11, 6);

const LEAF = "M0 0C10-14 26-16 38-8 28-8 26-4 30 0 22-2 18 2 20 6 12 2 6 4 0 0Z";
const ROOSTER = "M-4 40h-6l4-12C-20 24-26 10-22-4c-6 2-12 0-16-6 6 0 8-2 10-6-6 0-10-4-12-10 6 3 10 2 14-1-3-5-3-10 0-15 4 10 12 12 14 22 2 8 8 10 14 6 6-5 4-14 4-22 0-8 6-14 13-14 8 0 13 6 13 13l8 4-8 3c0 20-4 40-18 50l5 12h-6L6 30H-1Z";
const COMB = "M8-48c-3-6 0-10 4-8 0-5 6-6 7-1 4-3 8 0 6 5 3 1 3 4 1 6-6-4-12-5-18-2Z";
const WING = "M-14 2C-6-6 4-4 8 4c-2 8-10 14-18 12 2-3 1-5-1-6 3-1 3-3 2-5-3 1-5-1-5-3Z";
const TREE = "M-3 26h6V8h-6ZM0-34 14-14H8L20 2h-7L24 14H-24L-13 2h-7L-8-14h-6Z";
const RIDGE = "M-60 20-38-16-28-4-10-34 8-6 18-20 60 20Z";
const FISH = "M-20 0C-10-12 6-12 14-2l10-8v20l-10-8C6 12-10 12-20 0Z";
const BOAT = "M-26 8h52l-9 14h-34ZM-2 4v-34l-22 34ZM3 4v-28l18 28Z";
const HOUSE = "M-24-4 0-24 24-4h-5v22h-38V-4ZM-6 18V4H6v14Z";

function Cut({ at, size = 1, flip = false, children }: { at: string; size?: number; flip?: boolean; children: ReactNode }) {
  return <g transform={`translate(${at}) scale(${flip ? -size : size} ${size})`}>{children}</g>;
}
/** Paper pasted on paper: each layer a little smaller. */
const Flower = ({ at, size, a, b, c }: { at: string; size?: number; a: string; b: string; c: string }) => (
  <Cut at={at} size={size}><path className={a} d={BIG} /><path className={b} d={MIDDLE} /><path className={c} d={SMALL} /><circle className="pl-dot" r="3.5" /></Cut>
);
const Bird = ({ at, flip, size }: { at: string; flip?: boolean; size?: number }) => (
  <Cut at={at} flip={flip} size={size}><path className="pl-black" d={ROOSTER} /><path className="pl-red" d={COMB} /><path className="pl-gold" d={WING} /><path className="pl-green" d="M-36-8c5-1 9-3 11-7l3 6c-4 3-9 4-14 1Z" /></Cut>
);

function Ground() {
  return (
    <>
      <rect className="pl-sea" x="-500" y="-400" width="2000" height="1500" />
      <rect x="-500" y="-400" width="2000" height="1500" fill="url(#pl-waves)" />
      <path className="pl-under" d={land} transform="translate(3 5)" />
      <path className="pl-rest" d={land} />
      {Object.entries(SHEETS).map(([name, d]) => <path key={name} className={`pl-sheet pl-${name}`} d={d} />)}
      <path className="pl-under" d={home} transform="translate(3 5)" />
      <path className="pl-edge" d={home} />
      <path className="pl-home" d={home} />
      <path className="pl-stitch" d={home} />
      <g className="pl-tone">
        <Cut at="410 166" size={0.75}><path d={BIG} /></Cut>
        <Cut at="662 236" size={0.6}><path d={TREE} /></Cut><Cut at="684 212" size={0.45}><path d={TREE} /></Cut>
        <Cut at="244 262" size={0.55}><path d={HOUSE} /></Cut><Cut at="400 452" size={0.6}><path d={HOUSE} /></Cut>
        <Cut at="760 308" size={0.6}><path d={MIDDLE} /></Cut><Cut at="712 436" size={0.6}><path d={HOUSE} /></Cut>
        <Cut at="262 208" size={0.6}><path d={TREE} /></Cut>
        <Cut at="540 552" size={0.75}><path d={RIDGE} /></Cut><Cut at="600 556" size={0.5}><path d={RIDGE} /></Cut>
      </g>
      <g className="pl-forest"><Cut at="300 456" size={0.8}><path d={TREE} /></Cut><Cut at="324 466" size={0.55}><path d={TREE} /></Cut></g>
      <Cut at="372 40"><path className="pl-paper" d={BOAT} /></Cut>
      <Cut at="250 74" size={0.8}><path className="pl-gold" d={FISH} /></Cut>
      <Cut at="176 28" size={0.6} flip><path className="pl-paper" d={FISH} /></Cut>
      <Cut at="520 34" size={0.7} flip><path className="pl-red" d={FISH} /></Cut>
      <Bird at="66 566" /> <Bird at="206 566" flip />
      <Flower at="136 578" a="pl-red" b="pl-paper" c="pl-green" />
      <Cut at="136 612" size={0.8}><path className="pl-green" d={LEAF} /></Cut><Cut at="136 612" size={0.8} flip><path className="pl-green" d={LEAF} /></Cut>
      <Flower at="44 420" size={0.8} a="pl-gold" b="pl-red" c="pl-paper" />
      <Flower at="300 604" size={0.7} a="pl-paper" b="pl-gold" c="pl-red" />
      <Bird at="820 582" size={0.8} /> <Bird at="936 582" flip size={0.8} />
      <Flower at="878 584" size={0.85} a="pl-gold" b="pl-black" c="pl-red" />
      <Flower at="954 262" size={0.9} a="pl-red" b="pl-paper" c="pl-gold" />
      <Flower at="560 622" size={0.6} a="pl-red" b="pl-paper" c="pl-green" />
      <Flower at="960 46" size={0.8} a="pl-paper" b="pl-red" c="pl-gold" />
      <Flower at="28 196" size={0.8} a="pl-paper" b="pl-green" c="pl-red" />
    </>
  );
}

function Place({ island: { x, y, port, tags } }: { island: DrawnIsland }) {
  if (tags?.length) {
    return (
      <g transform={`translate(${x} ${y})`} className={`pl-guest pl-of-${tags[0]}`}>
        <path className="pl-back" d="M0-23 23 0 0 23-23 0Z" /><path className="pl-front" d="M0-18 18 0 0 18-18 0Z" /><path className="pl-heart" d={PETALS_8} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="pl-back" d={port ? PETALS_12 : PETALS_10} transform="scale(1.12)" />
      <path className={port ? "pl-gold" : "pl-red"} d={port ? PETALS_12 : PETALS_10} />
      <circle className="pl-front" r={port ? 14.5 : 9.5} />
      {!port && <path className="pl-green" d={PETALS_8} transform="scale(.66)" />}
      {!port && <circle className="pl-dot" r="2.2" />}
    </g>
  );
}

/** Black paper silhouettes, cut on the fold. */
const LANDMARKS: Record<string, string> = {
  szczecin: "M-11 5h22l-4 6H-7ZM-1 3v-14l-9 14ZM2 3V-8l8 11Z",
  gdansk: "M-9 11V-2l3-3v-5l6-3 6 3v5l3 3v13H3V4h-6v7ZM5-8h7v2H5Z",
  warszawa: "M-11 11V3h4v-5h4v-6L0-14l3 6v6h4v5h4v8H2V6h-4v5Z",
  krakow: "M-10 11V-6l3-7 3 7V1h8v-5l3-6 3 6v15H3V6h-6v5Z",
  poznan: "M-11 11V-3h7v-6l4-5 4 5v6h7v14H8V5H5v6H2V4h-4v7h-3V5h-3v6Z",
};

export const poland: Theme = {
  Defs: () => (
    <pattern id="pl-waves" width="44" height="26" patternUnits="userSpaceOnUse">
      <path className="pl-wave" d="M0 20q5.5-9 11 0t11 0 11 0 11 0" />
    </pattern>
  ),
  Ground, Place,
  Landmark: ({ island: { id, x, y } }) => <path className="pl-black" transform={`translate(${x} ${y})`} d={LANDMARKS[id]} />,
  Way: ({ lane, lit }) => (
    <>
      <path className={lit ? "pl-bed is-lit" : "pl-bed"} d={lane.rope} />
      <path className={lit ? "lit-rope" : "rope"} d={lane.rope} />
    </>
  ),
  Space: () => <path className="float" d={PETALS_8} transform="scale(.94)" />,
  Lantern: () => (
    <g className="pl-lantern">
      <path d="M0-13 5-8.5 11-9 10.5-3 13 0 10.5 3 11 9 5 8.5 0 13-5 8.5-11 9-10.5 3-13 0-10.5-3-11-9-5-8.5Z" />
      <circle className="flame" r="7.2" />
    </g>
  ),
  terms: {
    place: "town", places: "towns", tide: "season", tides: { high: "Spring", falling: "Summer", low: "Winter", rising: "Thaw" },
    shoal: "forest road", shoals: "Forest roads", ending: "The last sheet of paper is cut",
  },
};
