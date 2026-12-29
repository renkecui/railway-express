import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { borders, land, lines, rivers } from "./united-kingdom-map.ts";
import type { Theme } from "./theme.ts";
import "./united-kingdom.css";

/** A steel engraving from the patent office: soot-black sea cut with fine lines, buff land, brick works and brass. */

const Defs = () => (
  <>
    <pattern id="united-kingdom-water" width="60" height="12" patternUnits="userSpaceOnUse">
      <path className="uk-cut" d="M0 3Q15 0 30 3T60 3M0 9Q15 12 30 9T60 9" />
    </pattern>
    <pattern id="united-kingdom-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <path className="uk-hatch" d="M0 1H7" />
    </pattern>
    <pattern id="united-kingdom-brick" width="8" height="6" patternUnits="userSpaceOnUse">
      <rect className="uk-brick" width="8" height="6" /><path className="uk-mortar" d="M0 0H8M0 3H8M2 0V3M6 3V6" />
    </pattern>
  </>
);

/** Teeth on the outside, so that every place is a wheel of the works. */
const gear = (teeth: number, outer: number, inner: number) => "M" + Array.from({ length: teeth * 4 }, (_, i) => {
  const angle = ((i + 0.5) / (teeth * 4)) * Math.PI * 2, r = i % 4 < 2 ? outer : inner;
  return `${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`;
}).join("L") + "Z";
const COG = gear(12, 19, 15.5), BIG_COG = gear(16, 24, 20.5), HUGE_COG = gear(20, 46, 39);

type Spot = [x: number, y: number, s?: number];
const at = ([x, y, s = 1]: Spot) => ({ transform: `translate(${x} ${y}) scale(${s})` });

/** Highlands: a lit side and a side shaded with strokes. */
const Hill = (spot: Spot) => (
  <g key={spot.join()} {...at(spot)}><path className="uk-hill" d="M-24 11 -9-9-4-5 4-15 24 11Z" /><path className="uk-ink" d="M4-15 1-4 5 2 2 11M7-10 9 11M11-5 14 11M15 0 18 11M-9-9-10 0-7 11M-6-6-4 11" /></g>
);
const Tree = (spot: Spot) => (
  <g key={spot.join()} {...at(spot)}><path className="uk-tree" d="M0 9V1M-9 0A5 5 0 0 1-6-7 7 7 0 0 1 6-7 5 5 0 0 1 9 0 5 5 0 0 1 0 2 5 5 0 0 1-9 0Z" /><path className="uk-ink" d="M-3-6 1-10M0-2 6-8M4 0 8-4" /></g>
);
const Works = (spot: Spot) => (
  <g key={spot.join()} {...at(spot)}>
    <path className="uk-smoke" d="M-13-24C-19-33-8-36-12-44S0-52 8-50M2-18C-3-27 8-30 5-37S16-45 22-42" />
    <path fill="url(#united-kingdom-brick)" className="uk-wall" d="M-22 12V-4L-16-9V-23H-10V-8L-8-10-1-4V-17H5V-4L8-10 22-2V12Z" />
    <path className="uk-window" d="M-18 2h5v5h-5ZM-7 2h5v5h-5ZM4 2h5v5H4ZM13 2h5v5h-5Z" />
  </g>
);
const Sheep = (spot: Spot) => (
  <g key={spot.join()} {...at(spot)}><path className="uk-ink" d="M-4 3V8M4 3V8" /><path className="uk-fleece" d="M-8 0A4 4 0 0 1-4-5 4 4 0 0 1 4-5 4 4 0 0 1 8 0 4 4 0 0 1 3 4H-4A4 4 0 0 1-8 0Z" /><ellipse className="uk-soot" cx="9" cy="-3" rx="3" ry="2.2" /></g>
);
const Steamer = (spot: Spot) => (
  <g key={spot.join()} {...at(spot)}>
    <path className="uk-smoke" d="M-1-19C-9-24-17-20-23-26S-38-26-44-32" />
    <path className="uk-buff" d="M-32 2H34L27 14H-26ZM-14-6H16V2H-14ZM-5-19H3V-6H-5Z" />
    <path className="uk-ink" d="M-32 2H34M-28 6H31M-27 10H29M-22 2V-17M-22-15-32 2M-22-15-14-6M24 2V-14M24-12 34 2M24-12 16-6M-10-2h3M-4-2h3M2-2h3M8-2h3" />
    <circle className="uk-wheel" cx="1" cy="6" r="9" /><path className="uk-ink" d="M1-3V15M-8 6H10M-5 0 7 12M7 0-5 12" />
    <path className="uk-white" d="M-40 17q8-4 16 0t16 0 16 0 16 0 16 0" />
  </g>
);

