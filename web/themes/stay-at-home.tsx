import type { ReactNode } from "react";
import type { DrawnIsland } from "../geometry.ts";
import type { Theme } from "./theme.ts";
import "./stay-at-home.css";

const INK = "#4b382c";

type XY = [number, number];

/** A line drawn by a small, careful hand: straight between the points but never quite. */
function crayon(points: XY[], shut = false): string {
  const all = shut ? [...points, points[0]!] : points;
  let d = `M${all[0]![0]} ${all[0]![1]}`;
  let n = 0;
  for (let i = 1; i < all.length; i++) {
    const [ax, ay] = all[i - 1]!, [bx, by] = all[i]!;
    const far = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.round(far / 70));
    const p = (t: number, off: number) =>
      `${(ax + (bx - ax) * t - ((by - ay) / far) * off).toFixed(1)} ${(ay + (by - ay) * t + ((bx - ax) / far) * off).toFixed(1)}`;
    for (let s = 1; s <= steps; s++) {
      const wobble = Math.sin((ax + by) * 0.7 + ++n * 2.3) * 2.4;
      d += `Q${p((s - 0.5) / steps, wobble)} ${p(s / steps, s === steps ? 0 : -wobble / 3)}`;
    }
  }
  return shut ? `${d}Z` : d;
}
const box = (x: number, y: number, x2: number, y2: number): XY[] => [[x, y], [x2, y], [x2, y2], [x, y2]];

const Defs = () => (
  <>
    <pattern id="stay-at-home-squares" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="#a9c6d6" strokeWidth="1" opacity=".55" />
    </pattern>
    <pattern id="stay-at-home-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <path d="M0 2.5h9M0 7h9" stroke="#fff" strokeWidth="2" opacity=".35" />
    </pattern>
    <pattern id="stay-at-home-dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="5" cy="5" r="1.8" fill="#fff" opacity=".8" /><circle cx="16" cy="16" r="1.8" fill="#fff" opacity=".8" />
    </pattern>
    <pattern id="stay-at-home-stripes" width="18" height="18" patternUnits="userSpaceOnUse">
      <path d="M5 0v18" stroke="#fff" strokeWidth="5" opacity=".45" />
    </pattern>
    <pattern id="stay-at-home-tiles" width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M16 0H0V16" fill="none" stroke="#fff" strokeWidth="1.8" opacity=".75" />
    </pattern>
  </>
);

/** x, y, x2, y2, wallpaper, pattern */
const ROOMS: [number, number, number, number, string, string][] = [
  [258, 194, 374, 318, "#cfe0ee", "dots"],
  [374, 194, 504, 318, "#c8e6de", "tiles"],
  [504, 194, 628, 318, "#f6e6bf", "stripes"],
  [628, 194, 750, 318, "#f5d3cf", "dots"],
  [750, 194, 966, 318, "#dfd5ec", "stripes"],
  [258, 328, 352, 514, "#d5dfe6", "tiles"],
  [352, 328, 488, 514, "#fbe3a4", "tiles"],
  [488, 328, 630, 514, "#f1d6b8", "stripes"],
  [630, 328, 966, 514, "#d3e3bf", "dots"],
];
const LAWN = "M-200 330Q-90 300 0 316T160 312T262 330V516H1200V800H-200Z";
const CROWN = "M34 128Q8 92 44 70Q46 26 92 34Q124 4 156 34Q204 34 196 78Q224 112 186 136Q176 168 138 156Q106 180 82 156Q42 164 34 128Z";
const GABLE: XY[] = [[258, 184], [590, 6], [966, 184]];
const TILES: XY[] = [[232, 198], [590, -4], [992, 198]];

