/** A woodblock print: Prussian blue shaded by hand, a flat vermilion sun, contour lines and washi paper. */
import type { ReactNode } from "react";
import type { DrawnIsland, DrawnLane } from "../geometry.ts";
import { borders, land } from "./japan-map.ts";
import type { Theme } from "./theme.ts";
import "./japan.css";

const isExpress = (lane: DrawnLane) => lane.tags?.includes("express") ?? false;

const FUJI = "M-46 26C-30 18-18-4-9-22l4 3 4-4 5 4 5-3C18-4 30 18 46 26Z";
const FUJI_SNOW = "M-9-22l4 3 4-4 5 4 5-3 8 15-5-2-4 7-5-7-4 8-5-8-5 6-3-3Z";
const PINE = "M-2 24C2 14-4 8 1-2l3 1c-4 9 3 14 1 25ZM-24 4c-1-7 7-10 12-7 3-6 13-5 15 1 6-1 9 4 7 7-10 4-24 4-34-1ZM-10-12c0-6 7-8 11-5 4-5 12-3 13 2 5 0 7 4 5 7-9 3-20 2-29-4ZM2-26c1-5 7-6 10-3 5-2 9 2 8 5-6 3-13 2-18-2Z";
const PAGODA = "M-1-40h2v8h-2ZM-14-24 0-33 14-24v3h-28ZM-8-21H8v7H-8ZM-18-7-8-14H8L18-7v3h-36ZM-11-4h22v8h-22ZM-22 12-11 4h22l11 8v3h-44ZM-14 15h28v11h-28Z";
const TORII = "M-22-18c14 4 30 4 44 0l1 6c-14 3-32 3-46 0ZM-17-5h34v4h-34ZM-14-12h5V22h-5ZM9-12h5V22H9Z";
const CRANE = "M-26-6C-14-8-6-4 0 2 6-6 16-12 30-12 22-4 14 2 8 6l14 6-15-2c-4 3-10 2-12-1l-14-3 11-1C-12 1-18-3-26-6Z";
const JUNK = "M-24 8h48c-3 7-8 10-14 10h-20c-6 0-11-3-14-10ZM-1-30h2V8h-2ZM-18-26h36c-3 10-3 20 0 30h-36c3-10 3-20 0-30Z";
/** One curling breaker with its back to the right. */
const WAVE = "M-150 120C-120 70-96 20-40-14-4-36 40-36 60-8 40-18 22-14 14-2 6 12 16 30 34 36 80 50 130 20 340 30V900H-900C-560 620-260 270-150 120Z";
const WAVE_LINES = "M-126 116C-100 66-74 26-28 0M-98 118C-78 78-54 44-14 20M-66 118C-52 92-32 66 0 48M-30 118C-18 100 0 82 26 70M14 118C26 104 44 92 66 86M66 118C80 106 100 98 122 96";
const CLAWS = "M60-8c-8 0-10 6-6 10-7-2-12 2-10 8-6-4-12-1-12 5-6-5-12-4-14 1 0-8-4-12-4-18 8-12 26-16 46-6Z";
const MIST = "M0 0h190a7 7 0 0 1 0 14h-40a5 5 0 0 0 0 10h70a7 7 0 0 1 0 14H40a7 7 0 0 1 0-14h30a5 5 0 0 0 0-10H0A7 7 0 0 1 0 0Z";
const CHERRY = "M-1.5 22C1 12-3 4-1 0h3c-1 6 2 12 1.5 22ZM-20-2c-3-9 6-13 11-10 1-9 14-10 17-2 8-3 14 5 9 11 3 8-8 11-13 6-6 6-16 5-17-1-4 1-7-1-7-4Z";

const Print = ({ at, size = 1, flip, children }: { at: string; size?: number; flip?: boolean; children: ReactNode }) => (
  <g transform={`translate(${at}) scale(${flip ? -size : size} ${size})`}>{children}</g>
);
const Pine = ({ at, size, flip }: { at: string; size?: number; flip?: boolean }) => <Print at={at} size={size} flip={flip}><path className="jp-pine" d={PINE} /></Print>;

