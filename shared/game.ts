/**
 * The rules of Lantern Tide. Pure and deterministic: all randomness comes from the RNG held in the state.
 * Actions arrive from the network, so applyAction treats them as untrusted and never throws.
 */
import { CARGOES, COMMISSIONS, LANE_POINTS, LANES } from "./chart.ts";
import type { Commission, Lane } from "./chart.ts";
import type {
  Action, Card, CommissionView, FinalScore, GameView, Hand, Legal, LogEntry, PaymentOption, PlayerId, Tide,
} from "./types.ts";

const LANTERNS = 30;
const STARTING_CARDS = 4;
const CARDS_PER_CARGO = 14;
const MOON_CARDS = 12;
const MARKET_SIZE = 5;
const SETUP_OFFER = 4;
const SETUP_KEEP = 2;
const PLAY_OFFER = 3;
const PLAY_KEEP = 1;
const END_LANTERNS = 2;
const PATH_POINTS = 10;
const LOG_LIMIT = 40;
const TIDES: readonly Tide[] = ["high", "falling", "low", "rising"];
const CARDS: readonly Card[] = [...CARGOES, "moon"];

const LANE_BY_ID = new Map(LANES.map((l) => [l.id, l]));
const COMMISSION_BY_ID = new Map(COMMISSIONS.map((c) => [c.id, c]));
const pairKey = (l: Lane) => [l.from, l.to].sort().join("|");
/** lane id -> the lane running beside it */
const TWINS = new Map(
  LANES.flatMap((l) => LANES.filter((o) => o.id !== l.id && pairKey(o) === pairKey(l)).map((o) => [l.id, o.id] as const)),
);