function Ground() {
  const line = { fill: "none", stroke: INK, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <>
      <rect x="-200" y="-150" width="1400" height="950" fill="#fbf5e6" />
      <rect x="-200" y="-150" width="1400" height="950" fill="url(#stay-at-home-squares)" />
      {/* rain on the paper sky */}
      <path d="M330 40l-7 20M352 92l-7 20M286 78l-7 20M246 30l-7 20M842 30l-7 20M884 78l-7 20M930 26l-7 20M976 92l-7 20M812 -30l-7 20M396 20l-7 20M218 104l-7 20M1040 60l-7 20M1090 150l-7 20M20 40l-7 20M-60 100l-7 20M-120 30l-7 20M1140 40l-7 20"
        stroke="#7fb0cf" strokeWidth="3.4" strokeLinecap="round" opacity=".7" />
      <g fill="#c5d5de" stroke="#8ba6b5" strokeWidth="2" strokeDasharray="6 4">
        <path d="M262 22c-14 0-16-20 0-22 2-18 30-20 36-6 16-8 32 4 26 16 12 4 8 14-2 14Z" />
        <path d="M896 14c-16 0-18-22 0-24 4-20 34-20 40-6 18-6 32 6 26 18 10 4 6 13-4 13Z" />
      </g>
      {/* felt garden */}
      <path d={LAWN} fill="#bcd693" /><path d={LAWN} fill="url(#stay-at-home-hatch)" />
      <path d="M-200 338Q-90 308 0 324T160 320T258 338M966 524H1200" fill="none" stroke="#6f9350" strokeWidth="2.4" strokeDasharray="9 6" />
      {/* tree */}
      <path d="M100 330Q112 240 104 150L134 150Q132 240 150 332Z" fill="#c09468" stroke={INK} strokeWidth="2" />
      <path d={CROWN} fill="#a4c97a" />
      <path d={CROWN} fill="url(#stay-at-home-hatch)" stroke="#5f8543" strokeWidth="2.4" strokeDasharray="8 5" />
      {/* clothesline, pond, beans, garden path, sandpit, hutch, shed */}
      <path d="M10 236Q66 256 150 240M10 236V330M20 240l2 26 18 2 1-24M96 250l2 24 16-1-2-24" {...line} opacity=".65" />
      <path d="M22 398Q20 360 72 358Q142 348 150 396Q156 446 92 448Q28 450 22 398Z" fill="#9fcbdc" stroke="#5e97ad" strokeWidth="2.4" strokeDasharray="8 5" />
      <path d="M36 424q8-5 14 0t14 0M108 378q7-5 12 0t12 0" {...line} stroke="#fff" />
      <path d="M182 622V556M206 628V552M262 628V552M288 622V556M182 580q12-8 24-4M262 572q14-6 26 2" {...line} stroke="#6f9350" strokeWidth="3" />
      <path d="M486 520H540L560 700H466Z" fill="#e5d3b3" stroke="#a98f68" strokeWidth="2" strokeDasharray="8 5" />
      <path d="M730 540Q796 520 856 542Q872 580 850 616Q792 634 736 614Q718 578 730 540Z" fill="#f3dc9d" stroke="#b7924a" strokeWidth="2.4" strokeDasharray="8 5" />
      <path d="M36 536H132V604H36ZM30 538L84 512L138 538" fill="#e3bd92" stroke={INK} strokeWidth="2" opacity=".8" />
      <path d="M152 424H240V494H152ZM144 428L196 398L248 428Z" fill="#d79c86" stroke={INK} strokeWidth="2" opacity=".75" />
      {/* the house */}
      <path d={crayon([[812, 124], [812, 44], [852, 44], [852, 144]])} fill="#dd8f75" stroke={INK} strokeWidth="2.4" />
      <path d={crayon(GABLE, true)} fill="#fae3cb" /><path d={crayon(GABLE, true)} fill="url(#stay-at-home-stripes)" />
      {ROOMS.map(([x, y, x2, y2, paper, pattern]) => (
        <g key={`${x} ${y}`}>
          <path d={crayon(box(x, y, x2, y2), true)} fill={paper} />
          <path d={crayon(box(x, y, x2, y2), true)} fill={`url(#stay-at-home-${pattern})`} stroke={INK} strokeWidth="1.8" />
        </g>
      ))}
      <path d={crayon(TILES)} fill="none" stroke="#c8553d" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" />
      <path d={crayon(TILES)} fill="none" stroke="#fbe3d3" strokeWidth="2" strokeDasharray="8 7" />
      <path d="M254 189H970M254 323H970M250 519H972" stroke="#b98a5c" strokeWidth="9" strokeLinecap="round" />
      <path d="M254 189H970M254 323H970M250 519H972" stroke="#fff3df" strokeWidth="1.6" strokeDasharray="7 7" />
      {/* furniture, faint */}
      <g {...line} strokeWidth="2" opacity=".42">
        <path d="M268 314V206M356 314V206M268 282H356M268 250H356" />
        <path d="M388 270H494Q492 308 470 308H412Q390 308 388 270M398 270V240Q406 230 412 242" />
        <path d="M642 312V214M738 312V256M642 268H738V292H642M650 266q14-16 30 0" />
        <path d="M768 312V262H860M852 312V262M790 260v-18h34v10h10v8" />
        <path d="M886 194V318M910 194V318M886 230H966M886 256H966" />
        <path d="M268 506V414H338V506ZM281 462a22 22 0 1 0 44 0a22 22 0 1 0-44 0" />
        <path d="M364 506V450H478V506M364 450l-4-6H482l-4 6M404 444v-14h30v14" />
        <path d="M500 510V486H518V462H536V438H554V414H572V390H590V366H608V342H626" />
        <path d="M640 440V398Q640 388 652 390H736Q746 390 746 400V440ZM640 418H746" />
        <path d="M762 506V440H854V506M762 466H854M776 466v14M790 466v14M804 466v14M818 466v14M832 466v14" />
        <path d="M888 338H956V400H888ZM922 338V400M888 370H956M880 408H964" />
        <path d="M690 178H796M702 178v-8M720 178v-8M738 178v-8M756 178v-8M774 178v-8M690 170H796" />
        <path d="M396 176V146Q438 130 480 146V176ZM396 156H480" />
      </g>
    </>
  );
}

