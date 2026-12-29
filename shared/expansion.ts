/**
 * What an expansion is. The rules engine (game.ts) knows none by name: it calls the hooks below.
 * An expansion is pure: randomness only through the table, and all its memory in `data`, which must be JSON.
 */
import type { Cargo, Chart, Commission, Island, Lane } from "./chart.ts";
import type { PlayerState, Source } from "./state.ts";
import type { Card, Choice, Extras, PaymentOption, PlayerId } from "./types.ts";

export interface Tuning {
  lanterns: number; startingCards: number;
  setupOffer: number; setupKeep: number; playOffer: number; playKeep: number;
  /** The game's end begins when someone finishes a turn with this many lanterns or fewer. */
  endLanterns: number;
  /** For the longest continuous path; 0 removes the bonus. */
  pathPoints: number;
  /** From this many players on, both lanes of a pair may be lit (by different players). */
  twinSeats: number;
  /** A face-up moon counts as an ordinary card: it may be the first or second of two draws. */
  moonPlain: boolean;
  /** Three face-up moons replace all five cards. */
  moonSweep: boolean;
  /** Moons in the deck. */
  moonCards: number;
  /** For bots: what a moon is worth beside a cargo card the plan needs, which is 1. */
  moonWorth: number;
}
export const STANDARD: Tuning = {
  lanterns: 45, startingCards: 4, setupOffer: 3, setupKeep: 2, playOffer: 3, playKeep: 1, endLanterns: 2, pathPoints: 10,
  twinSeats: 4, moonPlain: false, moonSweep: true, moonCards: 14, moonWorth: 1.5,
};
export { LANE_POINTS } from "./chart.ts";

/** The game in progress as an expansion sees it. Hooks that return a value must only read; the others may change things. */
export interface Table<D = unknown> {
  /** This expansion's own data. Change it in place. */
  data: D;
  readonly chart: Chart;
  readonly tuning: Tuning;
  readonly phase: "setup" | "playing" | "over";
  /** In seat order. Changing hands, lanterns or commissions here is allowed; use spend and gain for cards. */
  readonly players: readonly PlayerState[];
  /** Whose turn it is. */
  readonly current: PlayerState;
  readonly round: number;
  /** The deck has run out and been shuffled again. */
  readonly reshuffled: boolean;
  /** The commission pile; the start is the top. Take with splice, return with push. */
  readonly pile: string[];
  /** lane id -> owner. May be changed, for example to take over or free a lane. */
  readonly lit: Record<string, PlayerId>;
  /** The face-up cards. Gaps are filled after every action. */
  readonly market: readonly Card[];
  player(id: PlayerId): PlayerState;
  lane(id: string): Lane;
  island(id: string): Island;
  commission(id: string): Commission;
  lanesAt(island: string): readonly Lane[];
  owned(player: PlayerId): Lane[];
  /** Connected groups of islands on the player's lanes, shared lanes included. */
  groups(player: PlayerId): Set<string>[];
  /** Lanterns on the player's longest continuous path: it may pass a place again, but uses each lane once. */
  longestPath(player: PlayerId): number;
  joined(player: PlayerId, from: string, to: string): boolean;
  /** 0 up to but not including 1. */
  random(): number;
  shuffle<T>(items: readonly T[]): T[];
  /** Turns over the top card. Give it to a player with gain or put it down with discard. */
  draw(): Card | undefined;
  discard(card: Card, count?: number): void;
  /** Moves cards from a hand to the discards. The player must hold them. */
  spend(player: PlayerState, card: Card, count: number): void;
  gain(player: PlayerState, card: Card, count?: number): void;
  /** Writes in the log. text reads on from the player's name ("sails a ferry"); with null it is a sentence. */
  note(player: PlayerId | null, text: string): void;
}

export interface Blocked { why: string; /** True if this player can never light it. */ forever?: boolean }

/** Every hook is optional. Hooks marked (read) must not change anything. */
export interface Twist<D = unknown> {
  /** Makes the data, after hands and commissions are dealt. May change the table. table.data is not set yet. */
  setup?(t: Table<undefined>): D;

