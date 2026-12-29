/** A page of an expedition journal: washes of colour, ink hachures, and lanes of strip-woven cloth. */
import type { DrawnLane } from "../geometry.ts";
import { borders, lakes, land } from "./heart-of-africa-map.ts";
import type { Theme } from "./theme.ts";
import "./heart-of-africa.css";

const INK = "#4a2a17";
const TREES = [[300, 245], [312, 251], [205, 300], [218, 306], [190, 350], [202, 356], [300, 345], [312, 351], [285, 365], [420, 345], [432, 351], [408, 330], [425, 255], [437, 261], [390, 235], [540, 245], [552, 251], [530, 350], [542, 356], [330, 390], [342, 396], [460, 365], [472, 371], [115, 290], [178, 200], [110, 345], [395, 375], [560, 285], [470, 245], [355, 240]] as const;
const ACACIAS = [[300, 95], [480, 115], [540, 100], [560, 150], [735, 130], [880, 175], [745, 370], [830, 400], [835, 540], [300, 520], [180, 590], [440, 580], [700, 625], [90, 90], [130, 110]] as const;
/** Baobabs: x, y. */
const BAOBABS = [[820, 460], [195, 530], [470, 610], [675, 555]] as const;
/** Mountains: x, y of the peak, size. */
const MOUNTAINS = [[770, 150, 24], [800, 170, 18], [900, 130, 22], [735, 180, 16], [845, 265, 20], [650, 265, 15], [575, 345, 15], [660, 365, 16], [640, 445, 18], [720, 520, 18], [815, 390, 13], [590, 470, 16], [120, 200, 15], [285, 600, 18], [200, 545, 13], [585, 560, 14], [680, 420, 14]] as const;
const RIVERS = "M150 424Q190 420 238 395Q300 360 330 318Q350 280 400 262Q450 262 492 295Q520 340 515 400Q512 460 540 505M330 300Q325 240 330 195M390 415Q350 380 300 362M640 40Q640 110 630 195Q650 240 690 262M820 90Q760 60 690 70Q660 78 645 92M430 560Q520 600 600 585Q680 600 770 640M255 290Q280 300 330 312";

const angleOf = ({ hit }: DrawnLane) => {
  const n = hit.match(/-?[\d.]+/g)!.map(Number), l = n.length;
  return (Math.atan2(n[l - 1]! - n[1]!, n[l - 2]! - n[0]!) * 180) / Math.PI;
};

/** A length of cloth: narrow strips sewn side by side, their blocks out of step. */
function Cloth({ x, width }: { x: number; width: number }) {
  return <rect x={x} y="-500" width={width} height="1650" fill="url(#af-weave)" stroke="#24140c" strokeWidth="4" />;
}

