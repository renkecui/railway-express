import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { borders, lakes, land, rivers } from "./france-map.ts";
import type { Theme } from "./theme.ts";
import "./france.css";

/** A poster of the 1900s: whiplash lines in old gold, a sage sea, ivory land, lilies, dragonflies and wrought iron. */

const Defs = () => (
  <>
    <linearGradient id="france-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9cbb4" /><stop offset="1" stopColor="#7fa596" /></linearGradient>
    <linearGradient id="france-land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbf3df" /><stop offset="1" stopColor="#f3dfca" /></linearGradient>
  </>
);

type Spot = [x: number, y: number, s?: number, turn?: number];
const at = ([x, y, s = 1, turn = 0]: Spot) => `translate(${x} ${y}) rotate(${turn}) scale(${s})`;

const Lily = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}>
    <path className="fr-stem" d="M0 4C-4 40 16 62-2 104M0 60C-20 56-34 38-32 20-14 26-2 40 0 60ZM4 78C24 74 36 60 36 42 18 46 6 60 4 78Z" />
    <path className="fr-petal" d="M0 6C-22 4-32-14-30-32-14-26-4-12 0 6ZM0 6C22 4 32-14 30-32 14-26 4-12 0 6Z" />
    <path className="fr-petal is-front" d="M0 8C-14-6-13-28 0-44 13-28 14-6 0 8Z" />
    <path className="fr-vein" d="M0 4V-34M-4 0C-10-10-18-20-26-28M4 0C10-10 18-20 26-28" /><path className="fr-pollen" d="M-5-20h0M5-20h0M0-26h0" />
  </g>
);
const Dragonfly = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}>
    <path className="fr-wing" d="M0-8C-18-26-48-30-58-22-52-8-22-2 0-6ZM0-8C18-26 48-30 58-22 52-8 22-2 0-6ZM0-3C-20-2-44 10-48 20-32 22-10 10 0 0ZM0-3C20-2 44 10 48 20 32 22 10 10 0 0Z" />
    <path className="fr-vein" d="M0-7C-18-16-38-22-54-21M0-7C18-16 38-22 54-21M0-2C-16 2-34 12-45 18M0-2C16 2 34 12 45 18M-30-25-26-9M30-25 26-9M-42-26-40-14M42-26 40-14" />
    <path className="fr-body" d="M0-18A5 5 0 0 1 4-10L3 2C4 20 2 36 0 48-2 36-4 20-3 2L-4-10A5 5 0 0 1 0-18Z" /><path className="fr-eyes" d="M-3.4-16h0M3.4-16h0" />
  </g>
);
/** Alps and Pyrenees, folded like a paper fan. */
const Peak = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="fr-peak" d="M-26 14C-16 10-10-8 0-20 10-8 16 10 26 14Z" /><path className="fr-snow" d="M-8-9Q-4-15 0-20 4-15 8-9 4-11 2-6-1-10-3-5-5-10-8-9Z" /><path className="fr-fold" d="M0-6C-2 4-6 10-10 14M4-4C6 6 10 11 14 14" /></g>
);
const Vine = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="fr-tendril" d="M-12-8C-4-16 6-14 12-8S20 4 14 4 12-4 16-2" /><path className="fr-leaf" d="M-2-10C-14-16-18-6-14-1-8 0-4-4-2-10Z" /><path className="fr-grape" d="M-3-4h0M3-4h0M9-4h0M0 1h0M6 1h0M3 6h0" /></g>
);
const Lavender = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="fr-tendril" d="M-8 14C-8 4-10-2-12-8M0 14V-12M8 14C8 4 10-2 12-8" /><path className="fr-lavender" d="M-12-8-11-2M0-13V-4M12-8 11-2" /></g>
);
const Mill = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="fr-house" d="M-7 16-5-6H5L7 16ZM-6-6Q0-15 6-6Z" /><path className="fr-sails" d="M0-6-15-15M0-6 9-21M0-6 15 3M0-6-9 9" /></g>
);
const Chateau = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="fr-house" d="M-18 14V-2H-10V2H10V-2H18V14Z" /><path className="fr-roof" d="M-20-2-14-15-8-2ZM8-2 14-15 20-2ZM-10 2-6-7H6L10 2Z" /><path className="fr-door" d="M-3 14V9Q0 4 3 9V14Z" /></g>
);
const Yacht = (spot: Spot) => (
  <g key={spot.join()} transform={at(spot)}><path className="fr-sail" d="M0-26C16-16 18-4 14 4H0ZM-3-20C-14-10-15-2-12 4H-3Z" /><path className="fr-hull" d="M-20 7C-8 11 10 11 24 5 20 14 14 17 6 17H-8C-14 17-18 12-20 7Z" /></g>
);

/** Long whips of water, each tightening into a curl. */
const WAVES = [
  "M-190 470C-60 430 20 520 90 470S170 400 120 392 90 430 118 436",
  "M-190 520C-40 490 40 570 130 526S190 470 156 462 128 490 150 498",
  "M-190 90C-90 40 0 140 90 90S200 20 160 6 116 40 140 50",
  "M-190 130C-80 90 20 180 120 130S180 90 158 78",
  "M1190 640C1080 600 1040 680 960 640S880 640 900 660",
  "M1190 700C1060 660 1000 740 880 700S760 690 780 712",
];