function Ground() {
  return (
    <>
      <rect x="-500" y="-400" width="2000" height="1500" fill="url(#jp-sea)" />
      <rect x="-500" y="330" width="2000" height="800" fill="url(#jp-scales)" />
      <circle className="jp-sun" cx="250" cy="150" r="86" />
      <path className="jp-mist" d={MIST} transform="translate(70 168)" /> <path className="jp-mist" d={MIST} transform="translate(250 98) scale(.8)" />
      <path className="jp-mist" d={MIST} transform="translate(420 200) scale(.6)" />
      <Print at="418 92"><path className="jp-crane" d={CRANE} /></Print> <Print at="476 62" size={0.7}><path className="jp-crane" d={CRANE} /></Print>
      <Print at="540 118" size={0.55}><path className="jp-crane" d={CRANE} /></Print>
      <path className="jp-shallow-2" d={land} /> <path className="jp-shallow-1" d={land} />
      <path className="jp-shadow" d={land} transform="translate(3 4)" />
      <path d={land} fill="url(#jp-land)" />
      <g clipPath="url(#jp-clip)">
        <path className="jp-contour jp-contour-3" d={land} /> <path className="jp-contour jp-contour-2" d={land} /> <path className="jp-contour jp-contour-1" d={land} />
        <rect x="-500" y="-400" width="2000" height="1500" fill="url(#jp-washi)" />
      </g>
      <path className="jp-coast" d={land} /> <path className="jp-border" d={borders} />
      <Print at="636 484" size={0.72}><path className="jp-fuji" d={FUJI} /><path className="jp-snow" d={FUJI_SNOW} /></Print>
      <Print at="482 410" size={0.8}><path className="jp-ink" d={PAGODA} /></Print>
      <Pine at="850 402" size={0.9} /> <Pine at="736 352" size={0.7} flip /> <Pine at="516 566" size={0.55} />
      <Pine at="318 392" size={0.5} flip /> <Pine at="900 236" size={0.5} />
      <Print at="408 566" size={0.55}><path className="jp-red" d={TORII} /></Print>
      <Print at="528 398" size={0.75}><path className="jp-blossom" d={CHERRY} /></Print>
      <Print at="634 378" size={0.6}><path className="jp-blossom" d={CHERRY} /></Print>
      <Print at="560 214" size={0.95}><path className="jp-junk" d={JUNK} /></Print>
      <Print at="142 262" size={0.7} flip><path className="jp-junk" d={JUNK} /></Print>
      <Print at="760 624" size={0.5}><path className="jp-wave" d={WAVE} /><path className="jp-wave-lines" d={WAVE_LINES} /><path className="jp-foam" d={CLAWS} /></Print>
      <Print at="960 540"><path className="jp-wave" d={WAVE} /><path className="jp-wave-lines" d={WAVE_LINES} /><path className="jp-foam" d={CLAWS} /></Print>
      <circle className="jp-foam" cx="1000" cy="506" r="3" /><circle className="jp-foam" cx="1012" cy="520" r="2" /><circle className="jp-foam" cx="986" cy="496" r="2" />
      <g className="jp-seal"><rect x="28" y="28" width="34" height="34" rx="3" /><path d="M36 38h18M45 34v22M37 48h16M36 56h18" /></g>
    </>
  );
}

/** A name in a cartouche, and a crest for the place itself. */
function Place({ island: { x, y, port, name, label } }: { island: DrawnIsland }) {
  const half = name.length * 3.9 + 6;
  return (
    <>
      <rect className="jp-cartouche" x={label.x - half} y={label.y - 13} width={half * 2} height="18" />
      <path className="jp-cartouche-rule" d={`M${label.x - half + 2.5} ${label.y - 13}v18M${label.x + half - 2.5} ${label.y - 13}v18`} />
      <g transform={`translate(${x} ${y})`}>
        <circle className="jp-disc" r={port ? 21 : 15} />
        {port ? <circle className="jp-ring" r="17.5" /> : <>
          <circle className="jp-core" r="9.5" />
          <path className="jp-crest" d="M0-7.5C4-5 4-2 0 0-4-2-4-5 0-7.5ZM6.5 3.8C2.3 6 0 4.4 0 0c4-2 6.5-.6 6.5 3.8ZM-6.5 3.8C-6.5-.6-4-2 0 0c0 4.4-2.3 6-6.5 3.8Z" />
        </>}
      </g>
    </>
  );
}

