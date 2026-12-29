import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { land } from "./india-map.ts";
import type { Theme } from "./theme.ts";
import "./india.css";

/** Block-printed cotton: a turmeric land stamped with sprigs, an indigo sea of drops, madder borders. */

const Defs = () => (
  <>
    <pattern id="india-sprig" width="46" height="46" patternUnits="userSpaceOnUse">
      <path className="in-sprig" d="M11 17q-4-6 0-12 4 6 0 12ZM11 17q-7 0-8-6 6 0 8 6ZM11 17q7 0 8-6-6 0-8 6ZM34 40q-4-6 0-12 4 6 0 12ZM34 40q-7 0-8-6 6 0 8 6ZM34 40q7 0 8-6-6 0-8 6Z" />
    </pattern>
    <pattern id="india-drops" width="30" height="30" patternUnits="userSpaceOnUse">
      <path className="in-drop" d="M7 3q4 6 0 9-4-3 0-9ZM22 18q4 6 0 9-4-3 0-9Z" />
    </pattern>
  </>
);

const Paisley = ({ x, y, s = 1, flip }: { x: number; y: number; s?: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <path className="in-paisley" d="M0 22C-16 20-18-2-4-10 6-16 4-24-6-26 14-32 24-12 18 4 15 16 8 23 0 22Z" />
    <path className="in-paisley-in" d="M1 14C-8 13-9 1-1-3 6-7 9-12 8-17 14-8 13 13 1 14Z" /><circle className="in-dot" cx="1.5" cy="6" r="2.8" />
  </g>
);
const Marigold = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 45, 90, 135].map((a) => <ellipse key={a} className="in-petal" rx="13" ry="4.6" transform={`rotate(${a})`} />)}<circle className="in-dot" r="4" />
  </g>
);

