import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { ShapeAt } from "../symbols.tsx";
import { borders, home, land } from "./iberia-map.ts";
import type { Theme } from "./theme.ts";
import "./iberia.css";

/** A wall of glazed tiles: the land painted in cobalt on white, yellow stars, and paper garlands for the festivals. */

const Defs = () => (
  <>
    <pattern id="iberia-sea" width="80" height="80" patternUnits="userSpaceOnUse">
      <path className="ib-motif" d="M0 13Q13 13 13 0M67 0Q67 13 80 13M0 67Q13 67 13 80M67 80Q67 67 80 67M40 27Q45 35 53 40 45 45 40 53 35 45 27 40 35 35 40 27Z" />
      <path className="ib-motif-fill" d="M40 34 42 38 46 40 42 42 40 46 38 42 34 40 38 38ZM0 6Q6 6 6 0H0ZM74 0Q74 6 80 6V0ZM0 74Q6 74 6 80H0ZM74 80Q74 74 80 74V80Z" />
      <path className="ib-joint" d="M0 .6H80M.6 0V80" />
    </pattern>
    <pattern id="iberia-land" width="80" height="80" patternUnits="userSpaceOnUse">
      <path className="ib-star-faint" d="M40 12 46 26 60 20 54 34 68 40 54 46 60 60 46 54 40 68 34 54 20 60 26 46 12 40 26 34 20 20 34 26Z" />
      <path className="ib-joint-land" d="M0 .6H80M.6 0V80" />
    </pattern>
  </>
);

type Spot = { x: number; y: number; s?: number; flip?: boolean };
const At = ({ x, y, s = 1, flip, children }: Spot & { children: React.ReactNode }) => <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>{children}</g>;

const Peak = (p: Spot) => <At {...p}><path className="ib-peak" d="M-24 13-7-13 2 0 9-9 25 13Z" /><path className="ib-brush" d="M-7-13-12 13M9-9 6 13M-7-13-1 13M9-9 15 13" /></At>;
const Mill = (p: Spot) => (
  <At {...p}><path className="ib-white" d="M-8 17-6-6H6L8 17Z" /><path className="ib-sun" d="M-8-6 0-15 8-6Z" /><path className="ib-sails" d="M0-7-17-20M0-7 17-20M0-7-15 8M0-7 15 8" /><path className="ib-cloth" d="M-3-8-15-20-19-16-6-5ZM3-8 15-20 19-16 6-5ZM-4-5-16 5-12 9-2-3ZM4-5 16 5 12 9 2-3Z" /></At>
);
const Olive = (p: Spot) => <At {...p}><path className="ib-trunk" d="M0 12Q-3 5 1 0" /><path className="ib-leaf" d="M-12-1Q-12-11-2-12 10-13 12-3 9 5 1 1-8 6-12-1Z" /></At>;
const Orange = (p: Spot) => <At {...p}><path className="ib-trunk" d="M0 13V2" /><circle className="ib-leaf" cy="-4" r="10" /><path className="ib-fruit" d="M-5-7a2.4 2.4 0 1 0 .1 0ZM3-10a2.4 2.4 0 1 0 .1 0ZM4-2a2.4 2.4 0 1 0 .1 0Z" /></At>;
const Caravel = (p: Spot) => (
  <At {...p}>
    <path className="ib-line" d="M-10-30V10M12-24V10" /><path className="ib-sail" d="M-10-29Q8-22 6-1L-10 3ZM12-23Q26-16 25-1L12 3ZM-13-25Q-27-14-28 1L-13 3Z" />
    <path className="ib-hull" d="M-34 4-27 6H26L35-1Q34 14 23 19H-22Q-33 15-34 4Z" /><path className="ib-swirl" d="M-44 25q7-7 14 0t14 0 14 0 14 0 14 0 14 0" />
  </At>
);
const Sardine = (p: Spot) => <At {...p}><path className="ib-fish" d="M-22 0Q-6-11 14-2L24-9 21 0 24 9 14 2Q-6 11-22 0Z" /><path className="ib-line" d="M-12-5Q-8 0-12 5M-4-2H8M-4 2H8" /><circle className="ib-dot" cx="-16" cy="-1" r="1.4" /></At>;
const Sun = (p: Spot) => (
  <At {...p}>{Array.from({ length: 12 }, (_, i) => <path key={i} className={i % 2 ? "ib-sun" : "ib-red"} transform={`rotate(${i * 30})`} d="M-5-22 0-37 5-22Z" />)}<circle className="ib-sun" r="20" /><circle className="ib-ring-blue" r="15" /><path className="ib-petal" d="M0-11Q5-4 11 0 5 4 0 11-5 4-11 0-5-4 0-11Z" /></At>
);
const Carnation = (p: Spot) => <At {...p}><path className="ib-stem" d="M0 4Q-3 17 2 28M0 17q9-1 11-9M-1 22q-9-2-10-10" /><path className="ib-red" d="M0 7-9 3-14-4-10-6-12-12-6-11-4-17 0-13 4-17 6-11 12-12 10-6 14-4 9 3Z" /><path className="ib-frill" d="M-8-4Q-4-9 0-5 4-9 8-4M-4 1Q0-3 4 1" /></At>;