const LANDMARKS: Record<string, string> = {
  nagasaki: "M-14 8C-14-2-3-2-2 8h4C3-2 14-2 14 8h2V2C10-6 4-8 0-8s-10 2-16 10v6ZM-16 10h32v2h-32Z",
  osaka: "M-12 12-10 6H10l2 6ZM-9 5v-5h18v5ZM-13 0-7-5H7l6 5ZM-5-6v-3H5v3ZM-9-9 0-15 9-9Z",
  tokyo: "M-1-15h2l1 9 2 7 6 12H6L3 6h-6l-3 7h-4l6-12 2-7ZM-6 0H6v2H-6Z",
  hakodate: "M0-14 4-5l10-1-7 7 5 9-9-3-3 7-3-7-9 3 5-9-7-7 10 1Z",
  niigata: "M-1 13C-2 2-8-2-12-3c5-1 9 1 11 5 0-6-3-11-7-14 5 0 8 4 8 9 1-5 4-9 9-9-4 3-7 8-7 14 2-4 6-6 11-5C9-2 2 2 1 13Z",
};

export const japan: Theme = {
  Defs: () => (
    <>
      <linearGradient id="jp-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset=".22" stopColor="#0e2b55" /><stop offset=".34" stopColor="#24598f" /><stop offset=".5" stopColor="#6ba0bd" /><stop offset=".62" stopColor="#2a6296" /><stop offset=".8" stopColor="#0f2f5c" />
      </linearGradient>
      <linearGradient id="jp-land" gradientUnits="userSpaceOnUse" x1="800" y1="40" x2="420" y2="600">
        <stop offset="0" stopColor="#f6f2e6" /><stop offset=".3" stopColor="#e9e2c6" /><stop offset=".65" stopColor="#d5d9ac" /><stop offset="1" stopColor="#b9cb95" />
      </linearGradient>
      <pattern id="jp-scales" width="40" height="20" patternUnits="userSpaceOnUse">
        <path className="jp-scale" d="M0 20a20 20 0 0 1 40 0M7 20a13 13 0 0 1 26 0M14 20a6 6 0 0 1 12 0M-20 10a20 20 0 0 1 40 0M20 10a20 20 0 0 1 40 0M-13 10a13 13 0 0 1 26 0M27 10a13 13 0 0 1 26 0" />
      </pattern>
      <pattern id="jp-washi" width="83" height="61" patternUnits="userSpaceOnUse"><path className="jp-fibre" d="M5 9q8-4 15 1M44 5q3 7 11 6M66 30q8 2 12-4M12 38q6 6 13 1M38 50q7-5 15 0M59 55l9-6M28 23l7 4" /></pattern>
      <clipPath id="jp-clip"><path d={land} /></clipPath>
    </>
  ),
  Ground, Place,
  Landmark: ({ island: { id, x, y } }) => <path className="jp-red" transform={`translate(${x} ${y})`} d={LANDMARKS[id]} />,
  Way: ({ lane, lit }) => (isExpress(lane) ? (
    <>
      <path className="jp-express-edge" d={lane.rope} />
      <path className="jp-express-bed" d={lane.rope} />
      <path className={lit ? "jp-express-line is-lit" : "jp-express-line"} d={lane.rope} />
    </>
  ) : (
    <>
      <path className={lit ? "jp-bed is-lit" : "jp-bed"} d={lane.rope} />
      {lit && <path className="lit-rope" d={lane.rope} />}
    </>
  )),
  Space: ({ lane }) => (isExpress(lane)
    ? <path className="float" d="M0-10.5 10.5 0 0 10.5-10.5 0Z" />
    : <rect className="float" x="-8.8" y="-8.8" width="17.6" height="17.6" rx="5.5" />),
  Lantern: () => (
    <g className="jp-lantern">
      <path className="jp-cap" d="M-5-12.5h10v3H-5ZM-5 9.5h10v3H-5Z" />
      <path d="M-6-10H6C13-5 13 5 6 10H-6C-13 5-13-5-6-10Z" />
      <path className="jp-ribs" d="M-9.5-6h19M-9.5 6h19" />
      <circle className="flame" r="6.8" />
    </g>
  ),
  terms: {
    place: "town", places: "towns", tide: "season", tides: { high: "Spring", falling: "Summer", low: "Winter", rising: "Thaw" },
    shoal: "mountain path", shoals: "Mountain paths", ending: "The last print is pulled",
  },
};