const Ground = () => (
  <>
    <rect fill="url(#france-sea)" x="-500" y="-500" width="2000" height="1650" />
    {WAVES.map((d) => <path key={d} className="fr-wave" d={d} />)}
    <path className="fr-shore-3" d={land} /><path className="fr-shore-2" d={land} /><path className="fr-shore-1" d={land} />
    <path fill="url(#france-land)" className="fr-land" d={land} /><path className="fr-lake" d={lakes} />
    <path className="fr-border" d={borders} />
    <path className="fr-river-bank" d={rivers} /><path className="fr-river" d={rivers} />
    {([[900, 470, 1], [872, 520, .9], [860, 460, .8], [940, 510, .8], [930, 440, .9], [890, 352, .7], [350, 622, .8], [400, 632, .9], [450, 634, .8], [510, 636, .7], [670, 512, .7], [560, 520, .7]] as Spot[]).map(Peak)}
    {([[380, 520, 1], [700, 210, .9], [782, 372, .9], [432, 418, .8]] as Spot[]).map(Vine)}
    {([[718, 520, 1], [846, 560, .9], [742, 505, .8]] as Spot[]).map(Lavender)}
    {Mill([590, 106, .9])}{Mill([320, 340, .8])}{Chateau([448, 398, .85])}{Chateau([318, 204, .7])}
    {Yacht([170, 440, .9])}{Yacht([330, 62, .8])}{Yacht([830, 632, .7])}
    {Lily([60, 470, 1.15, -8])}{Lily([118, 520, .8, 12])}{Lily([1000, 610, .7, 6])}
    {Dragonfly([92, 82, 1, -24])}{Dragonfly([180, 520, .6, 30])}{Dragonfly([965, 80, .8, 20])}
  </>
);

/** A wrought-iron rose: four scrolls round an enamel button. */
const SCROLLS = "M0-7C-9-10-9-19-1-19 4-19 5-14 1-13M0 7C9 10 9 19 1 19-4 19-5 14-1 13M7 0C10-9 19-9 19-1 19 4 14 5 13 1M-7 0C-10 9-19 9-19 1-19-4-14-5-13-1";
const Place = ({ island: { x, y, port } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className={port ? "fr-ground is-great" : "fr-ground"} r={port ? 24 : 20} />
    {port ? <circle className="fr-iron-ring" r="21" /> : <><path className="fr-iron" d={SCROLLS} /><circle className="fr-button" r="7.5" /><circle className="fr-gleam" r="2.6" /></>}
  </g>
);

const SIGHTS: Record<string, string> = {
  paris: "M-1-20H1L2-9H4V-6H3C4 2 7 9 13 15H6C5 9 3 7 0 7S-5 9-6 15H-13C-7 9-4 2-3-6H-4V-9H-2ZM-3 4H3L2-3H-2Z",
  marseille: "M-4 15-3-9H3L4 15ZM-5-9V-11H5V-9ZM-3-11V-16H3V-11ZM-4-16 0-20 4-16ZM-13 15Q-9 9-5 12V15ZM13 15Q9 9 5 12V15Z",
  strasbourg: "M-11 15V-2H-7V-6H-5L-3-20-1-6H2V-1H11V15H4V9Q0 4-4 9V15ZM-2 0A3 3 0 1 0-1.9 0Z",
  lille: "M-6 15V-6H6V15H2V9H-2V15ZM-7-6V-9H7V-6ZM-4-9V-13H4V-9ZM-4-13Q0-15 0-21 0-15 4-13ZM-3-3V2H3V-3Z",
  brest: "M-5 15-3-10H3L5 15ZM-4-10V-12H4V-10ZM-3-12V-16H3V-12ZM-3-16 0-20 3-16ZM5-15 14-18V-10L5-13ZM-5-15-14-18V-10L-5-13Z",
};
const Landmark = ({ island: { id, x, y } }: { island: DrawnIsland }) => <path className="fr-sight" fillRule="evenodd" transform={`translate(${x} ${y + 1}) scale(.86)`} d={SIGHTS[id] ?? SIGHTS.paris} />;

const uncharted = (lane: DrawnLane) => !lane.cargo && lane.tags?.includes("marker-lane");

const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => (lit
  ? <><path className="fr-vine is-lit" d={lane.rope} /><path className="fr-thread is-lit" d={lane.rope} /></>
  : uncharted(lane) ? <path className="fr-pencil" d={lane.rope} />
  : <><path className="fr-vine" d={lane.rope} /><path className="fr-thread" d={lane.rope} /></>);

/** A pencilled ring until somebody charts the lane, then an enamel marker held by two leaves. */
const Space = ({ lane }: { lane: DrawnLane }) => (uncharted(lane)
  ? <circle className="fr-blank" r="8" />
  : <>
      {lane.tags?.includes("marker-lane") && <path className="fr-clasp" d="M-6-7C-12-9-13-3-9 1ZM6 7C12 9 13 3 9-1Z" />}
      <circle className="fr-enamel" r="9" />
    </>);

/** A lamp of coloured glass: a tulip shade on an iron cap. */
const Lantern = () => (
  <>
    <path className="fr-shade" d="M0-13C4-9 9-11 11-6 14 0 11 9 5 12H-5C-11 9-14 0-11-6-9-11-4-9 0-13Z" />
    <path className="fr-lead" d="M-5 12C-9 4-8-4-5-9M5 12C9 4 8-4 5-9" /><circle className="fr-light" r="7.4" />
  </>
);

export const france: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "city", places: "cities",
    tide: "season", tides: { high: "Summer", falling: "Autumn", low: "Winter", rising: "Spring" },
    shoal: "hill road", shoals: "hill roads",
    ending: "The last lamps are being lit",
  },
};
