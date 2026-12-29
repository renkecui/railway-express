import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { lakes, land } from "./team-asia-map.ts";
import type { Theme } from "./theme.ts";
import "./team-asia.css";

/** A caravan carpet: the land is a madder field, the seas indigo ikat, and everything on it is woven in steps. */

const Defs = () => (
  <>
    <pattern id="team-asia-field" width="56" height="56" patternUnits="userSpaceOnUse">
      <path className="ta-lattice" d="M28 0 56 28 28 56 0 28Z" />
      <path className="ta-knot" d="M28 23l5 5-5 5-5-5ZM0-5l5 5-5 5-5-5ZM56-5l5 5-5 5-5-5ZM0 51l5 5-5 5-5-5ZM56 51l5 5-5 5-5-5Z" />
    </pattern>
    <pattern id="team-asia-ikat" width="36" height="24" patternUnits="userSpaceOnUse">
      <path className="ta-ikat" d="M0 8 9 2 18 8 27 2 36 8M0 20 9 14 18 20 27 14 36 20" />
    </pattern>
    <pattern id="team-asia-warp" width="3" height="3" patternUnits="userSpaceOnUse"><path className="ta-warp" d="M0 .5H3" /></pattern>
  </>
);

/** Mountains as woven, stepped gables. */
const PEAKS: [number, number, number][] = [
  [292, 92, .8], [322, 112, .7], // Caucasus
  [285, 330, .8], [292, 440, .9], [312, 482, .7], // Zagros
  [640, 330, 1], [672, 318, .8], [760, 330, 1.1], [772, 424, 1.2], [828, 424, 1.3], [884, 420, 1.1], [745, 456, .9], // Hindu Kush, Pamir, Karakoram
  [800, 160, 1], [862, 165, .9], [690, 206, .8], // Tian Shan
];
const Peak = ([x, y, s]: [number, number, number]) => (
  <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
    <path className="ta-peak" d="M-24 12v-6h6v-6h6v-6h6v-6h12v6h6v6h6v6h6v6Z" />
    <path className="ta-snow" d="M-6-6v-6H6v6H2v4h-4v-4Z" />
  </g>
);

const Tree = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="ta-leaf" d="M0-15 6-8H3l6 7H4l5 6H-9l5-6h-5l6-7h-3Z" /><path className="ta-trunk" d="M-1.5 5h3v6h-3Z" /></g>
);

/** A two-humped camel in blocks, as weavers make them. */
const Camel = ({ x, y, flip }: { x: number; y: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y})${flip ? " scale(-1 1)" : ""}`}>
    <path className="ta-camel" d="M-14 13V-2h3v-6h6v5h4v-5h6v5h4v-9h2v-4h9v5h-5v14h-4v10h-3V4H-9v9Z" />
    <path className="ta-saddle" d="M-5-3h4v5h-4Z" />
  </g>
);

const Tent = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="ta-yurt" d="M-16 10V-2L-6-11H6L16-2v12Z" /><path className="ta-band" d="M-16-2H16v4H-16Z" /><path className="ta-door" d="M-4 10V3h8v7Z" />
  </g>
);

const Dhow = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="ta-sail" d="M-2-18 14 3H-2Z" /><path className="ta-hull" d="M-16 5H17L10 13H-10Z" /></g>
);

const Ground = () => (
  <>
    <rect className="ta-sea" x="-200" y="-150" width="1400" height="950" />
    <rect fill="url(#team-asia-ikat)" x="-200" y="-150" width="1400" height="950" />
    <path className="ta-shore" d={land} />
    <path className="ta-land" d={land} />
    <path fill="url(#team-asia-field)" d={land} />
    <path className="ta-lake" d={lakes} />
    <path fill="url(#team-asia-ikat)" d={lakes} />
    <g className="ta-river">
      <path d="M170 262C178 310 200 330 206 372S214 450 246 484" />
      <path d="M206 262C226 300 268 330 276 378S266 460 250 484" />
      <path d="M676 352C620 330 560 250 520 236S470 150 486 20" />
      <path d="M700 196C640 220 600 120 548 104S510 60 494 16" />
      <path d="M790 440C740 440 740 480 712 500S650 560 604 614" />
      <path d="M738 280C790 300 850 270 918 296" />
    </g>
    {PEAKS.map(Peak)}
    {[[90, 232], [402, 262], [536, 160], [664, 96], [640, 452], [262, 214], [872, 252]].map(([x, y]) => <Tree key={`${x} ${y}`} x={x!} y={y!} />)}
    <Camel x={186} y={500} /><Camel x={416} y={400} flip /><Camel x={888} y={318} />
    <Tent x={664} y={130} /><Tent x={518} y={66} /><Tent x={296} y={574} />
    <Dhow x={526} y={550} /><Dhow x={66} y={362} />
    <rect fill="url(#team-asia-warp)" x="-200" y="-150" width="1400" height="950" />
  </>
);

/** An eight-sided carpet medallion. */
const Place = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="ta-gul" d="M-8-19H8L19-8V8L8 19H-8L-19 8V-8Z" />
    <path className="ta-gul-in" d="M0-14 14 0 0 14-14 0Z" />
    <path className="ta-gul-eye" d="M0-6 6 0 0 6-6 0Z" />
  </g>
);

/** The gate of a caravanserai. */
const Landmark = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="ta-wall" d="M-23 15V-5h4v-4h4v4h3v-13H12v13h3v-4h4v4h4v20Z" />
    <path className="ta-tile" d="M-10-16H10v4H-10Z" />
    <path className="ta-arch" d="M-7 15V-2Q-6-7 0-11 6-7 7-2v17Z" />
  </g>
);

/** A woven strap, stitched down the middle. */
const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => (
  <><path className={lit ? "ta-strap is-lit" : "ta-strap"} d={lane.rope} /><path className={lit ? "ta-stitch is-lit" : "ta-stitch"} d={lane.rope} /></>
);

const Space = () => <path className="ta-space" d="M0-10 10 0 0 10-10 0Z" />;

const Lantern = () => (
  <><path className="ta-lamp" d="M-5-12.5H5L12.5-5V5L5 12.5H-5L-12.5 5V-5Z" /><path className="ta-lamp-in" d="M0-8.5 8.5 0 0 8.5-8.5 0Z" /></>
);

export const teamAsia: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "caravan city", places: "caravan cities",
    tide: "season", tides: { high: "Spring", falling: "Summer", low: "Winter", rising: "Thaw" },
    shoal: "oasis trail", shoals: "oasis trails",
    ending: "The caravans are home",
  },
};
