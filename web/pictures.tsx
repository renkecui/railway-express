/** The built-in profile pictures, drawn here. Players pick one; nothing is uploaded or taken from their accounts. */
import type { ReactNode } from "react";
import type { Picture } from "../shared/types.ts";

const INK = "#0b2027";
const PEARL = "#f6f3ea";

const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 6.6 : 16;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(24 + r * Math.cos(a)).toFixed(1)} ${(25.5 + r * Math.sin(a)).toFixed(1)}`;
}).join(" L");

const spokes = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 4) * i;
  return `M24 24 L${(24 + 14 * Math.cos(a)).toFixed(1)} ${(24 + 14 * Math.sin(a)).toFixed(1)}`;
}).join(" ");

/** Name, background and drawing of each. */
const PICTURES: Record<Picture, { name: string; ground: string; draw: (ground: string) => ReactNode }> = {
  engine: {
    name: "Steam engine", ground: "#ee6055",
    draw: (ground) => <>
      <rect x="12" y="12" width="4.5" height="8" rx="1" />
      <rect x="8" y="19" width="20" height="10" rx="2.5" />
      <rect x="26" y="14" width="12" height="15" rx="1.5" />
      <rect x="24.5" y="11" width="15" height="3.5" rx="1" />
      <rect x="29.5" y="17.5" width="5" height="5" rx="1" fill={ground} />
      <rect x="7" y="28" width="33" height="3.5" rx="1" />
      <circle cx="13.5" cy="34.5" r="4.2" /><circle cx="23.5" cy="34.5" r="4.2" /><circle cx="33.5" cy="34.5" r="4.2" />
      <circle cx="13.5" cy="34.5" r="1.4" fill={ground} /><circle cx="23.5" cy="34.5" r="1.4" fill={ground} /><circle cx="33.5" cy="34.5" r="1.4" fill={ground} />
    </>,
  },
  signal: {
    name: "Signal", ground: "#66bf6a",
    draw: () => <>
      <rect x="22" y="22" width="4" height="16" />
      <rect x="15" y="37" width="18" height="3.5" rx="1.2" />
      <rect x="16.5" y="6.5" width="15" height="18" rx="5" />
      <circle cx="24" cy="11.8" r="3.3" fill="#ee6055" />
      <circle cx="24" cy="19.4" r="3.3" fill={PEARL} />
    </>,
  },
  ticket: {
    name: "Ticket", ground: "#f5d033",
    draw: (ground) => <g transform="rotate(-14 24 24)">
      <path d="M7 15.5h34v5.5a3 3 0 0 0 0 6v5.5H7V27a3 3 0 0 0 0-6z" />
      <path d="M31 17.5v13" stroke={ground} strokeWidth="1.8" strokeDasharray="2.2 2" />
      <rect x="11.5" y="19.5" width="14" height="2.6" rx="1.2" fill={ground} />
      <rect x="11.5" y="25" width="9" height="2.6" rx="1.2" fill={ground} />
    </g>,
  },
  bridge: {
    name: "Bridge", ground: "#5cabf2",
    draw: (ground) => <>
      <rect x="6" y="15" width="36" height="2" rx="1" />
      {[9, 16, 23, 30, 37].map((x) => <rect key={x} x={x} y="15" width="2" height="5" />)}
      <rect x="5" y="19.5" width="38" height="4" rx="1" />
      <path d="M7 23h34v15h-34z" />
      <path d="M11 38v-4a6 6 0 0 1 12 0v4zM25 38v-4a6 6 0 0 1 12 0v4z" fill={ground} />
    </>,
  },
  peaks: {
    name: "Mountains", ground: "#c8d6f2",
    draw: () => <>
      <path d="M4.5 37 L18 14 L26.5 28 L31.5 20 L43.5 37 Z" />
      <path d="M18 14 L22.7 21.8 L20.4 20.6 L18 22.6 L15.7 20.6 L13.4 21.8 Z" fill={PEARL} />
      <path d="M31.5 20 L34.7 24.6 L33 24 L31.5 25.4 L30 24 L28.4 24.5 Z" fill={PEARL} />
    </>,
  },
  lighthouse: {
    name: "Lighthouse", ground: "#f58f32",
    draw: (ground) => <>
      <path d="M8 9.5 L19.5 13 L19.5 15 L8 18.5 Z M40 9.5 L28.5 13 L28.5 15 L40 18.5 Z" fill={PEARL} />
      <path d="M19 11 L24 6 L29 11 Z" />
      <rect x="19.5" y="11" width="9" height="6.5" rx="1" />
      <rect x="21.8" y="12.6" width="4.4" height="3.3" fill={PEARL} />
      <path d="M20.6 17.5 H27.4 L29.4 38 H18.6 Z" />
      <path d="M20 24 H28 L28.5 29 H19.5 Z" fill={ground} />
      <rect x="13" y="37.5" width="22" height="3.5" rx="1.2" />
    </>,
  },
  compass: {
    name: "Compass", ground: "#f29ac8",
    draw: () => <>
      <circle cx="24" cy="24" r="15.5" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M24 10.5 L28.2 24 H19.8 Z" />
      <path d="M19.8 24 H28.2 L24 37.5 Z" fill={PEARL} />
      <circle cx="24" cy="24" r="2.2" />
      <path d="M24 4.5v4M24 39.5v4M4.5 24h4M39.5 24h4" stroke={INK} strokeWidth="2.5" />
    </>,
  },
  clock: {
    name: "Station clock", ground: PEARL,
    draw: () => <>
      <circle cx="24" cy="24" r="16" fill="none" stroke={INK} strokeWidth="3.5" />
      <path d="M24 10.5v3.5M24 34v3.5M10.5 24h3.5M34 24h3.5" stroke={INK} strokeWidth="2.5" />
      <path d="M24 24 V15 M24 24 L30.5 28" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="24" r="2.4" fill="#ee6055" />
    </>,
  },
  tunnel: {
    name: "Tunnel", ground: "#d9bf8b",
    draw: () => <>
      <path d="M3.5 38 C8 22 15.5 11 24 11 C32.5 11 40 22 44.5 38 Z" />
      <path d="M16 38 V29 a8 8 0 0 1 16 0 V38" fill="none" stroke={PEARL} strokeWidth="2.6" />
      <path d="M21 38 L22.6 30.5 M27 38 L25.4 30.5 M20.6 35.5 H27.4 M21.4 32.6 H26.6" stroke={PEARL} strokeWidth="1.4" />
    </>,
  },
  pine: {
    name: "Pine trees", ground: "#6fcfb8",
    draw: () => <>
      <path d="M24 6 L32 18 H28.5 L35 29 H13 L19.5 18 H16 Z" />
      <rect x="22" y="28" width="4" height="8" />
      <path d="M11.5 17 L17 26 H14.8 L18.5 32.5 H4.5 L8.2 26 H6 Z" />
      <path d="M36.5 17 L42 26 H39.8 L43.5 32.5 H29.5 L33.2 26 H31 Z" />
      <rect x="10.3" y="32" width="2.4" height="5" /><rect x="35.3" y="32" width="2.4" height="5" />
      <rect x="7" y="36" width="34" height="2.5" rx="1.2" />
    </>,
  },
  wheel: {
    name: "Wheel", ground: "#b5a8f0",
    draw: () => <>
      <circle cx="24" cy="24" r="15" fill="none" stroke={INK} strokeWidth="4.5" />
      <path d={spokes} stroke={INK} strokeWidth="2.6" />
      <circle cx="24" cy="24" r="4.5" />
      <circle cx="24" cy="24" r="1.6" fill={PEARL} />
    </>,
  },
  star: {
    name: "Star", ground: "#d4e77a",
    draw: () => <path d={`M${star} Z`} />,
  },
};

export const pictureName = (picture: Picture) => PICTURES[picture].name;

/** A profile picture. Without a label it is decoration, and screen readers skip it. */
export function ProfilePicture({ picture, size = 40, label }: { picture: Picture; size?: number; label?: string }) {
  const { ground, draw } = PICTURES[picture] ?? PICTURES.engine;
  return (
    <svg className="picture" viewBox="0 0 48 48" width={size} height={size} focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <circle cx="24" cy="24" r="24" fill={ground} />
      <g fill={INK}>{draw(ground)}</g>
    </svg>
  );
}
