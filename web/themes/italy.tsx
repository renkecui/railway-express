import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { areaEdges, areaFills, home, land } from "./italy-map.ts";
import type { Theme } from "./theme.ts";
import "./italy.css";

/** A Roman floor mosaic: travertine and terracotta land, a sea-green sea laid in rows, a wave border, laurel. */

const TINTS: Record<string, number> = {
  Piemonte: 0, Liguria: 1, Lombardia: 2, Trentino: 0, Veneto: 1, Friuli: 3, "Emilia-Romagna": 3, Toscana: 0, Umbria: 2, Marche: 1,
  Lazio: 3, Abruzzo: 0, Campania: 1, Puglia: 2, Calabria: 3, Sicilia: 2, Sardegna: 0,
};

/** One small square stone after another, none quite like the next. */
const stones = (size: number, gap: number, count: number, kind: number) => {
  let d = "";
  for (let i = 0; i < count; i++) for (let j = 0; j < count; j++) {
    const wobble = (i * 7 + j * 13 + i * j * 5) % 9;
    if (wobble % 3 !== kind) continue;
    d += `M${(i * size + gap + (wobble % 2) * 0.7).toFixed(1)} ${(j * size + gap + (wobble % 4) * 0.3).toFixed(1)}h${(size - gap * 2).toFixed(1)}v${(size - gap * 1.8).toFixed(1)}h${(gap * 1.6 - size).toFixed(1)}Z`;
  }
  return d;
};

const Defs = () => (
  <>
    <pattern id="italy-sea" width="72" height="72" patternUnits="userSpaceOnUse" patternTransform="rotate(-9)">
      {[0, 1, 2].map((k) => <path key={k} className={`it-wave-${k}`} d={stones(9, 0.8, 8, k)} />)}
    </pattern>
    <pattern id="italy-stone" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
      {[0, 1].map((k) => <path key={k} className={`it-stone-${k}`} d={stones(7, 0.7, 8, k)} />)}
    </pattern>
    <clipPath id="italy-home"><path d={home} /></clipPath>
  </>
);

type Spot = { x: number; y: number; s?: number };
const At = ({ x, y, s = 1, children }: Spot & { children: React.ReactNode }) => <g transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>;

