/**
 * The rules: those of the original Ticket to Ride, with a hook wherever an expansion changes them. Names are explained in chart.ts. Pure and deterministic: all randomness comes from the RNG held in the state.
 * Actions arrive from the network, so applyAction treats them as untrusted and never throws.
 */
import { CARGOES, type Chart, type Commission, type Island, type Lane } from "./chart.ts";
import { LANE_POINTS, STANDARD, type Blocked, type Expansion, type Table, type Tuning, type Twist } from "./expansion.ts";
import { HOME } from "./catalogue.ts";
import { resolve } from "./expansions/index.ts";
import { RULES_VERSION, type GameState, type PlayerState, type Source } from "./state.ts";
import { CARD_NAMES } from "./types.ts";
import type {
  Action, Card, Choice, CommissionView, Extras, FinalScore, GameView, Legal, LogEntry, PaymentOption, PlayerId, Voyage,
} from "./types.ts";

export { RULES_VERSION, type GameState } from "./state.ts";

const CARDS_PER_CARGO = 12;
const MARKET_SIZE = 5;
/** This many face-up moons sweep the market away. */
const TOO_MANY_MOONS = 3;
const LOG_LIMIT = 40;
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

const course = (s: GameState) => courseOf(s.voyage);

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
    get data() { return s.twists[id]; },
    set data(value) { s.twists[id] = value; },
    chart: c.chart, tuning: c.tuning,
    get phase() { return s.phase; },
    get players() { return s.players; },
    get current() { return s.players[s.turn]!; },
    get round() { return s.round; },
    get reshuffled() { return s.reshuffled; },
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
    s.reshuffled = true;
  }
  return s.deck.pop();
}

function spend(s: GameState, p: PlayerState, card: Card, count: number): void {
  if (count > p.hand[card]) throw new Error(`${p.id} does not hold ${count} ${card}`);
  p.hand[card] -= count;
  for (let i = 0; i < count; i++) s.discards.push(card);
}

/** Fills the market. Three face-up moons send all five cards to the discards, unless too few others are left to help. */
function refillMarket(s: GameState): void {
  for (let swept = false; ; swept = true) {
    while (s.market.length < MARKET_SIZE) {
      const card = draw(s);
      if (!card) break;
      s.market.push(card);
    }
    const moons = s.market.filter((c) => c === "moon").length;
    const others = [...s.market, ...s.deck, ...s.discards].filter((c) => c !== "moon").length;
    if (!course(s).tuning.moonSweep || moons < TOO_MANY_MOONS || others <= MARKET_SIZE - TOO_MANY_MOONS) return;
    s.discards.push(...s.market);
    s.market = [];
    if (!swept) record(s, { kind: "swept" }); // once is enough, however often it takes
  }
}

// ---- Lanes ----

const sharedWith = (s: GameState, player: PlayerId) => new Set(twistsOf(s).flatMap(({ twist, t }) => twist.shared?.(t, player) ?? []));

function groupsOf(s: GameState, player: PlayerId): Set<string>[] {
  const shared = sharedWith(s, player);
  const { chart } = course(s);
  const deadEnds = new Set(chart.islands.filter((i) => i.deadEnd).map((i) => i.id));
  const meets = (group: Set<string>, island: string) => group.has(island) && !deadEnds.has(island);
  let groups: Set<string>[] = [];
  for (const lane of chart.lanes) {
    if (s.lit[lane.id] !== player && !(shared.has(lane.id) && s.lit[lane.id] !== undefined)) continue;
    const merged = new Set([lane.from, lane.to]);
    groups = groups.filter((g) => {
      if (!meets(g, lane.from) && !meets(g, lane.to)) return true;
      for (const island of g) merged.add(island);
      return false;
    });
    groups.push(merged);
  }
  return groups;
}

