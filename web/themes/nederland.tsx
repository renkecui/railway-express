/** A wall of Delft tiles: cobalt brushwork on white glaze, and one orange accent, which counts the tolls. */
import type { DrawnLane } from "../geometry.ts";
import { borders, lakes, land } from "./nederland-map.ts";
import type { Theme } from "./theme.ts";
import "./nederland.css";

const BLUE = "#2a55a8";
const RIVERS = "M900 445Q800 455 730 470Q640 470 580 450Q500 455 420 470Q330 500 215 478M730 470Q640 505 540 470Q440 510 330 520Q250 530 200 520M700 690Q700 600 745 560Q770 520 720 500M720 480Q745 400 735 330Q725 270 640 235";
/** Windmills, as x, y of the foot and size. */
const MILLS = [[395, 268, 1], [300, 455, .9], [470, 465, .8], [745, 215, 1], [860, 270, 1], [620, 300, .8], [330, 605, .9], [870, 510, 1], [745, 125, .9]] as const;
const TULIPS = [[250, 350], [262, 354], [238, 356], [225, 440], [390, 390], [402, 394], [640, 540], [652, 544], [860, 380], [872, 384]] as const;
/** Ships at sea: x, y and size. */
const SHIPS = [[90, 130, 1.700], [230, 235, 1.100], [75, 330, 1], [515, 165, .75], [255, 60, 1]] as const;

const ends = ({ hit }: DrawnLane) => {
  const n = hit.match(/-?[\d.]+/g)!.map(Number), l = n.length;
  return (Math.atan2(n[l - 1]! - n[1]!, n[l - 2]! - n[0]!) * 180) / Math.PI;
};
const tollOf = (lane: DrawnLane) => Number(lane.tags?.find((t) => t.startsWith("toll-"))?.slice(5) ?? 0);