/** Small felt pictures, drawn around 0,0. */
const CREAM = "#fff8ea";
const MOTIFS: Record<string, ReactNode> = {
  mug: <><path d="M-9-8H6V6Q6 10 2 10H-5Q-9 10-9 6Z" fill={CREAM} /><path d="M6-4q8-1 7 5t-7 5" /><path d="M-9-2H6" strokeDasharray="3 2.4" /></>,
  sock: <><path d="M-5-11H5V2L11 6Q13 12 6 12H1Q-5 10-5 3Z" fill={CREAM} /><path d="M-5-6H5M5 3L1 11" /></>,
  button: <><circle r="11" fill={CREAM} /><circle r="7.6" strokeWidth="1" /><path d="M-3-3h0M3-3h0M-3 3h0M3 3h0" strokeWidth="3.2" /></>,
  spool: <><path d="M-9-11H9V-7H-9ZM-9 7H9V11H-9Z" fill={CREAM} /><path d="M-6-7H6V7H-6Z" fill="#f0a08a" /><path d="M-6-3L6-5M-6 1L6-1M-6 5L6 3" strokeWidth="1.2" /></>,
  leaf: <><path d="M-10 9Q-12-9 11-10Q12 10-10 9Z" fill={CREAM} /><path d="M-12 12L5-5" /></>,
};
/** Which picture lies on which colour of felt. */
const PLACES: Record<string, [string, string]> = {
  trunk: ["button", "#e2a66f"], skylight: ["spool", "#9cc4dd"], attic: ["sock", "#e5a68f"], railway: ["button", "#e2a66f"],
  bunks: ["sock", "#8fb9d8"], bath: ["button", "#86c5b4"], landing: ["mug", "#e8c069"], bed: ["sock", "#e79a96"], sewing: ["spool", "#b7a0d3"], balcony: ["leaf", "#b7a0d3"],
  laundry: ["sock", "#9db4c4"], kitchen: ["mug", "#efbb4d"], stairs: ["button", "#d49b66"], hall: ["mug", "#d49b66"],
  sofa: ["mug", "#97b975"], piano: ["button", "#97b975"], window: ["mug", "#97b975"],
  treehouse: ["leaf", "#d9ab78"], swing: ["leaf", "#d9ab78"], line: ["sock", "#d9ab78"], pond: ["leaf", "#6fb0c8"], shed: ["spool", "#cf8a72"],
  hutch: ["leaf", "#d9ab78"], beans: ["leaf", "#8fb868"], step: ["mug", "#d9b98a"], door: ["button", "#d98068"], letterbox: ["button", "#d98068"],
  sandpit: ["spool", "#e6be5e"], bikes: ["button", "#9db4c4"],
};

