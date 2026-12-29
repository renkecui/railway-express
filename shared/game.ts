/**
 * The rules of Lantern Tide. Pure and deterministic: all randomness comes from the RNG held in the state.
 * Actions arrive from the network, so applyAction treats them as untrusted and never throws.
 */
import { CARGOES, type Chart, type Commission, type Island, type Lane } from "./chart.ts";
import { LANE_POINTS, STANDARD, type Blocked, type Expansion, type Table, type Tuning, type Twist } from "./expansion.ts";
import { HOME, resolve } from "./expansions/index.ts";
import type { GameState, PlayerState } from "./state.ts";
import type {
  Action, Card, Choice, CommissionView, Extras, FinalScore, GameView, Legal, LogEntry, PaymentOption, PlayerId, Tide, Voyage,
} from "./types.ts";

export type { GameState } from "./state.ts";

const CARDS_PER_CARGO = 14;
const MOON_CARDS = 12;
const MARKET_SIZE = 5;
const LOG_LIMIT = 40;
const TIDES: readonly Tide[] = ["high", "falling", "low", "rising"];
const CARDS: readonly Card[] = [...CARGOES, "moon"];

// ---- The chart and expansions in play ----

/** Everything about a voyage that never changes during a game. */
interface Course {
  chart: Chart;
  tuning: Tuning;
  expansions: Expansion[];
  twists: { id: string; twist: Twist }[];
  lanes: Map<string, Lane>;
  islands: Map<string, Island>;
  commissions: Map<string, Commission>;
  /** lane id -> the lane running beside it */
  twins: Map<string, string>;
  lanesAt: Map<string, Lane[]>;
}

const courses = new Map<string, Course>();
const NO_VOYAGE: Voyage = { chart: HOME, addons: [] };

function courseOf(voyage: Voyage): Course {
  const key = [voyage.chart, ...voyage.addons].join();
  let course = courses.get(key);
  if (!course) {
    const { chart, expansions } = resolve(voyage);
    const pairKey = (l: Lane) => [l.from, l.to].sort().join("|");
    course = {
      chart, expansions,
      tuning: Object.assign({}, STANDARD, ...expansions.map((e) => e.tuning ?? {})) as Tuning,
      twists: expansions.flatMap(({ id, twist }) => (twist ? [{ id, twist: twist as Twist }] : [])),
      lanes: new Map(chart.lanes.map((l) => [l.id, l])),
      islands: new Map(chart.islands.map((i) => [i.id, i])),
      commissions: new Map([...chart.commissions, ...expansions.flatMap((e) => e.commissions?.(chart) ?? [])].map((c) => [c.id, c])),
      twins: new Map(chart.lanes.flatMap((l) => chart.lanes.filter((o) => o.id !== l.id && pairKey(o) === pairKey(l)).map((o) => [l.id, o.id] as const))),
      lanesAt: new Map(chart.islands.map((i) => [i.id, chart.lanes.filter((l) => l.from === i.id || l.to === i.id)])),
    };
    courses.set(key, course);
  }
  return course;
}

const course = (s: GameState) => courseOf(s.voyage ?? NO_VOYAGE);

/** Every active twist with the table as it sees it. */
function twistsOf(s: GameState): Active[] {
  let active = tables.get(s);
  if (!active) tables.set(s, active = course(s).twists.map(({ id, twist }) => ({ id, twist, t: tableFor(s, id) })));
  return active;
}

interface Active { id: string; twist: Twist; t: Table }
/** Tables only point at their state, so one set serves for as long as the state lives. */
const tables = new WeakMap<GameState, Active[]>();

