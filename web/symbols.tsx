/** Player colours have distinct shapes, drawn on a 24 x 24 grid in currentColor. */
import type { ReactNode } from "react";
import type { Cargo } from "../shared/chart.ts";
import { CARD_NAMES, type Card } from "../shared/types.ts";

const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

const PLAYER_SHAPES: ReactNode[] = [
  <path fill="currentColor" d="M1.5 12C6 4.5 13.5 4.5 17 10l5.5-4.5v13L17 14C13.5 19.5 6 19.5 1.5 12Z" />,
  <path fill="currentColor" d="M11 1v15H3ZM13.5 5 21 16h-7.5ZM2 18h20l-3.5 5h-13Z" />,
  <><circle {...line} strokeWidth="2.8" cx="12" cy="4.5" r="2.8" /><path {...line} strokeWidth="3" d="M12 8v14M3.5 13c0 6 4 9 8.5 9s8.5-3 8.5-9M8 11.5h8" /></>,
  <path fill="currentColor" d="M12 1.5c5.5 0 6.5 4.5 6.5 8.5s2.5 5 2.5 8H3c0-3 2.5-4 2.5-8S6.5 1.5 12 1.5ZM9 20h6l-1.5 3h-3Z" />,
  <path fill="currentColor" d="M.5 8C6 3.5 10.5 6 12 12c1.5-6 6-8.5 11.5-4C18 8.5 15 13 12 21 9 13 6 8.5.5 8Z" />,
];

const CARD_GLYPHS: Record<Card, ReactNode> = {
  plum: <path d="M18 3.5 21.7 12l9.2.8-7 6 2.2 9-8.1-4.9-8.1 4.9 2.2-9-7-6 9.2-.8Z" />,
  pearl: <path d="M18 2 21.7 13.3 32 18l-10.3 4.7L18 34l-3.7-11.3L4 18l10.3-4.7Z" />,
  azure: <path d="M18 2 33 18 18 34 3 18Z" />,
  amber: <path d="M18 2C14 9 7 15 7 22a11 11 0 0 0 22 0C29 15 22 9 18 2Z" />,
  copper: <path d="M18 3a15 15 0 1 0 0 30 15 15 0 0 0 0-30Zm0 6a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm-2-7h4v8h-4Zm0 24h4v8h-4ZM2 16h8v4H2Zm24 0h8v4h-8Z" />,
  jet: <path d="M5 5h26v26H5z" />,
  coral: <path d="M16 33V20c-3 0-5-2-5-5V9h4v6c0 1 .4 1.5 1 1.7V6h4v11.5c.6-.2 1-.7 1-1.7V9h4v6c0 3-2 5-5 5v13Z" />,
  kelp: <path d="M30 4C14 5 5 12 5 23c0 5 3 8 8 8 11 0 18-11 17-27Z" />,
  moon: <><path d="M6 8h15a5 5 0 0 1 5 5v8H4V10a2 2 0 0 1 2-2ZM11 4h6v4h-6ZM26 12h4l3 5v4h-7Z" /><circle cx="10" cy="25" r="3.5" /><circle cx="26" cy="25" r="3.5" /></>,
};

/** A distinct color-blind-friendly symbol for each train card. */
export function CardGlyph({ card }: { card: Card }) {
  return <svg className="tag-symbol" viewBox="0 0 36 36" aria-hidden="true" focusable="false">{CARD_GLYPHS[card]}</svg>;
}

/** The five train colours: red, blue, green, yellow, black. */
export const PLAYER_COLOURS = ["#ee5548", "#4f9df0", "#45b35c", "#f5d338", "#22272c"];
export const playerColour = (seat: number) => PLAYER_COLOURS[seat % PLAYER_COLOURS.length]!;

/** For a mark on top of the player's colour. */
export const playerInk = (seat: number) => (seat % PLAYER_COLOURS.length === 4 ? "#f4f1e8" : "#0b2027");
export const cargoColour = (cargo: Cargo | null) => (cargo ? `var(--${cargo})` : "var(--open)");
export const cardName = (card: Card) => CARD_NAMES[card];
/** "1 red card", "2 locomotives" */
export const cardCount = (n: number, card: Card) => (card === "moon" ? `${n} locomotive${n === 1 ? "" : "s"}` : `${n} ${CARD_NAMES[card]}`);

/** The bare player shape, for use inside a larger SVG, centred on x, y. */
export function ShapeAt({ seat, x, y, size }: { seat: number; x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}>
      {PLAYER_SHAPES[seat % PLAYER_SHAPES.length]}
    </g>
  );
}

export function Emblem({ seat, size = 28 }: { seat: number; size?: number }) {
  return (
    <span className="emblem" style={{ background: playerColour(seat), color: playerInk(seat), width: size, height: size, boxShadow: seat % PLAYER_COLOURS.length === 4 ? "0 0 0 1.5px #8b979c" : undefined }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size * 0.64} height={size * 0.64}>{PLAYER_SHAPES[seat % PLAYER_SHAPES.length]}</svg>
    </span>
  );
}