/** The outline of a piece of felt cut with blunt scissors. */
function patch(r: number, turn: number): string {
  const p = Array.from({ length: 9 }, (_, i): XY => {
    const a = (i / 9) * Math.PI * 2 + turn, far = r * (0.95 + 0.07 * Math.sin(i * 2.7 + turn * 5));
    return [Math.cos(a) * far * 1.06, Math.sin(a) * far];
  });
  const middle = (i: number) => { const a = p[i % 9]!, b = p[(i + 1) % 9]!; return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; };
  return `M${middle(0)}${p.map((_, i) => { const [x, y] = p[(i + 1) % 9]!; return `Q${x.toFixed(1)} ${y.toFixed(1)} ${middle(i + 1)}`; }).join("")}Z`;
}

function Place({ island: { id, x, y, port } }: { island: DrawnIsland }) {
  const [motif, felt] = PLACES[id] ?? ["button", "#e2a66f"];
  const turn = (x * 7 + y * 3) % 6;
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={patch(port ? 25 : 22, turn)} fill={felt} stroke={INK} strokeWidth="2.2" />
      <path d={patch(port ? 21 : 18, turn)} stroke={CREAM} strokeWidth="1.6" strokeDasharray="4 3.4" />
      {!port && <g stroke={INK} strokeWidth="1.8">{MOTIFS[motif]}</g>}
    </g>
  );
}

/** A mushroom night light. */
const Landmark = ({ island: { x, y } }: { island: DrawnIsland }) => (
  <g transform={`translate(${x} ${y + 3})`} stroke={INK} strokeLinejoin="round" strokeLinecap="round">
    <path d="M-6-3H6L8 14H-8Z" fill="#ffe9a8" strokeWidth="2" />
    <path d="M-18-2Q-18-22 0-22T18-2Q0 4-18-2Z" fill="#d8432f" strokeWidth="2.2" />
    <g fill="#fff6d2" stroke="none"><circle cx="-8" cy="-9" r="3" /><circle cx="2" cy="-15" r="2.6" /><circle cx="9" cy="-6" r="2.6" /></g>
  </g>
);

export const stayAtHome: Theme = {
  Defs, Ground, Place, Landmark,
  Way: ({ lane, lit }) => (
    <>
      {lane.tags?.includes("family") && <><path className="family-edge" d={lane.hit} /><path className="family-band" d={lane.hit} /></>}
      <path className={lit ? "thread is-lit" : "thread"} d={lane.rope} />
    </>
  ),
  Space: ({ lane }) => {
    const a = lane.spaces[0]!, b = lane.spaces.at(-1)!;
    const angle = Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI);
    return <rect className="felt" x="-9" y="-9" width="18" height="18" rx="3" transform={`rotate(${angle.toFixed(0)})`} />;
  },
  Lantern: () => (
    <>
      <circle r="12.4" fill="currentColor" stroke="#33251c" strokeWidth="2" />
      <circle r="9" fill="#fff6d8" stroke="#33251c" strokeWidth="1.1" strokeDasharray="2.6 1.9" />
    </>
  ),
  terms: {
    place: "room", places: "rooms",
    tide: "hour", tides: { high: "Playtime", falling: "Teatime", low: "Bedtime", rising: "Breakfast" },
    shoal: "creaky lane", shoals: "creaky lanes",
    ending: "The night lights are out",
  },
};
