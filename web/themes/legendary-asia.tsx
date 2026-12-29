import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { lakes, land } from "./legendary-asia-map.ts";
import type { Theme } from "./theme.ts";
import "./legendary-asia.css";

/** A landscape scroll: silk ground, ink outlines, malachite and azurite peaks standing in bands of mist. */

const Defs = () => (
  <>
    <linearGradient id="legendary-asia-malachite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3c8f78" /><stop offset="1" stopColor="#a9c7a2" stopOpacity=".15" /></linearGradient>
    <linearGradient id="legendary-asia-azurite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f6697" /><stop offset="1" stopColor="#7fb0b5" stopOpacity=".15" /></linearGradient>
    <linearGradient id="legendary-asia-mist" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f7eed8" stopOpacity="0" /><stop offset=".5" stopColor="#f7eed8" stopOpacity=".9" /><stop offset="1" stopColor="#f7eed8" stopOpacity="0" /></linearGradient>
    <pattern id="legendary-asia-waves" width="44" height="26" patternUnits="userSpaceOnUse">
      <path className="la-wave" d="M0 13a11 11 0 0 1 22 0M22 13a11 11 0 0 1 22 0M5 13a6 6 0 0 1 12 0M27 13a6 6 0 0 1 12 0M11 26a11 11 0 0 1 22 0M16 26a6 6 0 0 1 12 0" />
    </pattern>
    <pattern id="legendary-asia-silk" width="5" height="5" patternUnits="userSpaceOnUse"><path className="la-thread" d="M0 1H5M2 0V5" /></pattern>
  </>
);

/** x, y of the foot, height, and which pigment. */
const PEAKS: [number, number, number, "malachite" | "azurite"][] = [
  [82, 238, 62, "azurite"], [128, 226, 78, "malachite"], [176, 220, 90, "azurite"], [222, 216, 64, "malachite"], // Himalaya and the plateau
  [186, 342, 62, "malachite"], [306, 262, 74, "malachite"], [336, 288, 88, "azurite"], [310, 222, 52, "azurite"],
  [424, 262, 60, "malachite"], [436, 300, 50, "azurite"], [330, 406, 50, "malachite"],
  [310, 82, 48, "azurite"], [338, 90, 38, "malachite"], [466, 60, 34, "malachite"], [590, 116, 34, "azurite"],
  [720, 122, 40, "malachite"], [586, 300, 44, "malachite"], [440, 408, 40, "azurite"], [606, 588, 0, "malachite"],
];
const Peak = ([x, y, h, pigment]: (typeof PEAKS)[number]) => {
  const w = h * .52;
  return h > 0 && (
    <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
      <path className="la-peak" fill={`url(#legendary-asia-${pigment})`} d={`M${-w} 0C${-w * .7} ${-h * .3} ${-w * .5} ${-h * .5} ${-w * .32} ${-h * .8}Q${-w * .1} ${-h * 1.08} ${w * .12} ${-h * .92}C${w * .4} ${-h * .7} ${w * .5} ${-h * .4} ${w} 0`} />
      <path className="la-crease" d={`M${-w * .08} ${-h * .9}C${-w * .2} ${-h * .6} ${w * .06} ${-h * .5} ${-w * .06} ${-h * .22}M${w * .2} ${-h * .72}C${w * .16} ${-h * .5} ${w * .42} ${-h * .42} ${w * .4} ${-h * .2}`} />
    </g>
  );
};

const Mist = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <path fill="url(#legendary-asia-mist)" d={`M${x} ${y}q${w * .25}-9 ${w * .5}-2t${w * .5}-2v9q${-w * .25} 7 ${-w * .5} 2t${-w * .5} 3Z`} />
);

const Pine = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="la-trunk" d="M0 12C-3 5 3 0-1-9" /><path className="la-needles" d="M-13-4q7-7 14 0ZM-5-10q7-7 13 0ZM0 3q6-6 12 0Z" /></g>
);
const Bamboo = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="la-cane" d="M-4 14V-14M4 14V-9" /><path className="la-needles" d="M-4-8q-9 0-11 6 8 1 11-6ZM4-5q9-1 11 5-8 2-11-5ZM-4-14q8-2 11 3-8 3-11-3Z" /></g>
);
const Crane = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="la-crane" d="M-20-7Q-8-9 0 0 6-13 19-14 11-7 7 2l12 3-13 1Q-4 6-20-7Z" /><circle className="la-red" cx="19.5" cy="4.6" r="1.7" /></g>
);
const Junk = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><path className="la-sail" d="M-2-22Q12-16 11 3H-2ZM-6-14Q-15-8-14 3h8Z" /><path className="la-batten" d="M-2-13 9-10M-2-5 11-4" /><path className="la-hull" d="M-20 5H18l4-4-6 12H-13Z" /></g>
);