/** The specimen drawing in the corner: a locomotive with its dimensions. */
const Patent = () => (
  <g transform="translate(30 34)">
    <path className="uk-sheet" d="M0 0H262V152H0Z" /><path className="uk-frame" d="M6 6H256V146H6Z" />
    <path className="uk-corner" d="M6 18A12 12 0 0 0 18 6M244 6A12 12 0 0 0 256 18M6 134A12 12 0 0 1 18 146M244 146A12 12 0 0 1 256 134" />
    <text className="uk-title" x="131" y="28" textAnchor="middle">LETTERS PATENT</text>
    <g transform="translate(130 86)">
      <path className="uk-draw" d="M-62-14H28V12H-62ZM28-34H58V16H28ZM24-38H62V-34H24ZM34-28H50V-14H34ZM-54-14V-36H-42V-14M-57-40H-39V-36H-57ZM-22-14V-22A6 6 0 0 1-10-22V-14M6-14V-20H16V-14M-62 12-76 24H-62ZM-62 16H62V20H-62Z" />
      <path className="uk-shade" d="M-60-9H26M-60-6H26M-60 6H26M-60 9H26M-48-34V-15M-45-34V-15M30-10H56M30-6H56M30-2H56M30 2H56M30 6H56" />
      {[-44, -8, 26].map((x) => <g key={x} transform={`translate(${x} 22)`}><circle className="uk-draw" r="14" /><circle className="uk-draw" r="3" /><path className="uk-shade" d="M0-14V14M-14 0H14M-10-10 10 10M10-10-10 10" /></g>)}
      <path className="uk-draw" d="M-44 26H26" />
      <path className="uk-dimension" d="M-76 45H62M-76 41V49M62 41V49M78-38V36M74-38H82M74 36H82M-48-40-72-28" />
    </g>
    <text className="uk-fig" x="30" y="50">Fig. 1</text><text className="uk-fig" x="218" y="82">a</text><text className="uk-fig" x="50" y="66">b</text>
  </g>
);