const Alp = ({ x, y, s }: Spot) => <At x={x} y={y} s={s}><path className="it-alp" d="M-26 16-8-14 0-4 7-18 27 16Z" /><path className="it-snow" d="M-8-14-13-6-8-7-5-3-2-6ZM7-18 2-9 7-10 10-6 13-8Z" /></At>;
const Cypress = ({ x, y, s }: Spot) => <At x={x} y={y} s={s}><path className="it-cypress" d="M0-17Q7-2 4 9H-4Q-7-2 0-17Z" /><path className="it-trunk" d="M0 9v5" /></At>;
const Olive = ({ x, y, s }: Spot) => <At x={x} y={y} s={s}><path className="it-trunk" d="M0 11Q-2 4 1-1" /><path className="it-olive" d="M-11-2Q-10-12 0-12 11-12 11-2 6 4 0 1-7 5-11-2Z" /></At>;
const Volcano = ({ x, y, s }: Spot) => (
  <At x={x} y={y} s={s}><path className="it-volcano" d="M-24 14Q-10 6-6-9H6Q10 6 24 14Z" /><path className="it-lava" d="M-6-9H6L3-3 1-6-1 0-3-5Z" /><path className="it-smoke" d="M0-13Q-7-19 0-24T2-34" /></At>
);
const Dolphin = ({ x, y, s, flip }: Spot & { flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * (s ?? 1)} ${s ?? 1})`}>
    <path className="it-dolphin" d="M-34 12Q-24-18 6-17L11-27 16-14Q30-10 38 2 26 4 16-1-6-6-18 14L-14 25-25 19-38 24Z" /><path className="it-belly" d="M-19 9Q-4-9 17-4" /><circle className="it-eye" cx="22" cy="-5" r="1.8" />
  </g>
);
const Octopus = ({ x, y, s }: Spot) => (
  <At x={x} y={y} s={s}>
    <path className="it-arms" d="M-7 3Q-14 20-27 13M-4 6Q-7 25-19 27M0 6Q1 24-5 32M4 6Q9 24 18 25M7 3Q15 17 28 9M-9-2Q-20 4-28-5M9-2Q20 2 26-8" />
    <path className="it-octopus" d="M-10 4Q-15-20 0-22 15-20 10 4 0 11-10 4Z" /><path className="it-eye" d="M-5-5a2 2 0 1 0 .1 0ZM5-5a2 2 0 1 0 .1 0Z" />
  </At>
);
const Ship = ({ x, y, s }: Spot) => (
  <At x={x} y={y} s={s}>
    <path className="it-sail" d="M-15-26H15Q19-14 14-3H-14Q-19-14-15-26Z" /><path className="it-stripe" d="M-7-26Q-9-14-6-3M7-26Q9-14 6-3" />
    <path className="it-hull" d="M-32-4Q-28 5-20 5H22Q31 4 33-9 37 6 25 15H-21Q-32 12-32-4Z" /><path className="it-oars" d="M-16 11l-5 11M-6 11l-5 11M4 11l-5 11M14 11l-5 11" />
  </At>
);
const Fish = ({ x, y, s, flip }: Spot & { flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * (s ?? 1)} ${s ?? 1})`}><path className="it-fish" d="M-15 0Q-2-12 12 0L21-7V7L12 0Q-2 12-15 0Z" /><path className="it-gill" d="M-6-5Q-3 0-6 5M1-5Q4 0 1 5" /></g>
);
const Laurel = ({ x, y, s }: Spot) => (
  <At x={x} y={y} s={s}>
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}><path className="it-stem" d="M2 34Q38 24 30-22" />
        {[[12, 31, 60], [24, 22, 40], [31, 8, 20], [33, -7, 2], [30, -21, -12]].map(([a, b, r]) => <path key={r} className="it-leaf" transform={`translate(${a} ${b}) rotate(${r})`} d="M0 0Q-13-3-11-15-1-12 0 0ZM0 0Q9-6 5-17-3-11 0 0Z" />)}
      </g>
    ))}
    <text className="it-title" textAnchor="middle" y="-2">MARE</text><text className="it-title" textAnchor="middle" y="14">NOSTRUM</text>
  </At>
);

const Ground = () => (
  <>
    <rect className="it-sea" x="-300" y="-300" width="1600" height="1400" />
    <rect fill="url(#italy-sea)" x="-300" y="-300" width="1600" height="1400" />
    <path className="it-shore-3" d={land} /><path className="it-shore-2" d={land} /><path className="it-shore-1" d={land} />
    <path className="it-abroad" d={land} />
    <g clipPath="url(#italy-home)">
      {Object.entries(areaFills).map(([name, d]) => <path key={name} className={`it-region it-tint-${TINTS[name]}`} d={d} />)}
      <path className="it-joint" d={areaEdges} /><path className="it-joint-in" d={areaEdges} />
    </g>
    <path fill="url(#italy-stone)" d={land} />
    <path className="it-coast" d={home} />
    <path className="it-river" clipPath="url(#italy-home)" d="M20 150Q90 170 130 140T230 122 330 142 430 160 490 175M440 262Q428 330 470 372T462 420" />
    {[[30, 72, .8], [82, 44, 1], [138, 8, 1.1], [215, 12, .9], [345, 22, 1.1], [520, 12, 1], [580, 34, .8], [22, 190, .8]].map(([x, y, s]) => <Alp key={x} x={x!} y={y!} s={s} />)}
    <Cypress x={432} y={336} /><Cypress x={443} y={341} s={.8} /><Cypress x={322} y={312} s={.8} /><Cypress x={331} y={315} />
    <Olive x={780} y={426} /><Olive x={798} y={432} s={.8} /><Olive x={902} y={452} s={.8} /><Olive x={172} y={505} /><Olive x={748} y={540} s={.9} />
    <Volcano x={658} y={428} s={.62} /><Volcano x={572} y={584} s={.85} />
    <Dolphin x={432} y={505} s={.85} /><Dolphin x={722} y={226} s={.95} flip /><Octopus x={318} y={545} s={.85} /><Ship x={62} y={350} s={.95} /><Ship x={905} y={570} s={1} />
    <Fish x={800} y={300} flip /><Fish x={568} y={180} s={.9} /><Fish x={58} y={500} s={.9} flip />
    <Laurel x={945} y={345} s={1.3} />
  </>
);

