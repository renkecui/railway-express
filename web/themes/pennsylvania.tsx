import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { borders, lakes, land, lines, rivers, state } from "./pennsylvania-map.ts";
import type { Theme } from "./theme.ts";
import "./pennsylvania.css";

/** A share certificate of the Gilded Age: banknote green, guilloché rosettes, coal ink and oxblood seals. */

const Defs = () => (
  <>
    <pattern id="pennsylvania-wave" width="36" height="18" patternUnits="userSpaceOnUse">
      <path className="pa-line" d="M0 9Q9-3 18 9T36 9M0 9Q9 21 18 9T36 9M0 0Q9 12 18 0T36 0M0 18Q9 6 18 18T36 18" />
    </pattern>
    <pattern id="pennsylvania-net" width="14" height="14" patternUnits="userSpaceOnUse">
      <path className="pa-net" d="M0 7Q3.5 0 7 7T14 7M7 0Q0 3.5 7 7T7 14" />
    </pattern>
  </>
);

/** Engine turning: one line that winds round and round, a little off itself each time. */
const turning = (radius: number, waves: number, depth: number, loops: number) => {
  const steps = loops * 90;
  return "M" + Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2 * loops, r = radius * (1 - depth + depth * Math.cos((waves + 1 / loops) * a));
    return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }).join("L") + "Z";
};
const OUTER = turning(56, 9, .22, 5), INNER = turning(30, 7, .3, 4);
const Rosette = ({ x, y, s, text }: { x: number; y: number; s: number; text: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle className="pa-disc" r="58" /><path className="pa-turned" d={OUTER} /><circle className="pa-disc" r="31" /><path className="pa-turned is-red" d={INNER} />
    <text className="pa-numeral" y="10" textAnchor="middle">{text}</text>
  </g>
);

type Spot = [x: number, y: number, s?: number];
const at = ([x, y, s = 1]: Spot) => `translate(${x} ${y}) scale(${s})`;

/** The long ridges of the Appalachians, engraved as rows of strokes. */
const Ridge = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="pa-ridge" d="M-34 12Q-24-6-14 0-4-14 6-4 18-12 34 10Z" /><path className="pa-fine" d="M-26 3-23 11M-19-1-15 11M-12-1-8 11M-5-8-1 11M2-7 7 11M9-5 14 11M17-6 21 11M24-1 27 11" /></g>
);
const Pine = (spot: Spot) => <path key={spot.join()} className="pa-pine" transform={at(spot)} d="M0-15 6-5H3L8 3H4L9 11H1.5V15H-1.5V11H-9L-4 3H-8L-3-5H-6Z" />;
const Derrick = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="pa-gush" d="M0-22Q-3-32-12-30M0-22Q0-34 6-36M0-22Q6-31 13-26" /><path className="pa-iron" d="M-11 14-3-20H3L11 14M-9 6 6-6M9 6-6-6M-6-6 4-14M6-6-4-14M-9 6H9M-6-6H6M-4-14H4M-15 14H15" /></g>
);
const Breaker = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="pa-building" d="M-24 14V4L-10-6V-14L0-22 10-14V-4H20V14Z" /><path className="pa-fine" d="M-22 6-8-4M-4-10H4M-4-4H4M-4 2H4M12 2H17M12 8H17" /><path className="pa-coal" d="M-34 14-26 5-19 14ZM18 14 26 3 35 14Z" /></g>
);
const Mill = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="pa-steam" d="M-13-22Q-20-31-12-35T-10-46M0-22Q-6-31 2-35T4-46M13-22Q7-31 15-35T17-46" /><path className="pa-building" d="M-26 14V-2L-17-7V-2L-8-7V-2L1-7V-2L10-7V-2H26V14Z" /><path className="pa-stack" d="M-16-7V-22H-10V-7ZM-3-7V-22H3V-7ZM10-7V-22H16V-4H10Z" /><path className="pa-glow" d="M-20 4H-13V14H-20ZM-8 4H-1V9H-8ZM5 4H12V9H5ZM16 4H22V9H16Z" /></g>
);
const Bridge = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="pa-barn" d="M-22 8V-5H22V8ZM-26-5-20-14H20L26-5Z" /><path className="pa-fine" d="M-16-5V8M-8-5V8M0-5V8M8-5V8M16-5V8" /><path className="pa-stone" d="M-28 8H28V14H18Q12 9 6 14H-6Q-12 9-18 14H-28Z" /></g>
);
const Ship = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="pa-sail" d="M-14 2V-20Q-2-14-3 2ZM0 2V-26Q14-17 13 2ZM16 2V-14Q24-8 25 2Z" /><path className="pa-hull" d="M-24 4Q0 8 30 3L23 14H-17Z" /><path className="pa-foam" d="M-28 18q7-4 14 0t14 0 14 0 14 0" /></g>
);
const Engine = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="pa-steam" d="M-16-16Q-20-26-10-28T6-34" /><path className="pa-hull" d="M-26-6H8V6H-26ZM8-16H26V8H8ZM5-20H29V-16H5ZM-19-6-22-15H-12L-15-6ZM-6-6V-10H0V-6ZM-26 6-35 13H-22Z" /><path className="pa-glow" d="M12-12H22V-4H12Z" />{[-18, -5, 9, 21].map((x) => <circle key={x} className="pa-wheel" cx={x} cy="9" r="5.5" />)}</g>
);