  // ---- Lighting a lane ----
  /** (read) A further reason why the player cannot light a dark lane. */
  blocked?(t: Table<D>, p: PlayerState, lane: Lane): Blocked | null;
  /** (read) The lane's cargo now; undefined leaves it alone. */
  cargo?(t: Table<D>, lane: Lane): Cargo | null | undefined;
  /** (read) Changes the ways to pay: remove some, change counts, or add variants (each with its own `with`). */
  payments?(t: Table<D>, p: PlayerState, lane: Lane, options: PaymentOption[]): PaymentOption[];
  /** (read) Lanterns used up by the lane; `lanterns` is the count so far, starting at its length. */
  lanterns?(t: Table<D>, p: PlayerState, lane: Lane, lanterns: number): number;
  /** Runs before the cards are spent. Return false if the attempt fails: the turn ends, and the cards are kept unless spent here. */
  attempt?(t: Table<D>, p: PlayerState, lane: Lane, payment: PaymentOption): boolean;
  /** (read) Changes the lane's points. */
  points?(t: Table<D>, p: PlayerState, lane: Lane, payment: PaymentOption, points: number): number;
  /** The lane has been lit, paid and scored. */
  lit?(t: Table<D>, p: PlayerState, lane: Lane, payment: PaymentOption): void;

  // ---- The rest of a turn ----
  /** The player has finished drawing cards for the turn. from: where each came from, one or two entries. */
  drew?(t: Table<D>, p: PlayerState, from: readonly Source[]): void;
  /**
   * (read) What the player may do besides the usual, or must choose while `waiting` names them. Asked only on their turn or while they are waited for.
   * Choices that do not end the turn must run out: a bot takes any with positive worth.
   */
  choices?(t: Table<D>, p: PlayerState): Choice[];
  /** Carries out one of `choices`; it has been checked to be on offer. */
  choose?(t: Table<D>, p: PlayerState, id: string): void;
  /** (read) Players who must choose before the game goes on. Works during setup too. Each must have a choice. */
  waiting?(t: Table<D>): PlayerId[];
  turnEnd?(t: Table<D>, p: PlayerState): void;
  /** (read) True while the last turns must not begin yet, though somebody is nearly out of lanterns. */
  delaysEnd?(t: Table<D>): boolean;

  // ---- Joining and scoring ----
  /** (read) Lanes lit by others that count as this player's for joining islands. */
  shared?(t: Table<D>, player: PlayerId): string[];
  /** (read) Changes what a commission scores or costs. Applied to the final score and to what the owner sees. */
  commissionValue?(t: Table<D>, player: PlayerId, commission: Commission, value: number, done: boolean): number;
  /** (read) Extra points at the end. Include entries of 0 points if players would look for them. */
  final?(t: Table<D>): { player: PlayerId; label: string; points: number }[];
  /** (read) Sides that win together. */
  teams?(t: Table<D>): PlayerId[][];
  /** (read) What to show this player. Never reveal another player's secrets. */
  view?(t: Table<D>, you: PlayerId): Partial<Extras>;
}

export interface Expansion {
  id: string;
  /** Its name in this game. */
  name: string;
  /** The published expansion whose ideas it adapts, such as "Map Collection 2: India". */
  inspiredBy: string;
  /** One sentence for the lobby. */
  blurb: string;
  /** What changes, one short paragraph each, for the rules screen. */
  rules: string[];
  /** Seats it works with. The game allows 2 to 5. */
  players: { min: number; max: number };
  /** Present for charts, absent for add-ons, which work on any chart. */
  chart?: Chart;
  tuning?: Partial<Tuning>;
  /** Further commissions for whatever chart is in play. Ids must not repeat the chart's. */
  commissions?(chart: Chart): Commission[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  twist?: Twist<any>;
}

/** Lets the compiler infer the data type inside the twist's hooks. */
export const defineTwist = <D>(twist: Twist<D>): Twist<D> => twist;