/** A round medallion of red, white and black stone. */
const Place = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="it-ring" r="18" /><circle className="it-dash" r="14.5" />
    <path className="it-star" d="M0-11 3-3 11 0 3 3 0 11-3 3-11 0-3-3Z" /><path className="it-pip" d="M-2.6-2.6h5.2v5.2h-5.2Z" />
  </g>
);

const SIGHTS: Record<string, string> = {
  // A lighthouse, a bell tower, an amphitheatre, a castle and a cathedral.
  genova: "M-4-14H4L6 13H-6ZM-7-14V-17H-3V-23H3V-17H7V-14Z",
  venezia: "M-5-9H5V13H-5ZM-6-11 0-24 6-11ZM-14 5H-7V13H-14ZM7 5H14V13H7Z",
  roma: "M-16-9Q0-14 7-10V-5Q14-4 16-1V11H-16ZM-13-5v4h3v-4ZM-7-6v4h3v-4ZM-1-6v4h3v-4ZM-13 3v6h3V3ZM-7 3v6h3V3ZM-1 3v6h3V3ZM5 3v6h3V3ZM11 3v6h3V3Z",
  napoli: "M-15-13h3v3h2v-3h3v3H7v-3h3v3h2v-3h3V12H4V5a4 4 0 0 0-8 0v7H-15ZM-4-17H4v6H-4Z",
  palermo: "M-14-2H14V12H3V6a3 3 0 0 0-6 0v6H-14ZM-7-3a7 7 0 0 1 14 0ZM-1-14H1v4H-1ZM-14-10h4v7h-4ZM10-10h4v7h-4Z",
};
const Landmark = ({ island: { id, x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}><circle className="it-ring" r="22" /><circle className="it-dash" r="19" /><path className="it-sight" fillRule="evenodd" d={SIGHTS[id] ?? SIGHTS.roma} /></g>
);

/** How many of the lane's spaces are sea; they lie in the middle. */
const seaOf = (lane: DrawnLane) => Number(lane.tags?.find((t) => t.startsWith("sea-spaces-"))?.slice(11) ?? 0);

const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => {
  const sea = seaOf(lane), first = Math.floor((lane.length - sea) / 2);
  return (
    <>
      <path className={`it-way${lit ? " is-lit" : ""}${sea ? " is-ferry" : ""}`} d={lane.rope} />
      {!lit && <path className={`it-way-in${sea ? " is-ferry" : ""}`} d={lane.rope} />}
      {!lit && lane.spaces.slice(first, first + sea).map((p) => (
        <g key={p.x} transform={`translate(${p.x} ${p.y})`}><circle className="it-swell" r="13.4" /><path className="it-crest" d="M-13-9Q-9-19-1-17 6-15 3-9 1-13-3-12-6-11-5-7Z" /></g>
      ))}
    </>
  );
};

const Space = ({ lane }: { lane: DrawnLane }) => <rect className="it-space" x="-8.6" y="-8.6" width="17.2" height="17.2" rx={lane.tags?.includes("ferry") ? 8.6 : 1.5} />;

/** An oil lamp seen from above, with its spout and handle. */
const Lantern = () => <><path className="it-lamp" d="M-4-12.5h8L6-9Q12-6 12 1 11 10 0 12-11 10-12 1-12-6-6-9Z" /><circle className="it-flame" cy=".5" r="7.6" /></>;

export const italy: Theme = {
  Defs, Ground, Place, Landmark, Way, Space, Lantern,
  terms: {
    place: "city", places: "cities",
    tide: "wind", tides: { high: "Maestrale", falling: "Libeccio", low: "Scirocco", rising: "Tramontana" },
    shoal: "coast road", shoals: "coast roads",
    ending: "The lamps have burned down",
  },
};