function Ground() {
  return (
    <>
      <rect x="-500" y="-500" width="2000" height="1650" fill="#b9cfc0" />
      <rect x="-500" y="-500" width="2000" height="1650" fill="url(#af-waves)" />
      <path d={land} fill="none" stroke="#8db3ab" strokeWidth="22" strokeLinejoin="round" opacity=".6" />
      <path d={land} fill="#ecd39d" stroke="#7a4524" strokeWidth="2.200" />
      <g clipPath="url(#af-land)">
        <path fill="#e3b767" opacity=".55" d="M-500-500H1500V20Q1000 60 900 40Q700 150 560 110Q380 150 240 90Q100 130-500 60Z" />
        <path fill="#9db36b" opacity=".62" d="M40 170Q140 150 230 215Q340 170 450 225Q560 205 610 260Q600 330 560 370Q520 420 440 400Q360 450 280 420Q190 440 90 420Q20 300 40 170Z" />
        <path fill="#7e9f57" opacity=".5" d="M80 260Q200 230 330 250Q440 240 540 290Q520 350 420 350Q320 390 220 370Q120 390 80 260Z" />
        <path fill="#d99a63" opacity=".42" d="M770 60C860 10 965 60 945 135C925 200 880 210 870 290C860 360 810 390 800 460C795 550 760 640 700 625C655 610 670 540 640 480C605 420 590 350 625 290C655 245 690 260 705 215C725 160 700 100 770 60Z" />
        <path d={RIVERS} fill="none" stroke="#5a99a0" strokeWidth="3.600" strokeLinecap="round" />
        <path d={borders} fill="none" stroke="#8a4a25" strokeWidth="1.200" strokeDasharray="1 4.500" strokeLinecap="round" opacity=".7" />
      </g>
      <path d={lakes} fill="#6fb0b3" stroke="#33666a" strokeWidth="1.500" />
      <g stroke={INK} strokeWidth="1.100" strokeLinecap="round" fill="none" opacity=".62">
        {MOUNTAINS.map(([x, y, s]) => (
          <g key={`${x} ${y}`}>
            <path fill="#c98a5a" d={`M${x - s} ${y + s}L${x - s * 0.25} ${y}L${x} ${y + s * 0.25}L${x + s * 0.3} ${y - s * 0.15}L${x + s} ${y + s}Z`} />
            <path d={`M${x + s * 0.3} ${y - s * 0.1}l${s * 0.1} ${s * 0.9}M${x + s * 0.45} ${y + s * 0.15}l${s * 0.12} ${s * 0.7}M${x + s * 0.62} ${y + s * 0.4}l${s * 0.1} ${s * 0.45}M${x - s * 0.2} ${y + s * 0.15}l0 ${s * 0.6}`} />
          </g>
        ))}
      </g>
      <g opacity=".72">
        <path fill="#4b7340" stroke="#2c4a28" strokeWidth=".9" d={TREES.map(([x, y]) => `M${x - 7} ${y}a5 5 0 0 1 3-8a5.500 5.500 0 0 1 9 0a5 5 0 0 1 3 8Z`).join("")} />
        <path fill="none" stroke={INK} strokeWidth="1.400" d={[...TREES.map(([x, y]) => `M${x + 0.5} ${y}v4`), ...ACACIAS.map(([x, y]) => `M${x} ${y}v-9l-6-5M${x} ${y - 9}l6-5`)].join("")} />
        <path fill="#6d8a42" stroke="#45602c" strokeWidth=".9" d={ACACIAS.map(([x, y]) => `M${x - 13} ${y - 13}q13-9 26 0Z`).join("")} />
      </g>
      <g fill="#a8764a" stroke={INK} strokeWidth="1.200" strokeLinejoin="round" opacity=".8">
        {BAOBABS.map(([x, y]) => (
          <g key={x}>
            <path d={`M${x - 6} ${y}q2-10-1-17l-8-7l9 4l1-8l3 8l3-9l2 9l8-5l-6 8q-3 7 0 17Z`} />
            <path fill="#6d8a42" stroke="none" d={`M${x - 10} ${y - 24}a4 3 0 1 1 .1 0ZM${x + 3} ${y - 28}a4 3 0 1 1 .1 0ZM${x + 12} ${y - 22}a4 3 0 1 1 .1 0ZM${x - 4} ${y - 29}a4 3 0 1 1 .1 0Z`} />
          </g>
        ))}
      </g>
      {/* Friends met on the way: an elephant, a giraffe and a crowned crane */}
      <g fill="#8d7a66" stroke={INK} strokeWidth="1.200" strokeLinejoin="round" strokeLinecap="round">
        <path d="M430 495q-3-16 14-17q8-1 13 2q10-2 11 7q1 8 5 13l-3 1q-6-6-7-12l-3 1v12h-5v-8h-10v8h-6v-9q-4 0-4 9" /><path fill="#a6927b" d="M452 480q-5 6 0 11q6-2 6-9Z" /><path fill="#fff5dc" strokeWidth=".8" d="M462 492q4 4 8 1q-4 0-6-3Z" />
        <g transform="translate(20 -118)"><path fill="#dfa54a" d="M856 372l3-22l-3-12l-9-3l1-4l9-1l3-3l2 4l4 20l12 4l2 17h-3l-2-10l-9-1l-2 11h-3l0-12l-4 12Z" /><path fill="none" stroke="#a5621f" strokeWidth="2" d="M860 340l1 3M863 350l1 3M868 355h3M874 358h1M867 360h2" /></g>
        <g transform="translate(62 24)"><path fill="#e9e1d0" d="M682 218q-9 1-14 9q9 1 15-4q2-8-1-12l4-4l-5 0q-5 4 1 11Z" /><path fill="none" stroke="#a63a1e" d="M676 227v9M680 226v10M680 205l-3-4M682 205v-5M684 205l3-4" /></g>
      </g>
      {/* Dhows on the Indian Ocean, a pirogue off Libreville, and the compass */}
      <g stroke={INK} strokeWidth="1.300" strokeLinejoin="round">
        <path fill="#fff5dc" d="M952 440l2-34q18 12 20 32Z" /><path fill="#8b4a28" d="M944 443h34l-6 8h-24Z" />
        <path fill="#fff5dc" d="M968 338l1-22q12 8 13 21Z" /><path fill="#8b4a28" d="M963 340h23l-4 5h-15Z" />
        <path fill="#8b4a28" d="M2 372q16 8 34 0q-4 9-17 9t-17-9Z" /><path fill="none" d="M20 374l5-14" />
        <g transform="translate(34 520)"><circle r="27" fill="#f3e3b9" /><path fill="#b8441f" d="M0-24L5 0H-5Z" /><path fill="#fff5dc" d="M0 24L5 0H-5ZM-24 0L0-4V4ZM24 0L0-4V4Z" /><circle r="3" fill={INK} /></g>
      </g>
      <Cloth x={-330} width={270} /><Cloth x={1070} width={270} />
    </>
  );
}

