/** Every cargo and every player has a colour and a shape. Shapes are drawn on a 24 x 24 grid in currentColor. */
import type { ReactNode } from "react";
import type { Cargo } from "../shared/chart.ts";
import { CARD_NAMES, type Card } from "../shared/types.ts";

const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

const CARD_SHAPES: Record<Card, ReactNode> = {
  coral: <path {...line} strokeWidth="3.4" d="M12 22V8M12 17 5 11V5M12 14l7-5V3" />,
  amber: <path fill="currentColor" d="M12 1.5C17 8.5 20 12 20 15.5a8 8 0 0 1-16 0C4 12 7 8.5 12 1.5Z" />,
  kelp: <path {...line} strokeWidth="3.4" d="M9 22C20 16 3 9 14 2M14 14l6-3M9 9 4 7" />,
  azure: <path fill="currentColor" d="M12 1 22 12 12 23 2 12Z" />,
  pearl: <><circle {...line} strokeWidth="3" cx="12" cy="12" r="9" /><circle fill="currentColor" cx="12" cy="12" r="3.6" /></>,
  plum: <><path {...line} strokeWidth="2.4" d="M7 13 13 3l4 10" /><circle fill="currentColor" cx="6.5" cy="16.5" r="5.5" /><circle fill="currentColor" cx="17.5" cy="16.5" r="5.5" /></>,
  copper: <path fill="currentColor" d="M12 2 23 21H1Z" />,
  jet: <path fill="currentColor" d="M3 3h18v18H3Z" />,
  moon: <path fill="currentColor" d="M2 4h9v7h4V6h-1V3h6v3h-1v5h3v7H2ZM5 7v4h3V7ZM4 19h5a2.5 2.5 0 0 1-5 0ZM14 19h5a2.5 2.5 0 0 1-5 0Z" />,
};

const PLAYER_SHAPES: ReactNode[] = [
  <path fill="currentColor" d="M1.5 12C6 4.5 13.5 4.5 17 10l5.5-4.5v13L17 14C13.5 19.5 6 19.5 1.5 12Z" />,
  <path fill="currentColor" d="M11 1v15H3ZM13.5 5 21 16h-7.5ZM2 18h20l-3.5 5h-13Z" />,
  <><circle {...line} strokeWidth="2.8" cx="12" cy="4.5" r="2.8" /><path {...line} strokeWidth="3" d="M12 8v14M3.5 13c0 6 4 9 8.5 9s8.5-3 8.5-9M8 11.5h8" /></>,
  <path fill="currentColor" d="M12 1.5c5.5 0 6.5 4.5 6.5 8.5s2.5 5 2.5 8H3c0-3 2.5-4 2.5-8S6.5 1.5 12 1.5ZM9 20h6l-1.5 3h-3Z" />,
  <path fill="currentColor" d="M.5 8C6 3.5 10.5 6 12 12c1.5-6 6-8.5 11.5-4C18 8.5 15 13 12 21 9 13 6 8.5.5 8Z" />,
];

/** The five train colours: red, blue, green, yellow, black. */
export const PLAYER_COLOURS = ["#ee5548", "#4f9df0", "#45b35c", "#f5d338", "#22272c"];
export const playerColour = (seat: number) => PLAYER_COLOURS[seat % PLAYER_COLOURS.length]!;

/** For a mark on top of the player's colour. */
export const playerInk = (seat: number) => (seat % PLAYER_COLOURS.length === 4 ? "#f4f1e8" : "#0b2027");
export const inkOn = (card: Card) => (card === "jet" || card === "moon" ? "#f4f1e8" : "#0b2027");

export const cargoColour = (cargo: Cargo | null) => (cargo ? `var(--${cargo})` : "var(--open)");
export const cardName = (card: Card) => CARD_NAMES[card];
/** "1 red card", "2 locomotives" */
export const cardCount = (n: number, card: Card) => (card === "moon" ? `${n} locomotive${n === 1 ? "" : "s"}` : `${n} ${CARD_NAMES[card]}`);

/** The bare shape, for use inside a larger SVG, centred on x, y. */
export function ShapeAt({ card, seat, x, y, size }: { card?: Card; seat?: number; x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}>
      {card ? CARD_SHAPES[card] : PLAYER_SHAPES[(seat ?? 0) % PLAYER_SHAPES.length]}
    </g>
  );
}

export function CardShape({ card, size = 20 }: { card: Card; size?: number }) {
  return <svg className="shape" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{CARD_SHAPES[card]}</svg>;
}

export function Emblem({ seat, size = 28 }: { seat: number; size?: number }) {
  return (
    <span className="emblem" style={{ background: playerColour(seat), color: playerInk(seat), width: size, height: size, boxShadow: seat % PLAYER_COLOURS.length === 4 ? "0 0 0 1.5px #8b979c" : undefined }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size * 0.64} height={size * 0.64}>{PLAYER_SHAPES[seat % PLAYER_SHAPES.length]}</svg>
    </span>
  );
}