const Ground = () => (
  <>
    <rect className="pa-water" x="-500" y="-500" width="2000" height="1650" /><rect fill="url(#pennsylvania-wave)" x="-500" y="-500" width="2000" height="1650" />
    <path className="pa-shore" d={land} /><path className="pa-land" d={land} /><path fill="url(#pennsylvania-net)" d={land} />
    <path className="pa-state-fill" d={state} />
    <path className="pa-border" d={lines + borders} />
    <path className="pa-state-edge" d={state} /><path className="pa-state-line" d={state} />
    <path className="pa-water pa-lake" d={lakes} /><path fill="url(#pennsylvania-wave)" d={lakes} />
    <path className="pa-river-bank" d={rivers} /><path className="pa-river" d={rivers} />
    {([[402, 262, 1], [500, 330, .9], [420, 330, .8], [392, 510, 1], [262, 545, .9], [530, 425, .8], [510, 250, .8], [410, 590, .8], [810, 160, .9]] as Spot[]).map(Ridge)}
    {([[438, 128, 1], [462, 140, .8], [518, 150, .9], [540, 162, .7], [250, 250, .8], [270, 262, .9], [650, 60, .9], [670, 72, .7], [846, 250, .8], [388, 214, .8], [868, 90, .9], [890, 100, .7], [120, 230, .7]] as Spot[]).map(Pine)}
    {([[108, 208, .9], [140, 236, .6]] as Spot[]).map(Derrick)}
    {Breaker([652, 262, .85])}{Mill([268, 392, .75])}{Bridge([532, 580, .85])}{Engine([460, 60, 1])}
    {Ship([110, 60, .9])}{Ship([1000, 556, .7])}
    <Rosette x={988} y={486} s={.6} text="100" /><Rosette x={62} y={612} s={.72} text="8" />
  </>
);

const scallop = (count: number, radius: number, bump: number) => "M" + Array.from({ length: count }, (_, i) => {
  const point = (k: number, r: number) => `${(Math.cos((k / count) * Math.PI * 2) * r).toFixed(1)} ${(Math.sin((k / count) * Math.PI * 2) * r).toFixed(1)}`;
  return `${i === 0 ? point(0, radius) : ""}Q${point(i + .5, radius + bump)} ${point(i + 1, radius)}`;
}).join("") + "Z";
const SEAL = scallop(14, 15.5, 6), BIG_SEAL = scallop(18, 20, 6);