const Ground = () => (
  <>
    <rect className="la-sea" x="-200" y="-150" width="1400" height="950" />
    <rect fill="url(#legendary-asia-waves)" x="-200" y="-150" width="1400" height="950" />
    <path className="la-wash" d={land} />
    <path className="la-land" d={land} />
    <path className="la-lake" d={lakes} />
    <g className="la-river">
      <path d="M318 176C350 210 410 190 430 150S520 130 520 170 560 200 640 130" />
      <path d="M290 232C340 250 380 290 424 272S520 270 560 236 640 240 706 226" />
      <path d="M300 250C340 320 330 360 400 390S440 450 490 496" />
      <path d="M160 236C200 250 260 236 262 290S190 340 176 402" />
    </g>
    {PEAKS.map(Peak)}
    <Mist x={40} y={236} w={230} /><Mist x={246} y={288} w={170} /><Mist x={120} y={340} w={140} /><Mist x={380} y={300} w={120} /><Mist x={270} y={92} w={110} /><Mist x={560} y={300} w={90} />
    <Pine x={836} y={112} /><Pine x={690} y={150} /><Pine x={440} y={104} /><Pine x={916} y={228} />
    <Bamboo x={452} y={342} /><Bamboo x={598} y={264} /><Bamboo x={312} y={458} />
    <Crane x={830} y={400} /><Crane x={868} y={436} /><Crane x={226} y={92} />
    <Junk x={600} y={440} /><Junk x={880} y={520} /><Junk x={130} y={520} />
    <rect fill="url(#legendary-asia-silk)" x="-200" y="-150" width="1400" height="950" />
  </>
);

/** A round of silk with an ink edge and a brushed ring. */
const Place = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="la-disc" r="17" /><path className="la-brush" d="M-8.5-9.5A13 13 0 1 0 6-11.6" /><rect className="la-seal" x="-5" y="-5" width="10" height="10" rx="1.6" />
  </g>
);

/** A tiered tower with a red seal colour. */
const Landmark = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="la-disc" r="21" />
    <path className="la-tower" d="M-8 15V7H8v8ZM-6 5v-6H6v6ZM-4-3v-6h8v6Z" />
    <path className="la-roof" d="M-15 8Q-9 7-7 2H7Q9 7 15 8ZM-12-1Q-7-2-5-6H5Q7-2 12-1ZM-9-9Q-4-10 0-18 4-10 9-9Z" />
  </g>
);

/** One small peak for every lantern the pass costs. */
const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => {
  const peaks = lane.tags?.includes("pass") ? (lane.length <= 3 ? 1 : 2) : 0;
  const { floats } = lane;
  return (
    <>
      <path className={lit ? "la-path is-lit" : "la-path"} d={lane.rope} />
      {!lit && <path className="la-path-ink" d={lane.rope} />}
      {Array.from({ length: peaks }, (_, i) => {
        const a = floats[lane.length > 3 ? i * (lane.length - 2) : 0]!, b = floats[lane.length > 3 ? i * (lane.length - 2) + 1 : 1]!;
        return (
          <g key={i} className="la-toll" transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 15})`}>
            <path className="la-toll-peak" d="M-15 10Q-7 2-3-9 0-14 4-9 8 2 15 10Z" /><path className="la-toll-snow" d="M-4-6Q0-15 5-6L2-3 0-6-2-2Z" />
          </g>
        );
      })}
    </>
  );
};

const Space = () => <circle className="la-space" r="9.6" />;

/** A paper lantern with ribs. */
const Lantern = () => (
  <>
    <path className="la-cap" d="M-5-13.5H5V-9H-5ZM-4 9H4v4.5H-4Z" />
    <ellipse className="la-paper" rx="12.5" ry="10.5" />
    <circle className="la-glow" r="7.2" />
  </>
);

export const legendaryAsia: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "city", places: "cities",
    tide: "wind", tides: { high: "Following", falling: "Easing", low: "Typhoon", rising: "Turning" },
    shoal: "island passage", shoals: "island passages",
    ending: "The scroll is full",
  },
};
