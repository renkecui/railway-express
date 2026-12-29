import type { Card, Hand, LogEntry, PlayerId, Voyage } from "./types.ts";

export interface PlayerState {
  id: PlayerId; name: string;
  hand: Hand;
  lanterns: number;
  /** Commission ids kept, and those waiting for a choice. */
  commissions: string[];
  offer: string[] | null;
  lanePoints: number;
}

/** Raise when a saved game could no longer be played on. */
export const RULES_VERSION = 3;

/** Where a card came from; "other" is a draw that an expansion offers. */
export type Source = "market" | "deck" | "other";

export interface GameState {
  version: typeof RULES_VERSION;
  phase: "setup" | "playing" | "over";
  voyage: Voyage;
  /** Each expansion's own data, by expansion id. */
  twists: Record<string, unknown>;
  /** The turn is over as soon as the expansions stop waiting for choices. */
  owed: boolean;
  rng: [number, number, number, number];
  players: PlayerState[];
  /** Seat indexes. */
  first: number; turn: number;
  round: number;
  /** The end of the array is the top. */
  deck: Card[]; discards: Card[]; market: Card[];
  /** The start of the array is the top. */
  pile: string[];
  lit: Record<string, PlayerId>;
  /** Where the current player drew a first card from; another draw must follow. */
  drawn: Source | null;
  /** The deck has run out and been shuffled again. */
  reshuffled: boolean;
  lastTurns: number | null;
  passes: number;
  log: (LogEntry & { n: number })[];
  logCount: number;
}
