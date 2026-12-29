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

export interface GameState {
  phase: "setup" | "playing" | "over";
  /** Absent in games stored before there were expansions. */
  voyage?: Voyage;
  /** Each expansion's own data, by expansion id. */
  twists?: Record<string, unknown>;
  /** The turn is over as soon as the expansions stop waiting for choices. */
  owed?: boolean;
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
  lastTurns: number | null;
  passes: number;
  log: (LogEntry & { n: number })[];
  logCount: number;
}