/** Paper pennants on a string that sags between two points. */
function Garland({ from: [x1, y1], to: [x2, y2], sag, n }: { from: [number, number]; to: [number, number]; sag: number; n: number }) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag * 2;
  const at = (t: number) => [(1 - t) ** 2 * x1 + 2 * t * (1 - t) * mx + t * t * x2, (1 - t) ** 2 * y1 + 2 * t * (1 - t) * my + t * t * y2] as const;
  return (
    <>
      <path className="ib-string" d={`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`} />
      {[0, 1, 2].map((k) => (
        <path key={k} className={`ib-flag-${k}`} d={Array.from({ length: n }, (_, i) => i).filter((i) => i % 3 === k).map((i) => {
          const [ax, ay] = at((i + 0.14) / n), [bx, by] = at((i + 0.86) / n);
          return `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}V${(by + 15).toFixed(1)}L${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2 + 9).toFixed(1)} ${ax.toFixed(1)} ${(ay + 15).toFixed(1)}Z`;
        }).join("")} />
      ))}
    </>
  );
}

const Ground = () => (
  <>
    <rect className="ib-sea" x="-300" y="-300" width="1600" height="1400" />
    <rect fill="url(#iberia-sea)" x="-300" y="-300" width="1600" height="1400" />
    <path className="ib-shore-2" d={land} /><path className="ib-shore-1" d={land} />
    <path className="ib-abroad" d={land} />
    <path className="ib-land" d={home} /><path fill="url(#iberia-land)" d={home} />
    <path className="ib-border" d={borders} />
    <path className="ib-river" d="M345 170Q300 190 250 178T180 205 98 220M470 285Q440 330 350 322T220 350 150 380 80 398M430 440Q380 420 320 452T262 500 222 562M470 110Q540 160 590 182T680 240 712 262M330 400Q270 385 205 400T165 470 190 520" />
    {[[618, 96, .8], [664, 108, 1], [815, 98, .8], [208, 82, .8], [230, 290, .75], [490, 548, .85], [440, 556, .65], [300, 425, .8]].map(([x, y, s]) => <Peak key={x} x={x!} y={y!} s={s} />)}
    <Mill x={468} y={375} s={.95} /><Mill x={448} y={438} s={.75} /><Olive x={300} y={510} /><Olive x={318} y={520} s={.8} /><Olive x={400} y={522} s={.8} /><Olive x={160} y={470} s={.8} />
    <Orange x={690} y={425} s={.8} /><Orange x={598} y={352} s={.9} /><Orange x={210} y={125} s={.8} />
    <Caravel x={22} y={165} s={.95} /><Caravel x={895} y={505} s={1.1} flip /><Sardine x={20} y={300} /><Sardine x={5} y={325} s={.8} /><Sardine x={738} y={330} /><Sardine x={730} y={540} s={1.1} flip /><Sardine x={770} y={560} s={.8} flip /><Sardine x={60} y={600} s={.9} />
    <Sun x={955} y={235} s={.9} /><Carnation x={35} y={490} s={1.1} /><Carnation x={930} y={410} s={.9} />
    <Garland from={[-20, -4]} to={[330, -4]} sag={24} n={15} /><Garland from={[330, -4]} to={[690, -4]} sag={24} n={16} /><Garland from={[690, -4]} to={[1040, -4]} sag={24} n={15} />
  </>
);

