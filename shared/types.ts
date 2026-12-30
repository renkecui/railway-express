/**
 * The contract between the rules module, the room server and the web client.
 * Everything here is JSON-serialisable.
 */
import type { Cargo } from "./chart.ts";

export type Card = Cargo | "moon";
/** What players call each card. */
export const CARD_NAMES: Record<Card, string> = {
  plum: "pink", pearl: "white", azure: "blue", amber: "yellow", copper: "orange", jet: "black", coral: "red", kelp: "green", moon: "locomotive",
};
export type PlayerId = string;
export type Hand = Record<Card, number>;

export type Action =
  /** Draw one card, face up or from the deck. A turn is two draws; a face-up moon is a whole turn, and never the second draw. */
  | { type: "take"; card: Card }
  | { type: "blind" }
  /** cargo: the card color used; counts let players choose any legal locomotive mix. Omitted counts keep the default payment. */
  | { type: "light"; lane: string; cargo: Card; cargoCount?: number; moonCount?: number; /** Which variant, for options that carry one. */ with?: string }
  | { type: "commissions" }
  /** Answers a pending offer (at setup, or after "commissions"). */
  | { type: "keep"; commissions: string[] }
  | { type: "pass" }
  /** Something only an expansion offers; id comes from legal.choices. */
  | { type: "choose"; id: string };

export interface PaymentOption {
  cargo: Card; cargoCount: number; moonCount: number;
  /** An expansion's variant of this payment. */
  with?: string;
  /** Says what the variant does, such as "and double the points". */
  label?: string;
  /** Trains it uses and points it scores, where they differ from the plain route. */
  trains?: number; points?: number;
  /** Points a bot should reckon the variant gains (or costs, if negative) beyond the plain lane. */
  worth?: number;
}

/** An action that an expansion adds. */
export interface Choice {
  id: string;
  /** Button text, such as "Build a storehouse at Lucerne". */
  label: string;
  detail?: string;
  /** Heading under which the client gathers similar choices. */
  group?: string;
  /** Island or lane id to point out on the chart. */
  at?: string;
  /** False for something done as well as the turn's action. */
  endsTurn: boolean;
  /** It counts as drawing one card: a whole turn is two draws of any kind. Leave endsTurn true. */
  draws?: true;
  /** Rough gain in final points, for bots. Below zero: a bot avoids it. */
  worth: number;
}

/** What an expansion adds to the view. All of it is shown as is. */
export interface Extras {
  /** One line about the state of the expansion, or null. */
  status: string | null;
  tallies: { player: PlayerId; label: string; value: string | number }[];
  /** Badges on the chart. at: island or lane id. text: three characters at most. */
  marks: { at: string; text: string; title: string; owner?: PlayerId }[];
}

/** Which expansions are in play. chart "" is the original US board. */
export interface Voyage { chart: string; addons: string[] }

/** What a given player may do now. Empty/false when it is not their turn. */
export interface Legal {
  take: Card[];
  blind: boolean;
  /** lane id -> ways to pay. A lane that cannot be lit is absent. */
  light: Record<string, PaymentOption[]>;
  commissions: boolean;
  pass: boolean;
  choices: Choice[];
  /** The game waits for this player to make one of the choices. */
  must: boolean;
}

export interface CommissionView {
  id: string; from: string; to: string;
  /** What it scores now: with options, the best one joined. */
  value: number; done: boolean;
  options?: { to: string; value: number }[];
}

export interface PlayerView {
  id: PlayerId; name: string;
  cards: number; lanterns: number; commissions: number;
  /** Public score: lanes only, until the game is over. */
  score: number;
  /** Still choosing commissions. */
  choosing: boolean;
}

export type LogEntry =
  | { kind: "took"; player: PlayerId; card: Card }
  | { kind: "blind"; player: PlayerId }
  /** Three face-up moons: the market was replaced. */
  | { kind: "swept" }
  | { kind: "lit"; player: PlayerId; lane: string; points: number }
  | { kind: "kept"; player: PlayerId; count: number }
  | { kind: "passed"; player: PlayerId }
  | { kind: "lastTurns"; player: PlayerId }
  /** From an expansion. text reads on from the player's name: "sails a ferry". Without a player it is a sentence. */
  | { kind: "note"; player: PlayerId | null; text: string };

export interface FinalScore {
  player: PlayerId; lanes: number;
  commissions: CommissionView[]; commissionPoints: number;
  /** Lanterns on the longest continuous path, and the bonus if nobody's is longer. */
  longestPath: number; pathBonus: number;
  bonuses: { label: string; points: number }[];
  /** In team games, everyone on the same side (this player included); their totals are shared. */
  team: PlayerId[] | null;
  total: number; winner: boolean;
}