/** A notary's wafer seal; the great markets have a green one. */
const Place = ({ island: { x, y, port } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className={port ? "pa-seal is-green" : "pa-seal"} d={port ? BIG_SEAL : SEAL} />
    <circle className="pa-seal-ring" r={port ? 17.5 : 11.5} />
    {!port && <path className="pa-star" d="M0-8 2-2.6 7.6-2.5 3.2 1 4.7 6.5 0 3.3-4.7 6.5-3.2 1-7.6-2.5-2-2.6Z" />}
  </g>
);

const SIGHTS: Record<string, string> = {
  newyork: "M-14 9H14V12H-14ZM-9 12V-10L-6-13-3-10V12H-5V-2A1 1 0 0 0-7-2V12ZM3 12V-10L6-13 9-10V12H7V-2A1 1 0 0 0 5-2V12ZM-14 6Q-10 4-6-9 0 9 6-9 10 4 14 6L14 8Q9 6 6-4 0 12-6-4-9 6-14 8Z",
  philadelphia: "M-9-13H9V-10H-9ZM-2-10H2V-8Q8-7 8 1 8 6 12 9H-12Q-8 6-8 1-8-7-2-8ZM-3 10H3L0 14ZM2 0 0 3 3 5 1 9H3L5 5 2 3 4 0Z",
  pittsburgh: "M-12-8H8L12-4V-1H4L6 8H10V12H-10V8H-6L-3-1H-7Q-12-2-12-8Z",
  buffalo: "M-12 13V-6H-8V-13H2V-6H4V-3H12V13H7V4H3V13ZM-9-2H-6V10H-9ZM-4-2H-1V10H-4Z",
  baltimore: "M-1-14H1V6H-1ZM-3-12V4H-12ZM3-13Q12-6 12 4H3ZM-13 7H13L9 13H-9Z",
};
const Landmark = ({ island: { id, x, y } }: { island: DrawnIsland }) => <path className="pa-sight" fillRule="evenodd" transform={`translate(${x} ${y}) scale(.92)`} d={SIGHTS[id] ?? SIGHTS.baltimore} />;

/** The company tags of the rules, as they are stamped on the lanes. */
const STAMPS: Record<string, string> = { keystone: "K", potomac: "P", lakes: "L", anthracite: "A", susquehanna: "Su", northern: "N", mountain: "M", shore: "Sh", oil: "O" };

const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => {
  const [x0, y0, x1, y1] = [lane.rope.match(/^M(-?[\d.]+) (-?[\d.]+)/)!, lane.rope.match(/(-?[\d.]+) (-?[\d.]+)$/)!].flatMap((m) => [Number(m[1]), Number(m[2])]) as [number, number, number, number];
  const long = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / long, uy = (y1 - y0) / long;
  // Beside the middle: outside a pair, and otherwise above the lane.
  const out = (lane.side ?? (ux >= 0 ? -1 : 1)) * 17;
  const stamps = (lane.tags ?? []).filter((t) => STAMPS[t]);
  return (
    <>
      <path className={lit ? "pa-road is-lit" : "pa-road"} d={lane.rope} />
      {!lit && <path className="pa-ties" d={lane.rope} />}
      {!lit && stamps.map((tag, i) => {
        const along = (i - (stamps.length - 1) / 2) * 17;
        return (
          <g key={tag} className={`pa-stamp is-${tag}`} transform={`translate(${(lane.middle.x + ux * along - uy * out).toFixed(1)} ${(lane.middle.y + uy * along + ux * out).toFixed(1)})`}>
            <path d="M-5.5-7H5.5Q5.5-4.5 8-4.5V4.5Q5.5 4.5 5.5 7H-5.5Q-5.5 4.5-8 4.5V-4.5Q-5.5-4.5-5.5-7Z" /><text y="3.4" textAnchor="middle">{STAMPS[tag]}</text>
          </g>
        );
      })}
    </>
  );
};

/** A coupon with notched corners. */
const Space = () => <path className="pa-coupon" d="M-6-9H6Q6-6 9-6V6Q6 6 6 9H-6Q-6 6-9 6V-6Q-6-6-6-9Z" />;

/** A minted medal round a flame. */
const COIN = scallop(12, 11.4, 3.2);
const Lantern = () => <><path className="pa-medal" d={COIN} /><circle className="pa-medal-ring" r="9.4" /><circle className="pa-medal-face" r="7.6" /></>;

export const pennsylvania: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "city", places: "cities",
    tide: "trade", tides: { high: "Booming", falling: "Easing", low: "Slumping", rising: "Rallying" },
    shoal: "branch line", shoals: "branch lines",
    ending: "The books are closing",
  },
};