/** Printed hills: scallops within scallops. */
const Hill = ([x, y, s]: [number, number, number]) => (
  <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${s})`}><path className="in-hill" d="M-24 14Q-20-8 0-20 20-8 24 14Z" /><path className="in-hill-in" d="M-14 14Q-11 0 0-8 11 0 14 14" /><path className="in-snow" d="M-9-13Q-5-17 0-20 5-17 9-13L4-9 0-13-4-9Z" /></g>
);
const GHAT = ([x, y]: [number, number]) => <path key={`${x} ${y}`} className="in-ghat" d={`M${x - 14} ${y + 8}q14-24 28 0Z`} />;

const Elephant = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="in-elephant" d="M-18 14V-2Q-16-13-3-13 4-13 7-9 16-12 19-4 21 2 20 11h-4q0-6-3-7l-3 1v9H4V6H-8v8Z" /><path className="in-cloth" d="M-10-12H1V1H-10Z" /><circle className="in-eye" cx="13.5" cy="-4" r="1.2" />
  </g>
);
const Peacock = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="in-tail" d="M0 8C-22 6-24-12-12-18-6-8-2-2 0 8ZM0 8C-12-6-10-20 0-24 10-20 10-6 0 8ZM0 8C22 6 24-12 12-18 6-8 2-2 0 8Z" />
    <path className="in-bird" d="M0 13Q-6 10-4 3-2-3-1-9 0-13 3-10L6-8 2-7Q5 2 5 7 4 12 0 13Z" />
  </g>
);
const Boat = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="in-sail" d="M1-20Q17-12 14 3H1Z" /><path className="in-mast" d="M0-22V5" /><path className="in-hull" d="M-19 3Q0 9 19 1L13 12H-12Z" /></g>
);
const Palm = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="in-trunk" d="M0 14Q3 4 0-6" /><path className="in-frond" d="M0-6Q-9-15-15-5-7-8 0-6ZM0-6Q9-15 15-5 7-8 0-6ZM0-6Q-6-18 4-19 5-11 0-6ZM0-6Q-12-4-10 4-5-3 0-6ZM0-6Q12-4 10 4 5-3 0-6Z" /></g>
);
/** Monsoon clouds with their rain. */
const Cloud = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="in-cloud" d="M-30 6a10 10 0 0 1 6-18 14 14 0 0 1 25-5 12 12 0 0 1 21 8 9 9 0 0 1 4 15Z" /><path className="in-rain" d="M-20 12l-4 9M-7 12l-4 9M6 12l-4 9M19 12l-4 9" /></g>
);

const Ground = () => (
  <>
    <rect className="in-sea" x="-200" y="-150" width="1400" height="950" />
    <rect fill="url(#india-drops)" x="-200" y="-150" width="1400" height="950" />
    <path className="in-shore-3" d={land} /><path className="in-shore-2" d={land} /><path className="in-shore-1" d={land} />
    <path className="in-land" d={land} />
    <path fill="url(#india-sprig)" d={land} />
    <g className="in-river">
      <path d="M430 60C420 110 450 190 520 200S600 220 650 215 760 220 790 290" />
      <path d="M1010 130C940 170 900 196 850 190S790 210 800 290" />
      <path d="M280 20C240 60 150 110 120 160S50 230 30 250" />
      <path d="M430 262C380 300 320 300 270 340S220 350 188 356" />
      <path d="M240 400C300 420 330 350 420 366S520 400 556 424" />
      <path d="M280 500C340 470 400 450 474 452" />
    </g>
    {([[236, 24, .8], [392, 62, .9], [448, 92, 1], [508, 84, 1.1], [570, 90, 1.2], [632, 88, 1.25], [694, 90, 1.15], [754, 92, 1.1], [812, 84, 1], [900, 70, .9], [960, 104, .8]] as [number, number, number][]).map(Hill)}
    {([[198, 456], [216, 492], [246, 524], [320, 548]] as [number, number][]).map(GHAT)}
    <Elephant x={330} y={446} /><Elephant x={879} y={214} /><Peacock x={628} y={330} />
    <Palm x={330} y={578} /><Palm x={530} y={574} /><Palm x={106} y={360} />
    <Boat x={76} y={466} /><Boat x={730} y={560} /><Boat x={780} y={430} />
    <Cloud x={72} y={572} /><Cloud x={640} y={500} /><Cloud x={950} y={450} />
    <Paisley x={1010} y={330} s={.9} flip /><Paisley x={60} y={90} s={1.1} /><Marigold x={128} y={42} /><Marigold x={764} y={216} s={.8} />
  </>
);

/** A block-printed rosette. */
const Place = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="in-ring" r="19" />
    {[0, 45, 90, 135].map((a) => <ellipse key={a} className="in-rosette" rx="15.5" ry="5.4" transform={`rotate(${a})`} />)}
    <circle className="in-heart" r="5" />
  </g>
);

/** A domed pavilion. */
const Landmark = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="in-ring" r="22" />
    <path className="in-pavilion" d="M-14-1H14v3H11V14h3v3H-14v-3h3V2h-3ZM-7 14V7Q-3 4 0 3 3 4 7 7v7Z" fillRule="evenodd" />
    <path className="in-dome" d="M-11-2Q-13-11 0-17 13-11 11-2ZM-1-21H1v5H-1Z" />
  </g>
);

/** One moon for every moonlight the ferry asks for. */
const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => {
  const ferry = lane.tags?.includes("ferry");
  const moons = ferry ? (lane.length <= 3 ? 1 : 2) : 0;
  return (
    <>
      <path className={`in-thread${lit ? " is-lit" : ""}${ferry ? " is-ferry" : ""}`} d={lane.rope} />
      {!lit && <path className={`in-stitch${ferry ? " is-ferry" : ""}`} d={lane.rope} />}
      {!lit && lane.spaces.slice(0, moons).map((p) => (
        <g key={p.x} transform={`translate(${p.x} ${p.y})`}><circle className="in-moon-disc" r="13" /><path className="in-moon" d="M3-20A8 8 0 1 0 10-10 7 7 0 0 1 3-20Z" /></g>
      ))}
    </>
  );
};

const Space = ({ lane }: { lane: DrawnLane }) => <rect className="in-space" x="-8.8" y="-8.8" width="17.6" height="17.6" rx={lane.tags?.includes("ferry") ? 8.8 : 4} />;

/** A clay lamp seen from above: a scalloped dish round a flame. */
const Lantern = () => (
  <>
    <path className="in-lamp" d="M0-13Q4-12 5-9 9-11 11-7 10-4 9-3 13-1 13 2 11 5 8 5 9 9 6 11 3 11 1 9 0 12-3 13-6 12-6 8-10 9-12 6-12 3-9 1-13-1-13-4-11-7-8-6-9-10-6-12-3-12-2-10-1-12 0-13Z" />
    <circle className="in-flame" r="7.6" />
  </>
);

export const india: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "city", places: "cities",
    tide: "monsoon", tides: { high: "Gentle", falling: "Gathering", low: "Pouring", rising: "Clearing" },
    shoal: "river road", shoals: "river roads",
    ending: "The last lamps are floating",
  },
};