function Ground() {
  return (
    <>
      <rect x="-500" y="-500" width="2000" height="1650" fill="#c9dbef" />
      <rect x="-500" y="-500" width="2000" height="1650" fill="url(#nl-sea)" />
      <path d={land} fill="none" stroke="#9dbce2" strokeWidth="20" strokeLinejoin="round" opacity=".7" />
      <path d={land} fill="#fbfdfb" stroke={BLUE} strokeWidth="2.400" />
      <path d={RIVERS} fill="none" stroke="#a9c5e8" strokeWidth="8" strokeLinecap="round" />
      <path d={RIVERS} fill="none" stroke="#e4eef9" strokeWidth="3" strokeLinecap="round" />
      <path d={lakes} fill="#c9dbef" stroke={BLUE} strokeWidth="2" /><path d={lakes} fill="url(#nl-sea)" />
      <path d={borders} fill="none" stroke="#6d93cd" strokeWidth="2" strokeDasharray="8 4 2 4" strokeLinejoin="round" />
      {/* The joints between the tiles, over land and sea alike, with a flourish in every corner */}
      <rect x="-500" y="-500" width="2000" height="1650" fill="url(#nl-tiles)" />
      <g fill="none" stroke={BLUE} strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" opacity=".62">
        {MILLS.map(([x, y, s]) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
            <path fill="#dbe7f5" d="M-6 0L-4-16H4L6 0Z" /><path fill={BLUE} d="M-4.500-16Q0-23 4.500-16ZM-1.500 0V-5H1.500V0Z" />
            <path d="M-12-29L12-7M12-29L-12-7" /><path fill="#8fb0dc" d="M-12-29l7 6.500l2-2.500l-7-6ZM12-7l-7-6.500l-2 2.500l7 6ZM12-29l-6.500 6l2.500 2.500l6.500-6ZM-12-7l6.500-6l-2.500-2.500l-6.500 6Z" />
          </g>
        ))}
        {SHIPS.map(([x, y, s]) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${s})`} strokeWidth={1.4 / s}>
            <path fill="#7ba0d4" d="M-24 4Q-22 14-14 15H14Q22 12 25 1L17 5H-17Z" />
            <path fill="#fbfdfb" d="M-15 2Q-9-8-14-18H-4Q1-8-5 2ZM2 2Q9-10 3-24H14Q20-10 13 2Z" /><path d="M-9 4V-24M8 4V-31M8-31l9 2l-9 3M-9-24l8 2l-8 2M-30 20q5-4 10 0t10 0t10 0t10 0t10 0t10 0" />
          </g>
        ))}
        {TULIPS.map(([x, y]) => <path key={`${x} ${y}`} fill="#8fb0dc" d={`M${x} ${y}v-9m-3.500-6l2 2l1.500-3l1.500 3l2-2q1 6-3.500 7q-4.500-1-3.500-7ZM${x} ${y - 1}q4-1 5-5M${x} ${y - 1}q-4-1-5-5`} />)}
        {/* A drawbridge, a cow, a fish and a whale */}
        <path fill="#dbe7f5" d="M775 372h34M779 372v-22M801 372v-22M771 350h38M775 350l-6 18M799 350l10 20" />
        <path fill="#dbe7f5" d="M480 560h18l5-4v6l-4 2v4h-2v6h-3v-6h-9v6h-3v-6q-3-3-2-8Z" /><path fill={BLUE} d="M485 561h6v4h-6Z" />
        <path fill="#dbe7f5" d="M165 300q12-9 24 0l7-5v11l-7-5q-12 8-24-1ZM171 299h.1" />
        <path fill="#7ba0d4" d="M20 215q4-18 26-17q18 1 26 12l9-8q3 8-3 14q-8 8-28 8q-26 1-30-9Z" /><path d="M38 196q-2-9-9-9M38 196q1-10 8-10M31 211h.1M24 217q10 4 18 0" />
      </g>
    </>
  );
}

const LANDMARKS: Record<string, string[]> = {
  // Fill, then path, about 0,0.
  denhelder: ["#fbfdfb", "M-5-14H5L8 12H-8Z", BLUE, "M-6-5.500H6L6.500 0H-6.500ZM-5-22H5V-14H-5Z", "#ffd34d", "M-3-20H3V-15H-3Z", BLUE, "M-6-22L0-27L6-22Z"],
  groningen: ["#dbe7f5", "M-7 12V-6H7V12Z", "#fbfdfb", "M-5-6V-15H5V-6Z", BLUE, "M-5-15Q-4-20-1-21L0-27L1-21Q4-20 5-15Z", BLUE, "M-2.500 12V6a2.500 2.500 0 0 1 5 0V12ZM-3-3h2v-6h-2ZM1-3h2v-6h-2Z"],
  amsterdam: ["#fbfdfb", "M-20 12V-8H-17V-12H-14V-16H-10V-12H-7V-8H-6V12Z", "#8fb0dc", "M-6 12V-9Q-6-14-2-15Q0-20 2-15Q6-14 6-9V12Z", "#fbfdfb", "M6 12V-7L13-17L20-7V12Z", BLUE, "M-15-6h4v5h-4ZM-15 3h4v9h-4ZM-2-7h4v5h-4ZM-2 3h4v9h-4ZM11-5h4v5h-4ZM11 3h4v9h-4Z"],
  rotterdam: ["none", "M0-22L-20 8M0-22L-13 8M0-22L-6 8M0-22L20 8", BLUE, "M-2 12L0-24L3-24L9 12H5L1-10L2 12Z", "#fbfdfb", "M-22 7H22V11H-22Z"],
  maastricht: ["#fbfdfb", "M-22 10V-4H22V10H17A5 6 0 0 0 7 10H5A5 6 0 0 0-5 10H-7A5 6 0 0 0-17 10Z", BLUE, "M-23-6H23V-3H-23Z", "#8fb0dc", "M-5-6V-16H5V-6Z", BLUE, "M-6-16L0-25L6-16Z"],
};

export const nederland: Theme = {
  Defs: () => (
    <>
      <pattern id="nl-tiles" width="82" height="82" patternUnits="userSpaceOnUse">
        <path d="M0 0H82M0 0V82" stroke="#7d9fd2" strokeWidth="1.800" opacity=".5" />
        <path d="M4 14Q5 5 14 4M4 9Q10 10 9 4M68 4Q77 5 78 14M73 4Q72 10 78 9M4 68Q5 77 14 78M4 73Q10 72 9 78M78 68Q77 77 68 78M78 73Q72 72 73 78" fill="none" stroke={BLUE} strokeWidth="1.300" strokeLinecap="round" opacity=".38" />
      </pattern>
      <pattern id="nl-sea" width="58" height="30" patternUnits="userSpaceOnUse">
        <path d="M4 9q5-5 10 0t10 0M33 24q5-5 10 0t10 0" fill="none" stroke="#7ba0d4" strokeWidth="1.300" strokeLinecap="round" opacity=".7" />
      </pattern>
      <pattern id="nl-ripple" width="12" height="7" patternUnits="userSpaceOnUse">
        <path d="M0 4q3-3 6 0t6 0" fill="none" stroke={BLUE} strokeWidth="1" />
      </pattern>
    </>
  ),
  Ground,
  Place: ({ island: { x, y, port } }) => (
    <g transform={`translate(${x} ${y})`} stroke={BLUE} strokeWidth="2">
      {port
        ? <><path fill="#fbfdfb" d="M-24-24H24V20H-24Z" /><path fill="none" strokeWidth="1" d="M-21-21H21V17H-21Z" /></>
        : <><path fill="#fbfdfb" d="M-14-14H14V14H-14Z" /><path fill={BLUE} stroke="none" d="M0-10Q2.500-4 7-7Q4-2.500 10 0Q4 2.500 7 7Q2.500 4 0 10Q-2.500 4-7 7Q-4 2.500-10 0Q-4-2.500-7-7Q-2.500-4 0-10Z" /><circle r="2.400" fill="#fbfdfb" stroke="none" /></>}
    </g>
  ),
  Landmark: ({ island: { id, x, y } }) => {
    const parts = LANDMARKS[id] ?? [];
    return (
      <g transform={`translate(${x} ${y + 3})`} stroke={BLUE} strokeWidth="1.200" strokeLinejoin="round">
        {parts.flatMap((d, i) => (i % 2 ? [<path key={i} fill={parts[i - 1]} d={d} />] : []))}
      </g>
    );
  },
  Way: ({ lane, lit }) => lit
    ? <><path className="nl-quay" d={lane.rope} /><path className="nl-quay-in" d={lane.rope} /></>
    : <>
      <path className="nl-canal" d={lane.rope} /><path className="nl-canal-in" d={lane.rope} />
      {lane.floats.slice(0, tollOf(lane)).map((p, i) => (
        <path key={i} className="nl-toll" transform={`translate(${p.x} ${p.y}) rotate(${ends(lane).toFixed(1)})`} d="M-6-7L0-13L6-7ZM-6 7L0 13L6 7Z" />
      ))}
    </>,
  Space: ({ lane }) => (
    <g transform={`rotate(${ends(lane).toFixed(1)})`}>
      <rect className="nl-tile" x="-8.700" y="-8.200" width="17.400" height="16.400" rx="1.500" />
      <rect className="nl-glaze" x="-7" y="-6.500" width="14" height="13" rx="1" />
    </g>
  ),
  Lantern: () => (
    <g stroke="#10244f" strokeWidth="1.500" strokeLinejoin="round">
      <path fill="currentColor" d="M-10 11V-3H-7V-7H-4V-11H4V-7H7V-3H10V11Z" />
      <circle cy="1" r="6.900" fill="#fffbe6" strokeWidth=".9" />
    </g>
  ),
  terms: {
    place: "town", places: "towns",
    tide: "wind", tides: { high: "Strong", falling: "Easing", low: "Calm", rising: "Freshening" },
    shoal: "sailing lane", shoals: "sailing lanes",
    ending: "The bridges are up for the night",
  },
};