/** A tile with an eight-pointed star; festival cities wear a ring of paper petals. */
const STAR = "M0-15 4.6-11.1 10.6-10.6 11.1-4.6 15 0 11.1 4.6 10.6 10.6 4.6 11.1 0 15-4.6 11.1-10.6 10.6-11.1 4.6-15 0-11.1-4.6-10.6-10.6-4.6-11.1Z";
const Place = ({ island: { x, y, tags } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}>
    {tags?.includes("festival") && Array.from({ length: 12 }, (_, i) => <path key={i} className={i % 2 ? "ib-petal-red" : "ib-petal-gold"} transform={`rotate(${i * 30})`} d="M-6-15Q0-32 6-15Z" />)}
    <circle className="ib-plate" r="18" /><path className="ib-star" d={STAR} /><path className="ib-petal" d="M0-8Q3-3 8 0 3 3 0 8-3 3-8 0-3-3 0-8Z" />
  </g>
);

const SIGHTS: Record<string, string> = {
  // A bridge, tall spires, a triumphal gate, a river tower and a domed market.
  bilbao: "M-17 9V6H-12V-10H-9V-4Q0 3 9-4V-10H12V6H17V9ZM-9 0V6H9V0Q0 6-9 0Z",
  barcelona: "M-13 12V-4L-10.5-14-8-4V-8L-5-20-2-8V-8L1-20 4-8V-8L6.5-4 9-14 11.5-4 13 12H3V7a3 3 0 0 0-6 0v5Z",
  madrid: "M-17-7H-7V-11H7V-7H17V12H12V3a2.5 2.5 0 0 0-5 0v9H4V1a4 4 0 0 0-8 0V12H-7V3a2.5 2.5 0 0 0-5 0v9H-17ZM-4-15H4V-12H-4Z",
  lisboa: "M-9-15h3v3h3v-3h3v3h3v-3h3V2H12V8h4v4H-15V8h6ZM-5-6v5h4v-5Z",
  valencia: "M-15 0H15V12H3V6a3 3 0 0 0-6 0v6H-15ZM-9-1a9 9 0 0 1 18 0ZM-1-17H1v6H-1ZM-15-7h4v6h-4ZM11-7h4v6h-4Z",
};
const Landmark = ({ island: { id, x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y})`}><circle className="ib-plate is-sight" r="21" /><path className="ib-sight" fillRule="evenodd" d={SIGHTS[id] ?? SIGHTS.madrid} /></g>
);

const Way = ({ lane, lit }: { lane: DrawnLane; lit: boolean }) => <><path className={lit ? "ib-way is-lit" : "ib-way"} d={lane.rope} />{!lit && <path className="ib-way-in" d={lane.rope} />}</>;

/** Ferries show a locomotive on each space that needs one; those lie in the middle. */
const Sign = ({ lane, index, lit }: { lane: DrawnLane; index: number; lit: boolean }) => {
  const engines = Number(lane.tags?.find((t) => t.startsWith("engines-"))?.slice("engines-".length) ?? 0);
  const first = Math.floor((lane.length - engines) / 2);
  if (lit || index < first || index >= first + engines) return null;
  return <><rect className="ib-engine" x={-lane.size / 2 + 0.8} y="-4.9" width={lane.size - 1.6} height="9.8" rx="1.5" /><g className="ib-engine-mark"><ShapeAt card="moon" x={0} y={0} size={10} /></g></>;
};

export const iberia: Theme = {
  Defs, Ground, Place, Landmark, Way, Sign,
  terms: {
    place: "city", places: "cities",
    ending: "The last garland is up",
  },
};