interface PlayerState {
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

type Result = { ok: true; state: GameState } | { ok: false; error: string };

// ---- Randomness (sfc32) ----

function random(s: GameState): number {
  const [a, b, c, d] = s.rng;
  const t = (a + b + d) | 0;
  s.rng = [b ^ (b >>> 9), (c + (c << 3)) | 0, (((c << 21) | (c >>> 11)) + t) | 0, (d + 1) | 0];
  return (t >>> 0) / 2 ** 32;
}

function shuffle<T>(s: GameState, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

// ---- Cards ----

function draw(s: GameState): Card | undefined {
  if (s.deck.length === 0 && s.discards.length > 0) {
    s.deck = shuffle(s, s.discards);
    s.discards = [];
  }
  return s.deck.pop();
}

/** Deals up to n cards into the player's hand and returns how many there were. */
function drawInto(s: GameState, p: PlayerState, n: number): number {
  for (let i = 0; i < n; i++) {
    const card = draw(s);
    if (!card) return i;
    p.hand[card]++;
  }
  return n;
}

function refillMarket(s: GameState): void {
  while (s.market.length < MARKET_SIZE) {
    const card = draw(s);
    if (!card) return;
    s.market.push(card);
  }
}

// ---- Lanes ----

function groupsOf(s: GameState, player: PlayerId): Set<string>[] {
  let groups: Set<string>[] = [];
  for (const lane of LANES) {
    if (s.lit[lane.id] !== player) continue;
    const merged = new Set([lane.from, lane.to]);
    groups = groups.filter((g) => {
      if (!g.has(lane.from) && !g.has(lane.to)) return true;
      for (const island of g) merged.add(island);
      return false;
    });
    groups.push(merged);
  }
  return groups;
}

/** Lanterns on the player's longest continuous path. It may pass an island again, but never a lane. */
function longestPath(s: GameState, player: PlayerId): number {
  const mine = LANES.filter((l) => s.lit[l.id] === player);
  const used = new Set<Lane>();
  const onward = (island: string): number => {
    let best = 0;
    for (const lane of mine) {
      if (used.has(lane) || (lane.from !== island && lane.to !== island)) continue;
      used.add(lane);
      best = Math.max(best, lane.length + onward(lane.from === island ? lane.to : lane.from));
      used.delete(lane);
    }
    return best;
  };
  return Math.max(0, ...[...new Set(mine.flatMap((l) => [l.from, l.to]))].map(onward));
}

/** Why this player cannot light the lane whatever they hold, or null. */
function laneBlocked(s: GameState, p: PlayerState, lane: Lane): string | null {
  if (s.lit[lane.id] !== undefined) return "That lane is already lit.";
  const twin = TWINS.get(lane.id);
  const twinOwner = twin === undefined ? undefined : s.lit[twin];
  if (twinOwner === p.id) return "You already own the lane beside that one.";
  if (twinOwner !== undefined && s.players.length <= 3) return "With 2 or 3 players only one of those twin lanes can be lit.";
  if (lane.shoal && tideOf(s) === "low") return "Shoal lanes cannot be lit at low tide.";
  if (p.lanterns < lane.length) return "You do not have enough lanterns for that lane.";
  return null;
}

function paymentsFor(s: GameState, p: PlayerState, lane: Lane): PaymentOption[] {
  const cost = Math.max(1, lane.length - (lane.shoal && tideOf(s) === "high" ? 1 : 0));
  const options: PaymentOption[] = [];
  for (const cargo of lane.cargo ? [lane.cargo] : CARGOES) {
    const cargoCount = Math.min(p.hand[cargo], cost);
    const moonCount = cost - cargoCount;
    if (cargoCount > 0 && moonCount <= p.hand.moon) options.push({ cargo, cargoCount, moonCount });
  }
  if (p.hand.moon >= cost) options.push({ cargo: "moon", cargoCount: 0, moonCount: cost });
  return options;
}

const noLegal = (): Legal => ({ sweep: [], blind: false, light: {}, commissions: false, pass: false });

function legalFor(s: GameState, p: PlayerState): Legal {
  const legal = noLegal();
  if (s.phase !== "playing" || s.players[s.turn] !== p || p.offer) return legal;
  legal.sweep = CARDS.filter((c) => s.market.includes(c));
  legal.blind = s.deck.length + s.discards.length > 0;
  legal.commissions = s.pile.length > 0;
  for (const lane of LANES) {
    if (laneBlocked(s, p, lane)) continue;
    const options = paymentsFor(s, p, lane);
    if (options.length > 0) legal.light[lane.id] = options;
  }
  legal.pass = !legal.blind && !legal.commissions && legal.sweep.length === 0 && Object.keys(legal.light).length === 0;
  return legal;
}

// ---- Turn flow ----

const tideOf = (s: GameState): Tide => TIDES[(s.round - 1) % TIDES.length]!;

function record(s: GameState, entry: LogEntry): void {
  s.log.push({ ...entry, n: s.logCount++ });
  if (s.log.length > LOG_LIMIT) s.log.shift();
}

const minimumKeep = (s: GameState, offer: readonly string[]) =>
  Math.min(s.phase === "setup" ? SETUP_KEEP : PLAY_KEEP, offer.length);

function endTurn(s: GameState): void {
  const p = s.players[s.turn]!;
  refillMarket(s);
  if (s.lastTurns !== null) s.lastTurns--;
  else if (p.lanterns <= END_LANTERNS) {
    s.lastTurns = s.players.length - 1;
    record(s, { kind: "lastTurns", player: p.id });
  }
  if (s.lastTurns === 0 || s.passes >= s.players.length) {
    s.phase = "over";
    return;
  }
  s.turn = (s.turn + 1) % s.players.length;
  if (s.turn === s.first) {
    s.round++;
    record(s, { kind: "tide", tide: tideOf(s) });
  }
}

// ---- Actions ----

const fail = (error: string): Result => ({ ok: false, error });

function keep(state: GameState, seat: number, chosen: unknown): Result {
  const offer = state.players[seat]!.offer;
  if (!offer) return fail("You have no commissions to choose from.");
  if (!Array.isArray(chosen) || chosen.length > offer.length) return fail("Choose from the commissions you were offered.");
  const ids: unknown[] = Array.from(chosen);
  if (!ids.every((id): id is string => typeof id === "string" && offer.includes(id)) || new Set(ids).size !== ids.length) {
    return fail("Choose from the commissions you were offered.");
  }
  const min = minimumKeep(state, offer);
  if (ids.length < min) return fail(`Keep at least ${min} commission${min === 1 ? "" : "s"}.`);

  const s = clone(state);
  const p = s.players[seat]!;
  p.commissions.push(...offer.filter((id) => ids.includes(id)));
  s.pile.push(...offer.filter((id) => !ids.includes(id)));
  p.offer = null;
  record(s, { kind: "kept", player: p.id, count: ids.length });
  if (s.phase === "playing") endTurn(s);
  else if (s.players.every((q) => !q.offer)) s.phase = "playing";
  return { ok: true, state: s };
}

function light(state: GameState, seat: number, laneId: unknown, cargo: unknown): Result {
  const lane = typeof laneId === "string" ? LANE_BY_ID.get(laneId) : undefined;
  if (!lane) return fail("There is no such lane.");
  const blocked = laneBlocked(state, state.players[seat]!, lane);
  if (blocked) return fail(blocked);
  if (!CARDS.includes(cargo as Card)) return fail("There is no such cargo.");
  if (lane.cargo && cargo !== "moon" && cargo !== lane.cargo) return fail(`That lane takes ${lane.cargo}.`);
  const payment = paymentsFor(state, state.players[seat]!, lane).find((o) => o.cargo === cargo);
  if (!payment) return fail("You do not have the cards to pay for that lane that way.");

  const s = clone(state);
  const p = s.players[seat]!;
  const spend = (card: Card, count: number) => {
    p.hand[card] -= count;
    for (let i = 0; i < count; i++) s.discards.push(card);
  };
  spend(payment.cargo, payment.cargoCount);
  spend("moon", payment.moonCount);
  p.lanterns -= lane.length;
  s.lit[lane.id] = p.id;
  const points = LANE_POINTS[lane.length]!;
  p.lanePoints += points;
  record(s, { kind: "lit", player: p.id, lane: lane.id, points });
  s.passes = 0;
  endTurn(s);
  return { ok: true, state: s };
}

function sweep(state: GameState, seat: number, wanted: unknown): Result {
  const card = CARDS.find((c) => c === wanted);
  if (!card || !state.market.includes(card)) return fail("That cargo is not in the market.");
  const s = clone(state);
  const p = s.players[seat]!;
  let count = 1;
  let extra = 0;
  if (card === "moon") s.market.splice(s.market.indexOf(card), 1);
  else {
    count = s.market.filter((c) => c === card).length;
    s.market = s.market.filter((c) => c !== card);
    if (count === 1) extra = drawInto(s, p, 1);
  }
  p.hand[card] += count;
  record(s, { kind: "swept", player: p.id, card, count, extra });
  s.passes = 0;
  endTurn(s);
  return { ok: true, state: s };
}

function clone(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}

// ---- Interface ----

/** seed may be any safe integer; using all 53 bits makes the deck order impractical to guess. */
export function createGame(players: { id: PlayerId; name: string }[], seed: number): GameState {
  if (players.length < 2 || players.length > 5) throw new Error("Lantern Tide needs 2 to 5 players");
  if (new Set(players.map((p) => p.id)).size !== players.length) throw new Error("Player ids must be unique");
  const s: GameState = {
    phase: "setup",
    rng: [seed | 0, Math.floor(seed / 2 ** 32) | 0, 0x1a27e4, 1],
    players: players.map(({ id, name }) => ({
      id, name,
      hand: { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0 },
      lanterns: LANTERNS, commissions: [], offer: null, lanePoints: 0,
    })),
    first: 0, turn: 0, round: 1,
    deck: [], discards: [], market: [], pile: [],
    lit: {}, lastTurns: null, passes: 0, log: [], logCount: 0,
  };
  for (let i = 0; i < 12; i++) random(s); // mix the seed in
  s.first = s.turn = Math.floor(random(s) * players.length);
  s.deck = shuffle(s, CARDS.flatMap((c) => Array<Card>(c === "moon" ? MOON_CARDS : CARDS_PER_CARGO).fill(c)));
  s.pile = shuffle(s, COMMISSIONS.map((c) => c.id));
  for (const [seat, p] of s.players.entries()) {
    // Going later is a handicap, so each place in turn order is worth one more card.
    const place = (seat - s.first + s.players.length) % s.players.length;
    drawInto(s, p, STARTING_CARDS + place);
    p.offer = s.pile.splice(0, SETUP_OFFER);
  }
  refillMarket(s);
  return s;
}

export function applyAction(state: GameState, player: PlayerId, action: Action): Result {
  const seat = state.players.findIndex((p) => p.id === player);
  if (seat < 0) return fail("You are not in this game.");
  if (state.phase === "over") return fail("The game is over.");
  const input: unknown = action;
  if (typeof input !== "object" || input === null) return fail("That is not a move.");
  const move = input as Record<string, unknown>;
  const p = state.players[seat]!;

  if (move.type === "keep") return keep(state, seat, move.commissions);
  if (p.offer) return fail("Choose your commissions first.");
  if (state.phase === "setup") return fail("Others are still choosing their commissions.");
  if (state.turn !== seat) return fail("It is not your turn.");

  switch (move.type) {
    case "sweep": return sweep(state, seat, move.card);
    case "light": return light(state, seat, move.lane, move.cargo);
    case "blind": {
      if (state.deck.length + state.discards.length === 0) return fail("There are no cards left to draw.");
      const s = clone(state);
      record(s, { kind: "blind", player, count: drawInto(s, s.players[seat]!, 2) });
      s.passes = 0;
      endTurn(s);
      return { ok: true, state: s };
    }
    case "commissions": {
      if (state.pile.length === 0) return fail("There are no commissions left.");
      const s = clone(state);
      s.players[seat]!.offer = s.pile.splice(0, PLAY_OFFER);
      s.passes = 0;
      return { ok: true, state: s };
    }
    case "pass": {
      if (!legalFor(state, p).pass) return fail("You can only pass when nothing else is possible.");
      const s = clone(state);
      s.passes++;
      record(s, { kind: "passed", player });
      endTurn(s);
      return { ok: true, state: s };
    }
    default: return fail("That is not a move.");
  }
}

function commissionViews(ids: readonly string[], groups: Set<string>[]): CommissionView[] {
  return ids.map((id) => {
    const { from, to, value }: Commission = COMMISSION_BY_ID.get(id)!;
    return { id, from, to, value, done: groups.some((g) => g.has(from) && g.has(to)) };
  });
}

function finalScores(s: GameState): FinalScore[] {
  const rows = s.players.map((p) => {
    const commissions = commissionViews(p.commissions, groupsOf(s, p.id));
    return {
      player: p.id, lanes: p.lanePoints, commissions,
      commissionPoints: commissions.reduce((sum, c) => sum + (c.done ? c.value : -c.value), 0),
      longestPath: longestPath(s, p.id),
    };
  });
  const longest = Math.max(...rows.map((r) => r.longestPath));
  const scored = rows.map((r) => {
    const pathBonus = longest > 0 && r.longestPath === longest ? PATH_POINTS : 0;
    return { ...r, pathBonus, total: r.lanes + r.commissionPoints + pathBonus };
  });
  const done = (r: { commissions: CommissionView[] }) => r.commissions.filter((c) => c.done).length;
  const rank = (a: (typeof scored)[number], b: (typeof scored)[number]) =>
    b.total - a.total || done(b) - done(a) || b.pathBonus - a.pathBonus;
  const best = [...scored].sort(rank)[0]!;
  return scored.map((row) => ({ ...row, winner: rank(row, best) === 0 }));
}

export function viewFor(state: GameState, player: PlayerId): GameView {
  const me = state.players.find((p) => p.id === player);
  if (!me) throw new Error("No such player in this game");
  const groups = groupsOf(state, player);
  const final = state.phase === "over" ? finalScores(state) : null;
  return {
    phase: state.phase,
    you: player,
    players: state.players.map((p) => ({
      id: p.id, name: p.name,
      cards: CARDS.reduce((sum, c) => sum + p.hand[c], 0),
      lanterns: p.lanterns,
      commissions: p.commissions.length,
      score: final?.find((f) => f.player === p.id)?.total ?? p.lanePoints,
      choosing: p.offer !== null,
    })),
    current: state.phase === "playing" ? state.players[state.turn]!.id : null,
    tide: tideOf(state), round: state.round,
    market: [...state.market], deck: state.deck.length, commissionPile: state.pile.length,
    hand: { ...me.hand },
    commissions: commissionViews(me.commissions, groups),
    offer: me.offer && { commissions: commissionViews(me.offer, groups), min: minimumKeep(state, me.offer) },
    lit: { ...state.lit },
    lastTurns: state.lastTurns,
    legal: legalFor(state, me),
    log: state.log.map((entry) => ({ ...entry })),
    final,
  };
}

/** Who must act now. */
export function waitingOn(state: GameState): PlayerId[] {
  if (state.phase === "over") return [];
  if (state.phase === "setup") return state.players.filter((p) => p.offer).map((p) => p.id);
  return [state.players[state.turn]!.id];
}