/** Two wheels in mesh, where another map would have its compass. */
const Gears = () => (
  <g transform="translate(930 150)">
    {[[0, 0, 1], [-52, 42, .52]].map(([x, y, s]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s}) rotate(${x === 0 ? 0 : 9})`}>
        <path className="uk-brass" d={HUGE_COG} /><circle className="uk-rim" r="33" /><circle className="uk-rim" r="9" />
        <path className="uk-spoke" d="M0-33V-9M0 33V9M-33 0H-9M33 0H9M-23-23-7-7M23 23 7 7M23-23 7-7M-23 23-7 7" />
      </g>
    ))}
    <path className="uk-brass" d="M-4-52 0-74 4-52Z" /><text className="uk-north" y="-78" textAnchor="middle">N</text>
  </g>
);

const Ground = () => (
  <>
    <rect className="uk-sea" x="-500" y="-500" width="2000" height="1650" />
    <rect fill="url(#united-kingdom-water)" x="-500" y="-500" width="2000" height="1650" />
    <path className="uk-shore-3" d={land} /><path className="uk-shore-2" d={land} /><path className="uk-shore-1" d={land} />
    <path className="uk-land" d={land} /><path fill="url(#united-kingdom-hatch)" d={land} />
    <path className="uk-river-bank" d={rivers} /><path className="uk-river" d={rivers} />
    <path className="uk-border" d={lines + borders} />
    {([[540, 118, 1], [440, 140, .8], [520, 172, 1], [416, 90, .9], [612, 128, .7], [520, 300, .8], [628, 340, .9], [640, 372, .7], [512, 452, .8], [524, 480, .7], [122, 548, .7], [230, 556, .6], [120, 360, .7], [270, 296, .6]] as Spot[]).map(Hill)}
    {([[768, 420, .9], [890, 470, 1], [880, 530, .9], [690, 575, .8], [780, 528, .8], [470, 588, .7], [238, 462, .9], [180, 450, .8], [260, 366, .8]] as Spot[]).map(Tree)}
    {([[640, 420, .8], [712, 500, .72], [612, 482, .62]] as Spot[]).map(Works)}
    {([[210, 350, .9], [226, 356, .7], [582, 306, .8], [872, 400, .9], [450, 60, .8]] as Spot[]).map(Sheep)}
    {([[800, 236, 1.1], [60, 560, .8], [392, 552, .7]] as Spot[]).map(Steamer)}
    <Patent /><Gears />
  </>
);

/** A brass cog with a bolt at its heart. */
const Place = ({ island: { x, y, port } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="uk-cog" d={port ? BIG_COG : COG} />
    <circle className="uk-cog-face" r={port ? 17 : 11.5} />
    {!port && <><path className="uk-bolt" d="M0-6.5 5.6-3.2V3.2L0 6.5-5.6 3.2V-3.2Z" /><circle className="uk-cog-face" r="2" /></>}
  </g>
);

const SIGHTS: Record<string, string> = {
  london: "M-4 14V-7H4V14ZM-5-7H5V-14H-5ZM-4-14 0-22 4-14ZM-12 14V4H-4V14ZM4 14V4H12V14Z",
  aberdeen: "M-3-8H3L6 14H-6ZM-4-14H4V-8H-4ZM-5-14 0-19 5-14ZM-10 14H10V16H-10Z",
  hull: "M-12 14V11H12V14ZM-6 11-2-12H2L6 11H3L0-4-3 11ZM-2-12 12-8V-5L2-8V-14H-4V-9Z",
  belfast: "M-13 14V-14H13V14H9V-6H-9V14ZM-9-10H9V-12H-9ZM-6 14-7 7H7L5 14ZM-1 7V-6H1V7Z",
  cork: "M-12 14V-2L-8-6-4-2V-12L0-18 4-12V-2L8-6 12-2V14H3V8A3 3 0 0 0-3 8V14Z",
};
const Landmark = ({ island: { id, x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y}) scale(.88)`}><path className="uk-sight" fillRule="evenodd" d={SIGHTS[id] ?? SIGHTS.aberdeen} />{id === "london" && <circle className="uk-clock" cy="-10.5" r="2.4" />}</g>
);

/** Iron rails on sleepers; a chain across the sea, where one space asks for moonlight. */
const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => {
  const ferry = lane.tags?.includes("ferry"), first = lane.floats[0]!;
  if (ferry) return (
    <>
      <path className={lit ? "uk-chain is-lit" : "uk-chain"} d={lane.rope} />
      {!lit && <g transform={`translate(${first.x} ${first.y})`}><circle className="uk-moon-disc" r="14.5" /><path className="uk-moon" d="M3-21A7 7 0 1 0 10-12 6 6 0 0 1 3-21Z" /></g>}
    </>
  );
  return (
    <>
      <path className="uk-sleepers" d={lane.rope} />
      <path className={lit ? "uk-bed is-lit" : "uk-bed"} d={lane.rope} />
      {!lit && <path className="uk-rails" d={lane.rope} />}
    </>
  );
};

/** A riveted plate; ferries have portholes. */
const Space = ({ lane }: { lane: DrawnLane }) => (lane.tags?.includes("ferry")
  ? <circle className="uk-plate" r="9.4" />
  : <><path className="uk-plate" d="M-6-9H6L9-6V6L6 9H-6L-9 6V-6Z" /><path className="uk-rivets" d="M-6.3-6.3h0M6.3-6.3h0M-6.3 6.3h0M6.3 6.3h0" /></>);

/** A railway hand lamp seen from the front: carrying ring, vented top and a round lens. */
const Lantern = () => (
  <>
    <path className="uk-ring" d="M-4-10A4 3 0 0 1 4-10" />
    <path className="uk-lamp" d="M-6-11H6L8-8H11V9L9 12H-9L-11 9V-8H-8Z" />
    <circle className="uk-lens" r="7.8" />
  </>
);

export const unitedKingdom: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "city", places: "cities",
    tide: "pressure", tides: { high: "High", falling: "Falling", low: "Low", rising: "Rising" },
    shoal: "incline", shoals: "inclines",
    ending: "The fires are banked",
  },
};
