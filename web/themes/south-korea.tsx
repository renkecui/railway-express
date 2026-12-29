import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { areaEdges, areaFills, home, land } from "./south-korea-map.ts";
import type { Theme } from "./theme.ts";
import "./south-korea.css";

/** Najeonchilgi: black lacquer inlaid with mother-of-pearl, with dancheong colours on the roofs and moon jars for towns. */

const Defs = () => (
  <>
    <linearGradient id="south-korea-nacre" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="220" y2="150" spreadMethod="reflect">
      <stop offset="0" stopColor="#f3e6f2" /><stop offset=".22" stopColor="#b9e3dc" /><stop offset=".45" stopColor="#e9d6f1" /><stop offset=".68" stopColor="#a9d0ea" /><stop offset=".86" stopColor="#f5e9d2" /><stop offset="1" stopColor="#bfe8cf" />
    </linearGradient>
    <linearGradient id="south-korea-jar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffefa" /><stop offset=".6" stopColor="#ece8df" /><stop offset="1" stopColor="#b9b5b2" /></linearGradient>
    <pattern id="south-korea-shell" width="42" height="72.7" patternUnits="userSpaceOnUse">
      <path className="ko-shell" d="M21 0V12.1L0 24.2V48.5L21 60.6 42 48.5V24.2L21 12.1M21 60.6V72.7" />
    </pattern>
    <pattern id="south-korea-ripple" width="90" height="36" patternUnits="userSpaceOnUse">
      <path className="ko-ripple" d="M0 9q11-9 22.5 0t22.5 0 22.5 0 22.5 0M-45 27q11-9 22.5 0t22.5 0 22.5 0 22.5 0 22.5 0 22.5 0" />
    </pattern>
    <clipPath id="south-korea-home"><path d={home} /></clipPath>
  </>
);

type Spot = { x: number; y: number; s?: number; flip?: boolean };
const At = ({ x, y, s = 1, flip, children }: Spot & { children: React.ReactNode }) => <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>{children}</g>;

const Peaks = (p: Spot) => <At {...p}><path className="ko-peak" d="M-30 14Q-24-8-16-12-10-8-7 3-2-19 5-22 12-16 15 0 19-7 23-7 29-2 32 14Z" /><path className="ko-vein" d="M-16-7Q-17 4-20 13M-12 0-10 13M5-16Q4 0-1 13M9-8 11 13M23-2 22 13" /></At>;
const Pine = (p: Spot) => (
  <At {...p}><path className="ko-wire" d="M0 22Q6 12-1 4T4-14" /><path className="ko-pine" d="M-18 3Q-15-6-5-5 3-4 5 3ZM0-3Q4-12 13-10 21-8 21-2ZM-12-13Q-8-24 4-23 15-21 16-12Z" /></At>
);
const Cloud = (p: Spot) => <At {...p}><path className="ko-cloud" d="M-44 8Q-32 8-31 0-30-9-20-8-17-19-5-17 5-16 6-7 15-12 21-5 25 2 18 5M-20 8Q-10 9-9 1-10-5-15-3M-2 8H42M4 1Q-1 2 1 8" /></At>;
const Crane = (p: Spot) => (
  <At {...p}>
    <path className="ko-nacre" d="M-2 4Q-24-2-40-22-20-19-6-7-10-24-2-38 8-22 8-5 20-7 33-17L45-18 34-13Q22 2 8 6 0 8-2 4Z" /><path className="ko-gap" d="M-30-17-14-5M-22-17-9-6M-2-31 1-9M3-28 4-8" />
    <path className="ko-legs" d="M0 6-22 17M2 7-19 21" /><circle className="ko-crest" cx="33" cy="-17" r="2.2" />
  </At>
);
const Turtle = (p: Spot) => <At {...p}><path className="ko-nacre" d="M-20 6Q-18-14 0-14 18-14 20 6ZM20 2Q30-6 33 1 31 7 20 6ZM-14 8h8l-3 7h-7ZM7 8h8l2 7h-7ZM-20 3l-8 5 8 0Z" /><path className="ko-gap" d="M-8-12-11-3-5 5H5L11-3 8-12M-11-3H-19M11-3H19M0-14V-14" /></At>;
const Boat = (p: Spot) => <At {...p}><path className="ko-nacre" d="M-24 6H24L17 15H-17ZM-3-24V4H-19Q-17-14-3-24ZM2-19Q15-12 16 4H2Z" /><path className="ko-gap" d="M-16-4H-3M-13-11H-3M2-4H15M2-11H12" /></At>;