/** Lanterns on the player's longest continuous path. It may pass an island again, but never a lane. */
function longestPath(s: GameState, player: PlayerId): number {
  const { chart } = course(s);
  // Every lane into a dead end stops at a place of its own there.
  const deadEnds = new Set(chart.islands.filter((i) => i.deadEnd).map((i) => i.id));
  const stop = (island: string, lane: Lane) => (deadEnds.has(island) ? `${island} ${lane.id}` : island);
  const at = new Map<string, Lane[]>();
  for (const lane of chart.lanes) {
    if (s.lit[lane.id] !== player) continue;
    for (const island of [lane.from, lane.to]) at.set(stop(island, lane), [...(at.get(stop(island, lane)) ?? []), lane]);
  }
  const mine = (place: string) => at.get(place)!;
  const left = new Set(chart.lanes.filter((l) => s.lit[l.id] === player));
  let best = 0;
  while (left.size > 0) {
    // One connected group at a time.
    const group = new Set<Lane>(), islands = new Set<string>();
    const first = left.values().next().value!;
    const queue = [stop(first.from, first)];
    for (const island of queue) {
      if (islands.has(island)) continue;
      islands.add(island);
      for (const lane of mine(island)) {
        group.add(lane);
        left.delete(lane);
        queue.push(stop(lane.from, lane), stop(lane.to, lane));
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
        onward(stop(lane.from, lane) === island ? stop(lane.to, lane) : stop(lane.from, lane), length + lane.length, unused - lane.length);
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
  if (s.lit[lane.id] !== undefined) return { why: "That route is already claimed.", forever: true };
  const twin = course(s).twins.get(lane.id);
  const twinOwner = twin === undefined ? undefined : s.lit[twin];
  if (twinOwner === p.id) return { why: "You already own the route beside that one.", forever: true };
  if (twinOwner !== undefined && s.players.length < course(s).tuning.twinSeats) {
    return { why: `With fewer than ${course(s).tuning.twinSeats} players only one route of a double can be claimed.`, forever: true };
  }
  for (const { twist, t } of twistsOf(s)) {
    const blocked = twist.blocked?.(t, p, lane);
    if (blocked) return blocked;
  }
  if (p.lanterns < lanternsFor(s, p, lane)) return { why: "You do not have enough trains for that route.", forever: true };
  return null;
}

const pointsFor = (s: GameState, p: PlayerState, lane: Lane, payment: PaymentOption): number =>
  twistsOf(s).reduce((n, { twist, t }) => twist.points?.(t, p, lane, payment, n) ?? n, LANE_POINTS[lane.length]!);

function cargoOf(s: GameState, lane: Lane) {
  for (const { twist, t } of twistsOf(s)) {
    const cargo = twist.cargo?.(t, lane);
    if (cargo !== undefined) return cargo;
  }
  return lane.cargo;
}

function paymentsFor(s: GameState, p: PlayerState, lane: Lane): PaymentOption[] {
  const cost = lane.length;
  const options: PaymentOption[] = [];
  const wanted = cargoOf(s, lane);
  for (const cargo of wanted ? [wanted] : CARGOES) {
    const maxCargo = Math.min(p.hand[cargo], cost);
    for (let cargoCount = maxCargo; cargoCount > 0; cargoCount--) {
      const moonCount = cost - cargoCount;
      if (moonCount <= p.hand.moon) options.push({ cargo, cargoCount, moonCount });
    }
  }
  if (p.hand.moon >= cost) options.push({ cargo: "moon", cargoCount: 0, moonCount: cost });
  const trains = lanternsFor(s, p, lane), plain = LANE_POINTS[lane.length]!;
  const altered = twistsOf(s)
    .reduce((ways, { twist, t }) => twist.payments?.(t, p, lane, ways) ?? ways, options);
  // Expansion payment rules can emit the same option through multiple valid paths.
  const unique = [...new Map(altered.map((o) => [JSON.stringify(o), o])).values()];
  return unique
    .filter((o) => (o.cargo === "moon" ? o.cargoCount + o.moonCount <= p.hand.moon : o.cargoCount <= p.hand[o.cargo] && o.moonCount <= p.hand.moon))
    .map((o) => {
      const points = pointsFor(s, p, lane, o);
      return { ...o, ...(trains !== lane.length && { trains }), ...(points !== plain && { points }) };
    });
}

const noLegal = (): Legal => ({ take: [], blind: false, light: {}, commissions: false, pass: false, choices: [], must: false });

/** Players whom an expansion is waiting for. */
const awaited = (s: GameState): PlayerId[] =>
  s.phase === "over" ? [] : [...new Set(twistsOf(s).flatMap(({ twist, t }) => twist.waiting?.(t) ?? []))];

/** Choices with the expansion that offers them; ids are made unique across expansions. */
function choicesFor(s: GameState, p: PlayerState): (Choice & { run: (on: GameState) => void })[] {
  const waiting = awaited(s).length > 0;
  // Actions come from the network: whoever is not waited for has a choice only on their own turn.
  if (!waiting && (s.phase !== "playing" || s.players[s.turn]!.id !== p.id)) return [];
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
  legal.take = CARDS.filter((c) => s.market.includes(c) && !(s.drawn && c === "moon" && !course(s).tuning.moonPlain));
  legal.blind = s.deck.length + s.discards.length > 0;
  legal.choices = offered().filter((c) => !s.drawn || c.draws);
  if (s.drawn) return legal;
  legal.commissions = s.pile.length > 0;
  for (const lane of course(s).chart.lanes) {
    if (laneBlocked(s, p, lane)) continue;
    const options = paymentsFor(s, p, lane);
    if (options.length > 0) legal.light[lane.id] = options;
  }
  legal.pass = !legal.blind && !legal.commissions && legal.take.length === 0 && Object.keys(legal.light).length === 0
    && !legal.choices.some((c) => c.endsTurn);
  return legal;
}

// ---- Turn flow ----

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
  s.drawn = null;
  for (const { twist, t } of twistsOf(s)) twist.turnEnd?.(t, p);
  refillMarket(s);
  const low = [p, ...s.players].find((q) => q.lanterns <= course(s).tuning.endLanterns);
  if (s.lastTurns !== null) s.lastTurns--;
  else if (low && !twistsOf(s).some(({ twist, t }) => twist.delaysEnd?.(t))) {
    // Everyone gets one more turn, this player last.
    s.lastTurns = s.players.length;
    record(s, { kind: "lastTurns", player: low.id });
  }
  if (s.lastTurns === 0 || s.passes >= s.players.length) {
    s.phase = "over";
    return;
  }
  s.turn = (s.turn + 1) % s.players.length;
  if (s.turn === s.first) s.round++;
}

// ---- Actions ----

const fail = (error: string): Result => ({ ok: false, error });

function keep(state: GameState, seat: number, chosen: unknown): Result {
  const offer = state.players[seat]!.offer;
  if (!offer) return fail("You have no tickets to choose from.");
  if (!Array.isArray(chosen) || chosen.length > offer.length) return fail("Choose from the tickets you were offered.");
  const ids: unknown[] = Array.from(chosen);
  if (!ids.every((id): id is string => typeof id === "string" && offer.includes(id)) || new Set(ids).size !== ids.length) {
    return fail("Choose from the tickets you were offered.");
  }
  const min = minimumKeep(state, offer);
  if (ids.length < min) return fail(`Keep at least ${min} ticket${min === 1 ? "" : "s"}.`);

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

function light(state: GameState, seat: number, laneId: unknown, cargo: unknown, variant: unknown, cargoCount: unknown, moonCount: unknown): Result {
  const lane = typeof laneId === "string" ? course(state).lanes.get(laneId) : undefined;
  if (!lane) return fail("There is no such route.");
  const blocked = laneBlocked(state, state.players[seat]!, lane);
  if (blocked) return fail(blocked.why);
  if (!CARDS.includes(cargo as Card)) return fail("There is no such colour.");
  const wanted = cargoOf(state, lane);
  const explicitCounts = cargoCount !== undefined || moonCount !== undefined;
  const payment = paymentsFor(state, state.players[seat]!, lane).find((o) => o.cargo === cargo && o.with === variant
    && (!explicitCounts || (o.cargoCount === cargoCount && o.moonCount === moonCount)));
  if (!payment) {
    return fail(wanted && cargo !== "moon" && cargo !== wanted ? `That route takes ${CARD_NAMES[wanted]} cards.` : "You do not have the cards to pay for that route that way.");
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
  const points = pointsFor(s, p, lane, payment);
  spend(s, p, payment.cargo, payment.cargoCount);
  spend(s, p, "moon", payment.moonCount);
  p.lanterns -= lanterns;
  s.lit[lane.id] = p.id;
  p.lanePoints += points;
  record(s, { kind: "lit", player: p.id, lane: lane.id, points });
  for (const { twist, t } of twists) twist.lit?.(t, p, lane, payment);
  refillMarket(s); // after the deck has run dry, spent cards can fill gaps
  finishTurn(s);
  return { ok: true, state: s };
}

/** One of the turn's two draws is made. Ends the turn after the second, after a face-up moon, or when nothing is left to draw. */
function countDraw(s: GameState, p: PlayerState, from: Source, whole: boolean): void {
  refillMarket(s);
  s.passes = 0;
  const sources = s.drawn ? [s.drawn, from] : [from];
  s.drawn = from;
  const next = legalFor(s, p);
  if (sources.length < 2 && !whole && (next.take.length > 0 || next.blind || next.choices.length > 0)) return;
  s.drawn = null;
  for (const { twist, t } of twistsOf(s)) twist.drew?.(t, p, sources);
  finishTurn(s);
}

/** Draws one card: a face-up one, or the top of the deck if wanted is null. */
function drawCard(state: GameState, seat: number, wanted: unknown): Result {
  const { moonPlain } = course(state).tuning;
  const chosen = CARDS.find((c) => c === wanted);
  if (wanted === null) {
    if (state.deck.length + state.discards.length === 0) return fail("There are no cards left to draw.");
  } else {
    if (!chosen || !state.market.includes(chosen)) return fail("That card is not face up.");
    if (state.drawn && chosen === "moon" && !moonPlain) return fail("A face-up locomotive cannot be your second card.");
  }
  const s = clone(state);
  const p = s.players[seat]!;
  if (chosen) {
    // The next card fills the gap, so the others stay put.
    const next = draw(s);
    s.market.splice(s.market.indexOf(chosen), 1, ...(next ? [next] : []));
  }
  p.hand[chosen ?? draw(s)!]++;
  record(s, chosen ? { kind: "took", player: p.id, card: chosen } : { kind: "blind", player: p.id });
  countDraw(s, p, chosen ? "market" : "deck", chosen === "moon" && !moonPlain);
  return { ok: true, state: s };
}

function choose(state: GameState, seat: number, id: unknown): Result {
  const choice = choicesFor(state, state.players[seat]!).find((c) => c.id === id);
  if (!choice) return fail("That is not one of your choices now.");
  const waited = awaited(state).length > 0;
  if (state.drawn && !waited && !choice.draws) return fail("Draw your second card first.");
  const s = clone(state);
  choice.run(s);
  if (choice.draws && !waited) {
    countDraw(s, s.players[seat]!, "other", false);
    return { ok: true, state: s };
  }
  if (s.phase === "setup") finishSetup(s);
  else if (awaited(s).length > 0) s.owed = s.owed || (!waited && choice.endsTurn);
  else if (s.owed || (!waited && choice.endsTurn)) {
    s.owed = false;
    s.passes = 0;
    endTurn(s);
  }
  return { ok: true, state: s };
}

function clone(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}

// ---- Interface ----

/** seed may be any safe integer; using all 53 bits makes the deck order impractical to guess. */
export function createGame(players: { id: PlayerId; name: string }[], seed: number, voyage: Voyage = NO_VOYAGE): GameState {
  const { tuning, twists, commissions } = courseOf(voyage);
  if (players.length < 2 || players.length > 5) throw new Error("Railway Express needs 2 to 5 players");
  if (new Set(players.map((p) => p.id)).size !== players.length) throw new Error("Player ids must be unique");
  const s: GameState = {
    version: RULES_VERSION, phase: "setup", voyage, twists: {}, owed: false,
    rng: [seed | 0, Math.floor(seed / 2 ** 32) | 0, 0x1a27e4, 1],
    players: players.map(({ id, name }) => ({
      id, name,
      hand: { plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0, moon: 0 },
      lanterns: tuning.lanterns, commissions: [], offer: null, lanePoints: 0,
    })),
    first: 0, turn: 0, round: 1,
    deck: [], discards: [], market: [], pile: [], reshuffled: false,
    lit: {}, drawn: null, lastTurns: null, passes: 0, log: [], logCount: 0,
  };
  for (let i = 0; i < 12; i++) random(s); // mix the seed in
  s.first = s.turn = Math.floor(random(s) * players.length);
  s.deck = shuffle(s, CARDS.flatMap((c) => Array<Card>(c === "moon" ? tuning.moonCards : CARDS_PER_CARGO).fill(c)));
  s.pile = shuffle(s, [...commissions.keys()]);
  for (const p of s.players) {
    for (let i = 0; i < tuning.startingCards; i++) p.hand[draw(s)!]++;
    if (tuning.setupOffer > 0) p.offer = s.pile.splice(0, tuning.setupOffer);
  }
  refillMarket(s);
  for (const { id, twist } of twists) s.twists[id] = twist.setup?.(tableFor(s, id) as Table<undefined>) ?? null;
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
  if (p.offer) return fail("Choose your tickets first.");
  if (move.type === "choose") return choose(state, seat, move.id);
  if (awaited(state).length > 0) return fail(awaited(state).includes(player) ? "Make your choice first." : "Others are still choosing.");
  if (state.phase === "setup") return fail("Others are still choosing their tickets.");
  if (state.turn !== seat) return fail("It is not your turn.");

  if (state.drawn && move.type !== "take" && move.type !== "blind") return fail("Draw your second card first.");

  switch (move.type) {
    case "take": return move.card === null ? fail("That card is not face up.") : drawCard(state, seat, move.card);
    case "blind": return drawCard(state, seat, null);
    case "light": return light(state, seat, move.lane, move.cargo, move.with, move.cargoCount, move.moonCount);
    case "commissions": {
      if (state.pile.length === 0) return fail("There are no tickets left.");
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
    you: player, voyage: state.voyage,
    players: state.players.map((p) => ({
      id: p.id, name: p.name,
      cards: CARDS.reduce((sum, c) => sum + p.hand[c], 0),
      lanterns: p.lanterns,
      commissions: p.commissions.length,
      score: final?.find((f) => f.player === p.id)?.total ?? p.lanePoints,
      choosing: p.offer !== null || waiting.includes(p.id),
    })),
    current: state.phase === "playing" ? state.players[state.turn]!.id : null,
    round: state.round, drawn: state.drawn !== null,
    market: [...state.market], deck: state.deck.length + state.discards.length, commissionPile: state.pile.length,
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