/** One player's view. It never contains another player's hand, offer or commissions before the end. */
export interface GameView {
  phase: "setup" | "playing" | "over";
  you: PlayerId;
  voyage: Voyage;
  players: PlayerView[];
  current: PlayerId | null;
  round: number;
  /** The current player has drawn one card and must draw another. */
  drawn: boolean;
  market: Card[]; deck: number; commissionPile: number;
  hand: Hand;
  commissions: CommissionView[];
  /** Commissions you must choose from now, or null. */
  offer: { commissions: CommissionView[]; min: number } | null;
  /** lane id -> owner */
  lit: Record<string, PlayerId>;
  /** Turns remaining once the end is triggered, else null. */
  lastTurns: number | null;
  legal: Legal;
  extras: Extras;
  /** Lanes whose cargo an expansion has changed. */
  cargo: Record<string, Cargo | null>;
  /** Lanes you will never be able to light, though they are dark. */
  closed: string[];
  /** Lanes of others that count as yours for joining islands. */
  shared: string[];
  /** Most recent last; at most 40. n increases by one per entry, for keys. */
  log: (LogEntry & { n: number })[];
  final: FinalScore[] | null;
}

// ---- Wire protocol (WebSocket, JSON text frames) ----

export interface Seat { id: PlayerId; name: string; bot: boolean; connected: boolean; /** a bot is playing for an absent human */ autopilot: boolean }

export interface RoomView {
  code: string; host: PlayerId; you: PlayerId;
  seats: Seat[];
  voyage: Voyage;
  /** null while in the lobby */
  game: GameView | null;
}

export type ClientMessage =
  /** Always the first message. token rejoins an existing seat; otherwise name takes a new one. */
  | { t: "hello"; name: string; token?: string }
  | { t: "addBot" } | { t: "removeSeat"; seat: PlayerId } // host, lobby only
  | { t: "voyage"; voyage: Voyage }                       // host, lobby only
  | { t: "start" }                                        // host, 2-5 seats
  | { t: "act"; action: Action }
  | { t: "autopilot"; seat: PlayerId; on: boolean }       // host, for a disconnected human; reconnecting turns it off
  | { t: "rematch" };                                     // host, after the game: back to the lobby with the same seats

export type ServerMessage =
  | { t: "welcome"; token: string }
  | { t: "room"; room: RoomView }
  /** fatal: the client should stop reconnecting */
  | { t: "error"; message: string; fatal: boolean };

// ---- HTTP ----
// POST /api/rooms            -> 201 { code }   (401 signed out, 403 no username yet, 429 rate limited)
// GET  /api/rooms/:code/ws   -> WebSocket upgrade; open to guests
// GET  /api/me               -> Account
// POST /api/me { username?, picture? } -> 200 Account, or 400/409 { error }
// GET  /api/auth/:provider?then=/path[&link=1] -> the provider's sign-in page, which returns to
//      /api/auth/:provider/callback and from there to then, with ?account=<AccountNotice> if something went wrong
// POST /api/auth/unlink { provider } -> 200 Account
// POST /api/auth/sign-out    -> 204
// POST /api/auth/stand-in    -> 200 Account; local development and tests only, 404 everywhere else
export const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;
export const MAX_SEATS = 5;
export const MAX_NAME = 20;

// ---- Accounts ----

/** Where a profile can sign in. Of each, only the id it gives the player is kept. */
export const PROVIDERS = ["google", "github"] as const;
export type Provider = (typeof PROVIDERS)[number];
export const PROVIDER_NAMES: Record<Provider, string> = { google: "Google", github: "GitHub" };

/** The built-in profile pictures; web/pictures.tsx draws them. There are no uploads. */
export const PICTURES = ["engine", "signal", "ticket", "bridge", "peaks", "lighthouse", "compass", "clock", "tunnel", "pine", "wheel", "star"] as const;
export type Picture = (typeof PICTURES)[number];

export const MIN_USERNAME = 2;
export const MAX_USERNAME = 20;

export interface Profile {
  /** Unique, ignoring case. Null until the player has chosen one; creating a table needs it. */
  username: string | null;
  picture: Picture;
  /** The providers this profile signs in with: one or both. */
  logins: Provider[];
}

/** GET /api/me: who this browser is signed in as. */
export interface Account {
  /** Null for a guest. */
  profile: Profile | null;
  /** The providers the server is set up for. Empty until the owner has registered them. */
  providers: Provider[];
  /** The stand-in sign-in of local development and tests is on. Never on the public site. */
  standIn: boolean;
}

/** Why a sign-in came back without signing in: added to the page it returns to as ?account=. */
export type AccountNotice = "cancelled" | "failed" | "taken" | "already" | "busy";
