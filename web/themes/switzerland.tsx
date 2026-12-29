/** A mid-century travel poster: everything is a flat facet, lit from the left. */
import type { DrawnLane } from "../geometry.ts";
import { borders, lakes, land } from "./switzerland-map.ts";
import type { Theme } from "./theme.ts";
import "./switzerland.css";

/** x, y of the foot, half width, height. */
const PEAKS = [
  [505, 440, 34, 52], [470, 432, 24, 34], [388, 452, 30, 44], [350, 450, 22, 30], [530, 575, 26, 34], [505, 545, 26, 40], [300, 600, 34, 50], [355, 612, 30, 44],
  [382, 570, 24, 34], [180, 600, 34, 46], [135, 590, 24, 32], [640, 420, 24, 34], [680, 405, 28, 42], [665, 330, 28, 38], [700, 312, 22, 28], [800, 410, 34, 52],
  [770, 440, 26, 36], [830, 485, 28, 38], [735, 520, 28, 38], [940, 400, 30, 44], [965, 300, 28, 40], [975, 520, 32, 44], [905, 545, 30, 40], [625, 360, 20, 28],
  [840, 280, 22, 28], [455, 325, 20, 26], [-80, 640, 60, 80], [60, 620, 36, 44], [1080, 420, 60, 84], [1130, 560, 70, 92], [1060, 260, 46, 58],
] as const;
/** The lower, wooded ridges of the Jura and the Mittelland. */
const HILLS = [[250, 235, 34], [130, 290, 26], [245, 135, 30], [330, 95, 26], [130, 165, 34], [420, 245, 26], [600, 128, 22], [715, 185, 26], [445, 125, 18], [640, 60, 26], [860, 150, 30], [860, 95, 38], [40, 170, 36], [25, 380, 30]] as const;
const FIRS = [[405, 225], [417, 229], [265, 290], [600, 240], [612, 244], [715, 215], [330, 330], [230, 160], [205, 140], [60, 330], [70, 425], [95, 440], [820, 190], [832, 194], [880, 110], [520, 130], [150, 480], [500, 235]] as const;

const angleOf = ({ hit }: DrawnLane) => {
  const n = hit.match(/-?[\d.]+/g)!.map(Number), l = n.length;
  return (Math.atan2(n[l - 1]! - n[1]!, n[l - 2]! - n[0]!) * 180) / Math.PI;
};
const isTunnel = (lane: DrawnLane) => lane.tags?.includes("tunnel") ?? false;

function Peak({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <path fill="#6d8ea3" d={`M${x - w} ${y}L${x - w * 0.1} ${y - h}L${x + w * 0.12} ${y}Z`} />
      <path fill="#44647d" d={`M${x + w * 0.12} ${y}L${x - w * 0.1} ${y - h}L${x + w} ${y}Z`} />
      <path fill="#fff" d={`M${x - w * 0.6} ${y - h * 0.44}L${x - w * 0.1} ${y - h}L${x + w * 0.02} ${y - h * 0.45}L${x - w * 0.16} ${y - h * 0.3}L${x - w * 0.32} ${y - h * 0.52}Z`} />
      <path fill="#bcd3e0" d={`M${x + w * 0.02} ${y - h * 0.45}L${x - w * 0.1} ${y - h}L${x + w * 0.42} ${y - h * 0.52}L${x + w * 0.22} ${y - h * 0.38}Z`} />
    </>
  );
}