function tableFor(s: GameState, id: string): Table {
  const c = course(s);
  const find = <T>(from: Map<string, T>, key: string): T => {
    const found = from.get(key);
    if (found === undefined) throw new Error(`Nothing on this chart is called ${key}`);
    return found;
  };
  return {
    get data() { return s.twists?.[id]; },
    set data(value) { (s.twists ??= {})[id] = value; },
    chart: c.chart, tuning: c.tuning,
    get phase() { return s.phase; },
    get players() { return s.players; },
    get current() { return s.players[s.turn]!; },
    get round() { return s.round; },
    get tide() { return tideOf(s); },
    get pile() { return s.pile; },
    get lit() { return s.lit; },
    get market() { return s.market; },
    player: (who) => {
      const p = s.players.find((q) => q.id === who);
      if (!p) throw new Error(`No player ${who}`);
      return p;
    },
    lane: (lane) => find(c.lanes, lane),
    island: (island) => find(c.islands, island),
    commission: (commission) => find(c.commissions, commission),
    lanesAt: (island) => find(c.lanesAt, island),
    owned: (player) => c.chart.lanes.filter((l) => s.lit[l.id] === player),
    groups: (player) => groupsOf(s, player),
    longestPath: (player) => longestPath(s, player),
    joined: (player, from, to) => groupsOf(s, player).some((g) => g.has(from) && g.has(to)),
    random: () => random(s),
    shuffle: (items) => shuffle(s, items),
    draw: () => draw(s),
    discard: (card, count = 1) => { for (let i = 0; i < count; i++) s.discards.push(card); },
    spend: (p, card, count) => spend(s, p, card, count),
    gain: (p, card, count = 1) => { p.hand[card] += count; },
    note: (player, text) => record(s, { kind: "note", player, text }),
  };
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

function spend(s: GameState, p: PlayerState, card: Card, count: number): void {
  if (count > p.hand[card]) throw new Error(`${p.id} does not hold ${count} ${card}`);
  p.hand[card] -= count;
  for (let i = 0; i < count; i++) s.discards.push(card);
}

function refillMarket(s: GameState): void {
  while (s.market.length < MARKET_SIZE) {
    const card = draw(s);
    if (!card) return;
    s.market.push(card);
  }
}

// ---- Lanes ----

const sharedWith = (s: GameState, player: PlayerId) => new Set(twistsOf(s).flatMap(({ twist, t }) => twist.shared?.(t, player) ?? []));

function groupsOf(s: GameState, player: PlayerId): Set<string>[] {
  const shared = sharedWith(s, player);
  let groups: Set<string>[] = [];
  for (const lane of course(s).chart.lanes) {
    if (s.lit[lane.id] !== player && !(shared.has(lane.id) && s.lit[lane.id] !== undefined)) continue;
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
  const { chart, lanesAt } = course(s);
  const mine = (island: string) => lanesAt.get(island)!.filter((l) => s.lit[l.id] === player);
  const left = new Set(chart.lanes.filter((l) => s.lit[l.id] === player));
  let best = 0;
  while (left.size > 0) {
    // One connected group at a time.
    const group = new Set<Lane>(), islands = new Set<string>();
    const queue = [left.values().next().value!.from];
    for (const island of queue) {
      if (islands.has(island)) continue;
      islands.add(island);
      for (const lane of mine(island)) {
        group.add(lane);
        left.delete(lane);
        queue.push(lane.from, lane.to);
      }
    }
    const total = [...group].reduce((sum, l) => sum + l.length, 0);
    // A longest path ends where no lane is left to follow, so at an island with an odd number of lanes.
    // Without any, one round trip takes in every lane.
    const ends = [...islands].filter((i) => mine(i).length % 2 === 1);
    if (ends.length <= 2) {
      best = Math.max(best, total);
      continue;
    }
    const onward = (island: string, length: number, unused: number): void => {
      best = Math.max(best, length);
      if (length + unused <= best) return;
      for (const lane of mine(island)) {
        if (!group.delete(lane)) continue;
        onward(lane.from === island ? lane.to : lane.from, length + lane.length, unused - lane.length);
        group.add(lane);
      }
    };
    for (const end of ends) onward(end, 0, total);
  }
  return best;
}

function lanternsFor(s: GameState, p: PlayerState, lane: Lane): number {
  return twistsOf(s).reduce((n, { twist, t }) => twist.lanterns?.(t, p, lane, n) ?? n, lane.length);
}

/** Why this player cannot light the lane whatever they hold, or null. */
function laneBlocked(s: GameState, p: PlayerState, lane: Lane): Blocked | null {
  if (s.lit[lane.id] !== undefined) return { why: "That lane is already lit.", forever: true };
  const twin = course(s).twins.get(lane.id);
  const twinOwner = twin === undefined ? undefined : s.lit[twin];
  if (twinOwner === p.id) return { why: "You already own the lane beside that one.", forever: true };
  if (twinOwner !== undefined && s.players.length <= 3) return { why: "With 2 or 3 players only one of those twin lanes can be lit.", forever: true };
  for (const { twist, t } of twistsOf(s)) {
    const blocked = twist.blocked?.(t, p, lane);
    if (blocked) return blocked;
  }
  if (lane.shoal && tideOf(s) === "low") return { why: "Shoal lanes cannot be lit at low tide." };
  if (p.lanterns < lanternsFor(s, p, lane)) return { why: "You do not have enough lanterns for that lane.", forever: true };
  return null;
}

function cargoOf(s: GameState, lane: Lane) {
  for (const { twist, t } of twistsOf(s)) {
    const cargo = twist.cargo?.(t, lane);
    if (cargo !== undefined) return cargo;
  }
  return lane.cargo;
}

function paymentsFor(s: GameState, p: PlayerState, lane: Lane): PaymentOption[] {
  const cost = Math.max(1, lane.length - (lane.shoal && tideOf(s) === "high" ? 1 : 0));
  const options: PaymentOption[] = [];
  const wanted = cargoOf(s, lane);
  for (const cargo of wanted ? [wanted] : CARGOES) {
    const cargoCount = Math.min(p.hand[cargo], cost);
    const moonCount = cost - cargoCount;
    if (cargoCount > 0 && moonCount <= p.hand.moon) options.push({ cargo, cargoCount, moonCount });
  }
  if (p.hand.moon >= cost) options.push({ cargo: "moon", cargoCount: 0, moonCount: cost });
  return twistsOf(s)
    .reduce((ways, { twist, t }) => twist.payments?.(t, p, lane, ways) ?? ways, options)
    .filter((o) => (o.cargo === "moon" ? o.cargoCount + o.moonCount <= p.hand.moon : o.cargoCount <= p.hand[o.cargo] && o.moonCount <= p.hand.moon));
}

const noLegal = (): Legal => ({ sweep: [], blind: false, light: {}, commissions: false, pass: false, choices: [], must: false });

/** Players whom an expansion is waiting for. */
const awaited = (s: GameState): PlayerId[] =>
  s.phase === "over" ? [] : [...new Set(twistsOf(s).flatMap(({ twist, t }) => twist.waiting?.(t) ?? []))];

/** Choices with the expansion that offers them; ids are made unique across expansions. */
function choicesFor(s: GameState, p: PlayerState): (Choice & { run: (on: GameState) => void })[] {
  const waiting = awaited(s).length > 0;
  return twistsOf(s).flatMap(({ id, twist, t }) => {
    // While the game waits, only the expansions that are waiting may offer anything.
    if (waiting && !twist.waiting?.(t).includes(p.id)) return [];
    return (twist.choices?.(t, p) ?? []).map((choice) => ({
      ...choice, id: `${id}/${choice.id}`,
      run: (on: GameState) => twist.choose!(tableFor(on, id), on.players.find((q) => q.id === p.id)!, choice.id),
    }));
  });
}

function legalFor(s: GameState, p: PlayerState): Legal {
  const legal = noLegal();
  if (s.phase === "over" || p.offer) return legal;
  const waiting = awaited(s);
  const offered = () => choicesFor(s, p).map(({ run: _, ...choice }) => choice);
  if (waiting.length > 0) return waiting.includes(p.id) ? { ...legal, choices: offered(), must: true } : legal;
  if (s.phase !== "playing" || s.players[s.turn] !== p) return legal;
  legal.sweep = CARDS.filter((c) => s.market.includes(c));
  legal.blind = s.deck.length + s.discards.length > 0;
  legal.commissions = s.pile.length > 0;
  legal.choices = offered();
  for (const lane of course(s).chart.lanes) {
    if (laneBlocked(s, p, lane)) continue;
    const options = paymentsFor(s, p, lane);
    if (options.length > 0) legal.light[lane.id] = options;
  }
  legal.pass = !legal.blind && !legal.commissions && legal.sweep.length === 0 && Object.keys(legal.light).length === 0
    && !legal.choices.some((c) => c.endsTurn);
  return legal;
}

// ---- Turn flow ----

const tideOf = (s: GameState): Tide => TIDES[(s.round - 1) % TIDES.length]!;

function record(s: GameState, entry: LogEntry): void {
  s.log.push({ ...entry, n: s.logCount++ });
  if (s.log.length > LOG_LIMIT) s.log.shift();
}

const minimumKeep = (s: GameState, offer: readonly string[]) =>
  Math.min(s.phase === "setup" ? course(s).tuning.setupKeep : course(s).tuning.playKeep, offer.length);

/** Ends the turn, or leaves it to be ended once every expansion has its answer. */
function finishTurn(s: GameState): void {
  s.owed = awaited(s).length > 0;
  if (!s.owed) endTurn(s);
}

/** Setup is over when nobody has anything left to choose. */
function finishSetup(s: GameState): void {
  if (s.players.every((q) => !q.offer) && awaited(s).length === 0) s.phase = "playing";
}

function endTurn(s: GameState): void {
  const p = s.players[s.turn]!;
  for (const { twist, t } of twistsOf(s)) twist.turnEnd?.(t, p);
  refillMarket(s);
  if (s.lastTurns !== null) s.lastTurns--;
  else if (p.lanterns <= course(s).tuning.endLanterns) {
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
  if (s.phase === "playing") finishTurn(s);
  else finishSetup(s);
  return { ok: true, state: s };
}

function light(state: GameState, seat: number, laneId: unknown, cargo: unknown, variant: unknown): Result {
  const lane = typeof laneId === "string" ? course(state).lanes.get(laneId) : undefined;
  if (!lane) return fail("There is no such lane.");
  const blocked = laneBlocked(state, state.players[seat]!, lane);
  if (blocked) return fail(blocked.why);
  if (!CARDS.includes(cargo as Card)) return fail("There is no such cargo.");
  const wanted = cargoOf(state, lane);
  const payment = paymentsFor(state, state.players[seat]!, lane).find((o) => o.cargo === cargo && o.with === variant);
  if (!payment) {
    return fail(wanted && cargo !== "moon" && cargo !== wanted ? `That lane takes ${wanted}.` : "You do not have the cards to pay for that lane that way.");
  }

  const s = clone(state);
  const p = s.players[seat]!;
  s.passes = 0;
  const twists = twistsOf(s);
  if (!twists.every(({ twist, t }) => twist.attempt?.(t, p, lane, payment) ?? true)) {
    finishTurn(s);
    return { ok: true, state: s };
  }
  const lanterns = lanternsFor(s, p, lane);
  const points = twists.reduce((n, { twist, t }) => twist.points?.(t, p, lane, payment, n) ?? n, LANE_POINTS[lane.length]!);
  spend(s, p, payment.cargo, payment.cargoCount);
  spend(s, p, "moon", payment.moonCount);
  p.lanterns -= lanterns;
  s.lit[lane.id] = p.id;
  p.lanePoints += points;
  record(s, { kind: "lit", player: p.id, lane: lane.id, points });
  for (const { twist, t } of twists) twist.lit?.(t, p, lane, payment);
  finishTurn(s);
  return { ok: true, state: s };
}

const drew = (s: GameState, p: PlayerState, from: "market" | "deck") => {
  for (const { twist, t } of twistsOf(s)) twist.drew?.(t, p, from);
};

function choose(state: GameState, seat: number, id: unknown): Result {
  const choice = choicesFor(state, state.players[seat]!).find((c) => c.id === id);
  if (!choice) return fail("That is not one of your choices now.");
  const waited = awaited(state).length > 0;
  const s = clone(state);
  choice.run(s);
  if (s.phase === "setup") finishSetup(s);
  else if (awaited(s).length > 0) s.owed = s.owed || (!waited && choice.endsTurn);
  else if (s.owed || (!waited && choice.endsTurn)) {
    s.owed = false;
    s.passes = 0;
    endTurn(s);
  }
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
  drew(s, p, "market");
  finishTurn(s);
  return { ok: true, state: s };
}

function clone(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}

// ---- Interface ----

/** seed may be any safe integer; using all 53 bits makes the deck order impractical to guess. */
export function createGame(players: { id: PlayerId; name: string }[], seed: number, voyage: Voyage = NO_VOYAGE): GameState {
  const { tuning, twists, commissions } = courseOf(voyage);
  if (players.length < 2 || players.length > 5) throw new Error("Lantern Tide needs 2 to 5 players");
  if (new Set(players.map((p) => p.id)).size !== players.length) throw new Error("Player ids must be unique");
  const s: GameState = {
    phase: "setup", voyage, twists: {}, owed: false,
    rng: [seed | 0, Math.floor(seed / 2 ** 32) | 0, 0x1a27e4, 1],
    players: players.map(({ id, name }) => ({
      id, name,
      hand: { coral: 0, amber: 0, kelp: 0, azure: 0, pearl: 0, plum: 0, moon: 0 },
      lanterns: tuning.lanterns, commissions: [], offer: null, lanePoints: 0,
    })),
    first: 0, turn: 0, round: 1,
    deck: [], discards: [], market: [], pile: [],
    lit: {}, lastTurns: null, passes: 0, log: [], logCount: 0,
  };
  for (let i = 0; i < 12; i++) random(s); // mix the seed in
  s.first = s.turn = Math.floor(random(s) * players.length);
  s.deck = shuffle(s, CARDS.flatMap((c) => Array<Card>(c === "moon" ? MOON_CARDS : CARDS_PER_CARGO).fill(c)));
  s.pile = shuffle(s, [...commissions.keys()]);
  for (const [seat, p] of s.players.entries()) {
    // Going later is a handicap, so each place in turn order is worth one more card.
    const place = (seat - s.first + s.players.length) % s.players.length;
    drawInto(s, p, tuning.startingCards + place);
    if (tuning.setupOffer > 0) p.offer = s.pile.splice(0, tuning.setupOffer);
  }
  refillMarket(s);
  for (const { id, twist } of twists) s.twists![id] = twist.setup?.(tableFor(s, id) as Table<undefined>) ?? null;
  finishSetup(s);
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
  if (move.type === "choose") return choose(state, seat, move.id);
  if (awaited(state).length > 0) return fail(awaited(state).includes(player) ? "Make your choice first." : "Others are still choosing.");
  if (state.phase === "setup") return fail("Others are still choosing their commissions.");
  if (state.turn !== seat) return fail("It is not your turn.");

  switch (move.type) {
    case "sweep": return sweep(state, seat, move.card);
    case "light": return light(state, seat, move.lane, move.cargo, move.with);
    case "blind": {
      if (state.deck.length + state.discards.length === 0) return fail("There are no cards left to draw.");
      const s = clone(state);
      record(s, { kind: "blind", player, count: drawInto(s, s.players[seat]!, 2) });
      s.passes = 0;
      drew(s, s.players[seat]!, "deck");
      finishTurn(s);
      return { ok: true, state: s };
    }
    case "commissions": {
      if (state.pile.length === 0) return fail("There are no commissions left.");
      const s = clone(state);
      s.players[seat]!.offer = s.pile.splice(0, course(s).tuning.playOffer);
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

function commissionViews(s: GameState, player: PlayerId, ids: readonly string[], groups: Set<string>[]): CommissionView[] {
  return ids.map((id) => {
    const commission = course(s).commissions.get(id)!;
    const { from, options } = commission;
    const joined = [{ to: commission.to, value: commission.value }, ...(options ?? [])]
      .filter(({ to }) => groups.some((g) => g.has(from) && g.has(to)))
      .sort((a, b) => b.value - a.value)[0];
    const done = joined !== undefined;
    const value = twistsOf(s).reduce(
      (n, { twist, t }) => twist.commissionValue?.(t, player, commission, n, done) ?? n, joined?.value ?? commission.value);
    return { id, from, to: joined?.to ?? commission.to, value, done, ...(options && { options }) };
  });
}

function finalScores(s: GameState): FinalScore[] {
  const twists = twistsOf(s);
  const extra = twists.flatMap(({ twist, t }) => twist.final?.(t) ?? []);
  const sides = twists.map(({ twist, t }) => twist.teams?.(t)).find((sides) => sides) ?? null;
  const rows = s.players.map((p) => {
    const groups = groupsOf(s, p.id);
    const commissions = commissionViews(s, p.id, p.commissions, groups);
    return {
      player: p.id, lanes: p.lanePoints, commissions,
      commissionPoints: commissions.reduce((sum, c) => sum + (c.done ? c.value : -c.value), 0),
      longestPath: longestPath(s, p.id),
      bonuses: extra.filter((e) => e.player === p.id).map(({ label, points }) => ({ label, points })),
      team: sides?.find((side) => side.includes(p.id)) ?? null,
      done: commissions.filter((c) => c.done).length,
    };
  });
  const longest = Math.max(...rows.map((r) => r.longestPath));
  const own = rows.map((r) => {
    const pathBonus = longest > 0 && r.longestPath === longest ? course(s).tuning.pathPoints : 0;
    const bonusPoints = r.bonuses.reduce((sum, b) => sum + b.points, 0);
    return { ...r, pathBonus, total: r.lanes + r.commissionPoints + pathBonus + bonusPoints };
  });
  const over = (r: (typeof own)[number], of: "total" | "done" | "pathBonus") =>
    r.team ? own.filter((o) => r.team!.includes(o.player)).reduce((sum, o) => sum + o[of], 0) : r[of];
  const scored = own.map((r) => ({ ...r, total: over(r, "total"), done: over(r, "done"), sidePath: over(r, "pathBonus") }));
  const rank = (a: (typeof scored)[number], b: (typeof scored)[number]) =>
    b.total - a.total || b.done - a.done || b.sidePath - a.sidePath;
  const best = [...scored].sort(rank)[0]!;
  return scored.map((row) => {
    const { done: _, sidePath: __, ...shown } = row;
    return { ...shown, winner: rank(row, best) === 0 };
  });
}

function extrasFor(s: GameState, player: PlayerId): Extras {
  const parts = twistsOf(s).map(({ twist, t }) => twist.view?.(t, player) ?? {});
  return {
    status: parts.flatMap((e) => (e.status ? [e.status] : [])).join(" ") || null,
    tallies: parts.flatMap((e) => e.tallies ?? []),
    marks: parts.flatMap((e) => e.marks ?? []),
  };
}

export function viewFor(state: GameState, player: PlayerId): GameView {
  const me = state.players.find((p) => p.id === player);
  if (!me) throw new Error("No such player in this game");
  const groups = groupsOf(state, player);
  const waiting = awaited(state);
  const { lanes } = course(state).chart;
  const final = state.phase === "over" ? finalScores(state) : null;
  return {
    phase: state.phase,
    you: player, voyage: state.voyage ?? NO_VOYAGE,
    players: state.players.map((p) => ({
      id: p.id, name: p.name,
      cards: CARDS.reduce((sum, c) => sum + p.hand[c], 0),
      lanterns: p.lanterns,
      commissions: p.commissions.length,
      score: final?.find((f) => f.player === p.id)?.total ?? p.lanePoints,
      choosing: p.offer !== null || waiting.includes(p.id),
    })),
    current: state.phase === "playing" ? state.players[state.turn]!.id : null,
    tide: tideOf(state), round: state.round,
    market: [...state.market], deck: state.deck.length, commissionPile: state.pile.length,
    hand: { ...me.hand },
    commissions: commissionViews(state, player, me.commissions, groups),
    offer: me.offer && { commissions: commissionViews(state, player, me.offer, groups), min: minimumKeep(state, me.offer) },
    lit: { ...state.lit },
    lastTurns: state.lastTurns,
    legal: legalFor(state, me),
    extras: extrasFor(state, player),
    cargo: Object.fromEntries(lanes.map((l) => [l.id, cargoOf(state, l), l.cargo] as const).filter(([, now, printed]) => now !== printed).map(([id, now]) => [id, now])),
    closed: lanes.filter((l) => state.lit[l.id] === undefined && laneBlocked(state, me, l)?.forever).map((l) => l.id),
    shared: [...sharedWith(state, player)],
    log: state.log.map((entry) => ({ ...entry })),
    final,
  };
}

/** Who must act now. */
export function waitingOn(state: GameState): PlayerId[] {
  if (state.phase === "over") return [];
  const waiting = awaited(state);
  if (state.phase === "setup") return state.players.filter((p) => p.offer || waiting.includes(p.id)).map((p) => p.id);
  if (state.players[state.turn]!.offer) return [state.players[state.turn]!.id];
  if (waiting.length > 0) return waiting;
  return [state.players[state.turn]!.id];
}