const NAMES: [string, number, number][] = [["Gyeonggi", 270, 66], ["Gangwon", 462, 58], ["Chungcheong", 498, 290], ["Jeolla", 354, 476], ["Gyeongbuk", 698, 342], ["Gyeongnam", 624, 564]];

const Ground = () => (
  <>
    <rect className="ko-lacquer" x="-300" y="-300" width="1600" height="1400" />
    <rect fill="url(#south-korea-ripple)" x="-300" y="-300" width="1600" height="1400" />
    <circle className="ko-moon" cx="905" cy="62" r="44" /><path className="ko-moon-mark" d="M880 60q10-14 24-10t20 14M886 78q14 8 32 0" />
    <path className="ko-halo" d={land} /><path className="ko-abroad" d={land} />
    <g clipPath="url(#south-korea-home)">
      <rect className="ko-land" x="-200" y="-150" width="1400" height="950" />
      {Object.entries(areaFills).map(([name, d]) => <path key={name} className={`ko-area ko-${name}`} d={d} />)}
      <rect fill="url(#south-korea-shell)" x="-200" y="-150" width="1400" height="950" />
      <path className="ko-seam" d={areaEdges} />
    </g>
    <path className="ko-coast" d={home} />
    <path className="ko-river" clipPath="url(#south-korea-home)" d="M100 130Q160 120 190 130T270 178 350 190 380 240 460 262 540 190M700 250Q620 250 560 330T530 420 500 440 560 460 640 500 690 560M470 300Q380 310 380 350T260 370 160 440" />
    <Peaks x={492} y={96} s={.85} /><Peaks x={600} y={190} /><Peaks x={672} y={248} s={.75} /><Peaks x={385} y={425} s={.85} /><Peaks x={520} y={330} s={.8} /><Peaks x={232} y={622} s={.62} />
    <Pine x={655} y={470} s={.7} /><Pine x={330} y={300} s={.7} /><Pine x={150} y={505} s={.65} />
    <Crane x={842} y={118} s={.85} /><Crane x={945} y={310} s={.7} /><Crane x={50} y={70} s={.8} flip /><Cloud x={760} y={80} /><Cloud x={930} y={420} s={1.1} flip /><Cloud x={30} y={235} s={.8} /><Cloud x={620} y={625} s={.9} />
    <Turtle x={890} y={545} s={1.05} /><Turtle x={35} y={470} s={.8} flip /><Boat x={45} y={365} s={.9} /><Boat x={855} y={600} s={.8} flip />
    {NAMES.map(([name, x, y]) => <text key={name} className="ko-name" x={x} y={y} textAnchor="middle">{name}</text>)}
  </>
);

/** A moon jar: round, white and a little uneven. */
const Place = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}><circle className="ko-tray" r="19.5" /><path className="ko-jar" d="M-5.5-14H5.5L6-11Q15-7 14.5 1.5 13 10 5.5 13H-5.5Q-14 9-14.5 1-14-7.5-6-11Z" /><path className="ko-glaze" d="M-9-3Q-8-7-4-8M-14 2Q0 5 14 1" /></g>
);

/** A palace gate with painted eaves. */
const Landmark = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="ko-tray is-gate" r="22" /><path className="ko-stone" d="M-13 5H13V14H4V11a4 4 0 0 0-8 0v3H-13Z" /><path className="ko-red" d="M-11-1H-8V5H-11ZM-4-1H-1V5H-4ZM1-1H4V5H1ZM8-1H11V5H8Z" />
    <path className="ko-green" d="M-13-4H13V-1H-13Z" /><path className="ko-roof" d="M-20-3Q-12-6-9-13H9Q12-6 20-3 0-6-20-3Z" /><path className="ko-ridge" d="M-10-14H10" />
  </g>
);

const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => <><path className={lit ? "ko-way is-lit" : "ko-way"} d={lane.rope} /><path className={lit ? "ko-way-in is-lit" : "ko-way-in"} d={lane.rope} /></>;
const Space = () => <circle className="ko-space" r="9.4" />;
/** A gauze lantern on its hoop, with a tassel. */
const Lantern = () => <><path className="ko-lamp" d="M-4-13H4V-11Q12.5-8 12.5 0T4 10.5V13H-4V10.5Q-12.5 8-12.5 0T-4-11Z" /><circle className="ko-flame" r="7.6" /></>;

export const southKorea: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "city", places: "cities",
    tide: "moon", tides: { high: "Full", falling: "Waning", low: "New", rising: "Waxing" },
    shoal: "coast road", shoals: "coast roads",
    ending: "The night is nearly over",
  },
};