function Ground() {
  return (
    <>
      <rect x="-500" y="-500" width="2000" height="1650" fill="#7fb9d6" />
      <path d={land} fill="#d5dfc6" />
      <g opacity=".6">
        <path fill="#c6d6bb" d="M-500-500H900L520 40L180 180L-20 420L-500 520Z" />
        <path fill="#dfe6cd" d="M-500-500H420L240 60L-40 210L-500 260Z" />
        <path fill="#e9eee6" d="M150 700L230 470L420 400L560 340L760 300L960 240L1500 160V1150H120Z" />
        <path fill="#d8e4e6" d="M330 700L420 480L600 420L770 380L1000 330L1500 300V1150H300Z" />
        <path fill="#e4e3c0" d="M560 720L600 560L700 520L860 560L1040 640L1100 1150H540Z" />
      </g>
      {HILLS.map(([x, y, w]) => (
        <g key={`${x} ${y}`} opacity=".75">
          <path fill="#93b77c" d={`M${x - w} ${y}L${x - w * 0.2} ${y - w * 0.5}L${x + w * 0.1} ${y}Z`} />
          <path fill="#739c68" d={`M${x + w * 0.1} ${y}L${x - w * 0.2} ${y - w * 0.5}L${x + w} ${y}Z`} />
        </g>
      ))}
      <g opacity=".72">{PEAKS.map(([x, y, w, h]) => <Peak key={`${x} ${y}`} x={x} y={y} w={w} h={h} />)}</g>
      <path d={lakes} fill="#2b86bd" stroke="#fbf7ec" strokeWidth="1.5" />
      <path d={borders} fill="none" stroke="#fbf7ec" strokeWidth="7" strokeLinejoin="round" />
      <path d={borders} fill="none" stroke="#c8202b" strokeWidth="2.6" strokeDasharray="9 4" strokeLinejoin="round" />
      <path fill="#3f7350" d={FIRS.map(([x, y]) => `M${x - 5} ${y}l5-14l5 14ZM${x - 1} ${y}h2v3h-2Z`).join("")} />
      {/* A cable car over the Valais, a chalet and a cow */}
      <g stroke="#13263a" strokeWidth="1.3" strokeLinejoin="round">
        <g transform="translate(-24 46)"><path fill="none" d="M290 566L376 520" />
        <path fill="#c8202b" d="M326 553h16v10h-16Z" /><path fill="#fbf7ec" d="M328.500 555h4.500v4h-4.500ZM335 555h4.500v4h-4.500Z" /><path fill="none" d="M334 553v-10" /></g>
        <path fill="#a8683d" d="M20 455h24v13h-24Z" /><path fill="#c8202b" d="M15 456l17-13l17 13Z" /><path fill="#fbf7ec" d="M29 460h6v8h-6Z" />
        <path fill="#fbf7ec" d="M842 606h20l5-5v6l-4 2v5h-3v5h-3v-5h-10v5h-3v-5h-2Z" /><path fill="#8a5a3a" stroke="none" d="M847 607h6v4h-6Z" />
      </g>
      {/* The sun of the Ticino, with a palm */}
      <circle cx="735" cy="612" r="17" fill="#f5bb3b" opacity=".9" />
      <path fill="none" stroke="#3f7350" strokeWidth="2.600" strokeLinecap="round" d="M712 630q2-14-2-24M710 606q-10-5-15 2M710 606q10-6 15 1M710 606q-4-9-12-9M710 606q3-10 11-10" />
    </>
  );
}

const LANDMARKS: Record<string, string[]> = {
  // Pairs of a fill and a path, drawn about 0,0.
  basel: ["#b5462f", "M-15 9V-10l4-13l4 13V9ZM7 9V-10l4-13l4 13V9Z", "#d9744f", "M-7 9V-3L0-10L7-3V9Z", "#13263a", "M-2.500 9V3a2.500 2.500 0 0 1 5 0V9Z"],
  zuerich: ["#eee2c4", "M-15 9V-12h9V9ZM6 9V-12h9V9ZM-6 9V-1H6V9Z", "#3e7f86", "M-15-12q0-6 4.500-9q4.500 3 4.500 9ZM6-12q0-6 4.500-9q4.500 3 4.500 9Z", "#13263a", "M-12-7h3v5h-3ZM9-7h3v5h-3ZM-2 9V4h4v5Z"],
  geneve: ["#fff", "M-3 8Q-5-20 3-25Q14-20 15 2Q9-12 3-14Q1-6 2 8Z", "#2b86bd", "M-17 7q4-3 8.500 0t8.500 0t8.500 0t8.500 0v5h-34Z"],
  chur: ["#fbf7ec", "M-13 9V-4H5V9Z", "#c8202b", "M-17-3L-4-13L9-3Z", "#eee2c4", "M5 9V-15h8V9Z", "#13263a", "M4-15l5-8l5 8ZM-7 9V3h5v6Z"],
  lugano: ["#c8202b", "M-16-1L-1-14V-1Z", "#fbf7ec", "M1-1V-22L15-1Z", "#13263a", "M-17 2H17L11 10H-11Z"],
};