const LANDMARKS: Record<string, string[]> = {
  douala: ["#8b4a28", "M-20 6Q0 14 20 4Q14 15 0 15T-20 6Z", "#eba937", "M-10-4l10-14l10 14Z", "#fff5dc", "M-8-4H8V7H-8Z", "#24140c", "M-2 7V0H2V7Z"],
  kinshasa: ["#fff5dc", "M-17 2H15V9H-17ZM-13-6H11V2H-13Z", "#b8441f", "M-5-19H1V-6H-5Z", "#8b4a28", "M-20 9H20L15 16H-16Z", "#eba937", "M13-1a7 7 0 1 1 0 14Z"],
  addis: ["#33190d", "M-9-3Q-15 14 0 14T9-3Z", "#33190d", "M-3-20H3L4-3H-4ZM8 1L20-9L11 8Z", "#eba937", "M-10-3H10V0H-10Z", "#b8441f", "M-2-23H2V-19H-2Z"],
  dar: ["#fff5dc", "M-9 5L-7-24Q12-12 15 5Z", "#eba937", "M-8.500-4H12.500L15 5H-9Z", "#8b4a28", "M-19 7H20L13 16H-14Z"],
};

export const heartOfAfrica: Theme = {
  Defs: () => (
    <>
      <clipPath id="af-land"><path d={land} /></clipPath>
      <pattern id="af-waves" width="46" height="22" patternUnits="userSpaceOnUse">
        <path d="M3 7q4-4 8 0t8 0M26 18q4-4 8 0t8 0" fill="none" stroke="#7fa79f" strokeWidth="1.300" strokeLinecap="round" />
      </pattern>
      <pattern id="af-weave" width="54" height="72" patternUnits="userSpaceOnUse">
        <path fill="#24140c" d="M0 0h54v72H0Z" />
        <path fill="#eba937" d="M1 0h25v18H1ZM28 36h25v18H28Z" /><path fill="#3f6b34" d="M1 36h25v18H1ZM28 0h25v18H28Z" />
        <path fill="#b8441f" d="M1 18h12v18H1ZM28 54h12v18H28ZM14 54h12v18H14ZM41 18h12v18H41Z" />
        <path fill="#f8ead0" d="M1 7h25v3H1ZM28 43h25v3H28ZM18 20h4v14h-4ZM45 56h4v14h-4ZM5 56h4v14H5ZM32 20h4v14h-4Z" />
      </pattern>
    </>
  ),
  Ground,
  Place: ({ island: { x, y, port } }) => port ? (
    <circle cx={x} cy={y} r="24" fill="#f6e2b0" stroke="#33190d" strokeWidth="2" strokeDasharray="5 2.500" />
  ) : (
    <g transform={`translate(${x} ${y})`} stroke="#33190d" strokeWidth="1.700">
      <path fill="#b8441f" d="M0-16L16 0L0 16L-16 0Z" /><path fill="#eba937" d="M0-10L10 0L0 10L-10 0Z" /><path fill="#24140c" stroke="none" d="M0-4.500L4.500 0L0 4.500L-4.500 0Z" />
    </g>
  ),
  Landmark: ({ island: { id, x, y } }) => {
    const parts = LANDMARKS[id] ?? [];
    return (
      <g transform={`translate(${x} ${y})`} stroke="#33190d" strokeWidth="1.200" strokeLinejoin="round">
        {parts.flatMap((d, i) => (i % 2 ? [<path key={i} fill={parts[i - 1]} d={d} />] : []))}
      </g>
    );
  },
  Way: ({ lane, lit }) => lit
    ? <><path className="af-band" d={lane.rope} /><path className="af-band-in" d={lane.rope} /><path className="af-band-dots" d={lane.rope} /></>
    : <path className="af-strip" d={lane.rope} />,
  // The edge of the cloth tells the terrain: straight for savanna, scalloped for forest, notched for mountain.
  Space: ({ lane }) => {
    const terrain = lane.tags?.[0];
    return (
      <g transform={`rotate(${angleOf(lane).toFixed(1)})`}>
        <path className="af-cloth" d={
          terrain === "mountain" ? "M-9-7L-6-10L-3-7L0-10L3-7L6-10L9-7V7L6 10L3 7L0 10L-3 7L-6 10L-9 7Z"
          : terrain === "forest" ? "M-9-7Q-6-11-3-7Q0-11 3-7Q6-11 9-7V7Q6 11 3 7Q0 11-3 7Q-6 11-9 7Z"
          : "M-9-8.500H9V8.500H-9Z"} />
        {terrain !== "forest" && terrain !== "mountain" && <path className="af-stitch" d="M-9-6.500H9M-9 6.500H9" />}
      </g>
    );
  },
  Lantern: () => (
    <g stroke="#24140c" strokeWidth="1.500" strokeLinejoin="round">
      <path fill="#8b4a28" d="M-4-12.500H4V-8H-4Z" />
      <path fill="currentColor" d="M-5-9H5Q12-4 11 3Q9 11 0 11.500Q-9 11-11 3Q-12-4-5-9Z" />
      <circle r="6.800" cy="1" fill="#ffe7ae" strokeWidth=".9" strokeDasharray="1.500 1.500" />
    </g>
  ),
  terms: {
    place: "city", places: "cities",
    tide: "river level", tides: { high: "High", falling: "Falling", low: "Low", rising: "Rising" },
    shoal: "river lane", shoals: "river lanes",
    ending: "The journal is full",
  },
};