export const switzerland: Theme = {
  Ground,
  Place: ({ island: { x, y, port, tags } }) => tags?.includes("border") ? (
    <g stroke="#13263a" strokeWidth="1.600" strokeLinejoin="round">
      <path fill="#13263a" d={`M${x - 10} ${y - 20}h3v36h-3Z`} />
      <path fill="#fbf7ec" d={`M${x - 7} ${y - 19}h24l-6 9l6 9h-24Z`} /><path fill="#c8202b" stroke="none" d={`M${x - 6} ${y - 13}h18.500l-1.800 3l1.800 3h-18.500Z`} />
      <ellipse cx={x - 8.500} cy={y + 16} rx="9" ry="3" fill="#13263a" />
    </g>
  ) : (
    <g>
      <circle cx={x} cy={y} r={port ? 23 : 14} fill="#fbf7ec" stroke="#13263a" strokeWidth="2.200" />
      {!port && <circle cx={x} cy={y} r="8.500" fill="#c8202b" />}
      {!port && <circle cx={x} cy={y} r="3" fill="#fbf7ec" />}
    </g>
  ),
  Landmark: ({ island: { id, x, y } }) => {
    const parts = LANDMARKS[id] ?? [];
    return (
      <g transform={`translate(${x} ${y + 4})`} stroke="#13263a" strokeWidth="1.200" strokeLinejoin="round">
        {parts.flatMap((d, i) => (i % 2 ? [<path key={i} fill={parts[i - 1]} d={d} />] : []))}
      </g>
    );
  },
  Way: ({ lane, lit }) => lit
    ? <><path className="ch-line" d={lane.rope} /><path className="ch-line-in" d={lane.rope} /></>
    : isTunnel(lane)
      ? <><path className="ch-bed" d={lane.rope} /><path className="ch-tunnel-edge" d={lane.hit} /><path className="ch-tunnel" d={lane.hit} /></>
      : <path className="ch-bed" d={lane.rope} />,
  Space: ({ lane }) => (
    <g transform={`rotate(${angleOf(lane).toFixed(1)})`}>
      {isTunnel(lane)
        ? <><rect className="ch-portal" x="-9.300" y="-9.300" width="18.600" height="18.600" rx="9" /><circle className="ch-car" r="7.600" /></>
        : <rect className="ch-car" x="-8.800" y="-7.200" width="17.600" height="14.400" />}
    </g>
  ),
  Lantern: () => (
    <g stroke="#13263a" strokeWidth="1.700" strokeLinejoin="round">
      <path fill="none" d="M0-12.500V-8M-6-12.500H6" />
      <path fill="currentColor" d="M-8-8.500H8L11 0L8.500 10H-8.500L-11 0Z" />
      <path fill="#fff6d8" strokeWidth=".9" d="M-6.500-6H6.500L8 1L6.500 7H-6.500L-8 1Z" />
    </g>
  ),
  terms: {
    place: "town", places: "towns",
    tide: "season", tides: { high: "Summer", falling: "Autumn", low: "Winter", rising: "Spring" },
    shoal: "mountain pass", shoals: "mountain passes",
    ending: "The last cable car is down",
  },
};
