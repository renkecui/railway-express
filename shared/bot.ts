/** A computer player. It sees exactly what a human in its seat would see. */
import { CARGOES, LANE_POINTS } from "./chart.ts";
import type { Cargo, Chart, Lane } from "./chart.ts";
import { STANDARD } from "./expansion.ts";
import { chartExpansion, chartOf } from "./expansions/index.ts";
import type { Action, Card, Choice, CommissionView, GameView, PaymentOption } from "./types.ts";

/** A lane costs about one extra lantern of effort: it uses up a turn. */
const TURN_EFFORT = 0.6;

/** Points a choice must promise before it is worth a whole turn. */
const CHOICE_WORTH = 4;

interface Waters { lanes: readonly Lane[]; at: Map<string, Lane[]>; deadEnds: Set<string> }
const charted = new WeakMap<Chart, Waters>();

function waters(view: GameView): Waters {
  const chart = chartOf(view.voyage);
  let known = charted.get(chart);
  if (!known) {
    known = {
      lanes: chart.lanes,
      at: new Map(chart.islands.map((i) => [i.id, chart.lanes.filter((l) => l.from === i.id || l.to === i.id)])),
      deadEnds: new Set(chart.islands.filter((i) => i.deadEnd).map((i) => i.id)),
    };
    charted.set(chart, known);
  }
  return known;
}

const cargoOf = (view: GameView, lane: Lane) => (lane.id in view.cargo ? view.cargo[lane.id]! : lane.cargo);
const mine = (view: GameView, lane: Lane) => view.lit[lane.id] === view.you || (view.lit[lane.id] !== undefined && view.shared.includes(lane.id));

interface Plan { goals: CommissionView[]; lanes: Lane[]; lanterns: number }

const isTwin = (a: Lane, b: Lane) =>
  a.id !== b.id && ((a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from));

/** Could I ever light this lane? Ignores cards and lanterns. */
function open(view: GameView, lane: Lane): boolean {
  return !view.lit[lane.id] && !view.closed.includes(lane.id);
}

/** Cheapest set of new lanes joining two islands, given lanes that are already mine or planned. */
function route(from: string, to: string, usable: ReadonlySet<Lane>, free: ReadonlySet<Lane>, view: GameView): Lane[] | null {
  const best = new Map<string, number>([[from, 0]]);
  const via = new Map<string, Lane>();
  const settled = new Set<string>();
  for (;;) {
    let here: string | undefined;
    let cost = Infinity;
    for (const [island, c] of best) if (!settled.has(island) && c < cost) { here = island; cost = c; }
    if (here === undefined) return null;
    if (here === to) break;
    settled.add(here);
    if (here !== from && waters(view).deadEnds.has(here)) continue;
    for (const lane of waters(view).at.get(here)!) {
      if (!usable.has(lane) && !free.has(lane)) continue;
      const next = lane.from === here ? lane.to : lane.from;
      const total = cost + (free.has(lane) ? 0 : effort(lane, view));
      if (total < (best.get(next) ?? Infinity)) { best.set(next, total); via.set(next, lane); }
    }
  }
  const lanes: Lane[] = [];
  for (let at = to; at !== from;) {
    const lane = via.get(at)!;
    if (!free.has(lane)) lanes.push(lane);
    at = lane.from === at ? lane.to : lane.from;
  }
  return lanes;
}

function effort(lane: Lane, view: GameView): number {
  const cargo = cargoOf(view, lane);
  const held = cargo ? view.hand[cargo] : Math.max(...CARGOES.map((c) => view.hand[c]));
  return lane.length + TURN_EFFORT - 0.15 * Math.min(held, lane.length) - 0.1 * LANE_POINTS[lane.length]!;
}

/** Routes the goals one after another, best value for lanterns first, dropping those that no longer fit. */
function planFor(view: GameView, wanted: readonly CommissionView[], lanterns: number): Plan {
  const usable = new Set(waters(view).lanes.filter((l) => open(view, l)));
  const free = new Set(waters(view).lanes.filter((l) => mine(view, l)));
  const plan: Plan = { goals: [], lanes: [], lanterns: 0 };
  let left = [...wanted];
  while (left.length > 0) {
    let pick: { goal: CommissionView; lanes: Lane[]; cost: number; worth: number } | null = null;
    for (const goal of left) {
      const lanes = route(goal.from, goal.to, usable, free, view);
      if (!lanes) continue;
      const cost = lanes.reduce((sum, l) => sum + l.length, 0);
      const worth = goal.value / (cost + 1);
      if (plan.lanterns + cost <= lanterns && (!pick || worth > pick.worth)) pick = { goal, lanes, cost, worth };
    }
    if (!pick) break;
    const { goal, lanes, cost } = pick;
    plan.goals.push(goal);
    plan.lanterns += cost;
    for (const lane of lanes) {
      plan.lanes.push(lane);
      free.add(lane);
      for (const other of usable) if (isTwin(other, lane)) usable.delete(other);
    }
    left = left.filter((c) => c !== goal);
  }
  return plan;
}

const me = (view: GameView) => view.players.find((p) => p.id === view.you)!;

/** Lanterns I can expect to place before somebody ends the game. */
function reach(view: GameView): number {
  const mine = me(view).lanterns;
  if (view.lastTurns !== null) return Math.min(mine, 5);
  const rival = Math.min(...view.players.filter((p) => p.id !== view.you).map((p) => p.lanterns));
  return Math.min(mine, rival + 4);
}

function chooseCommissions(view: GameView, offer: CommissionView[], min: number): Action {
  const pending = view.commissions.filter((c) => !c.done);
  const lanterns = reach(view) * 0.9;
  let best: string[] = [];
  let bestScore = -Infinity;
  for (let mask = 1; mask < 1 << offer.length; mask++) {
    const kept = offer.filter((_, i) => mask & (1 << i));
    if (kept.length < min) continue;
    const plan = planFor(view, [...pending, ...kept.filter((c) => !c.done)], lanterns);
    let score = -0.55 * plan.lanterns;
    for (const c of [...pending, ...kept]) score += c.done || plan.goals.includes(c) ? c.value : -c.value;
    // Every extra goal is another chance to be cut off.
    score -= 1.5 * kept.filter((c) => !c.done).length;
    if (score > bestScore) { bestScore = score; best = kept.map((c) => c.id); }
  }
  return { type: "keep", commissions: best };
}

const joins = (view: GameView, extra: Lane, c: CommissionView): boolean => {
  const held = new Set(waters(view).lanes.filter((l) => l === extra || mine(view, l)));
  return route(c.from, c.to, new Set(), held, view) !== null;
};

/** Points this lane earns straight away, counting commissions it completes. */
function gain(view: GameView, lane: Lane): number {
  const finished = view.commissions.filter((c) => !c.done && joins(view, lane, c));
  return LANE_POINTS[lane.length]! + finished.reduce((sum, c) => sum + 2 * c.value, 0);
}

interface Lighting { lane: Lane; pay: PaymentOption; score: number }

/** The best lane I can pay for among the candidates. Spare cargo is cheap; moonlight and cargo the plan needs are not. */
function bestLighting(view: GameView, lanes: readonly Lane[], need: Record<Cargo, number>): Lighting | null {
  let best: Lighting | null = null;
  for (const lane of lanes) {
    for (const pay of view.legal.light[lane.id] ?? []) {
      let price = 1.2 * pay.moonCount - (pay.worth ?? 0);
      if (pay.cargo !== "moon" && pay.cargo !== cargoOf(view, lane) && need[pay.cargo] > 0) price += 0.8 * pay.cargoCount;
      const score = gain(view, lane) - price;
      if (!best || score > best.score) best = { lane, pay, score };
    }
  }
  return best;
}

/** Cards the plan still wants, by cargo. Open-water lanes ask for whatever I hold most of. */
function needs(view: GameView, lanes: readonly Lane[]): Record<Cargo, number> {
  const need: Record<Cargo, number> = { plum: 0, pearl: 0, azure: 0, amber: 0, copper: 0, jet: 0, coral: 0, kelp: 0 };
  for (const lane of lanes) { const cargo = cargoOf(view, lane); if (cargo) need[cargo] += lane.length; }
  for (const lane of lanes) {
    if (cargoOf(view, lane)) continue;
    const spare = (c: Cargo) => view.hand[c] + 0.5 * view.market.filter((m) => m === c).length - need[c];
    const cargo = CARGOES.reduce((a, b) => (spare(b) > spare(a) ? b : a));
    need[cargo] += lane.length;
  }
  return need;
}

/** The best single draw towards what the plan still wants. */
function gather(view: GameView, need: Record<Cargo, number>): Action | null {
  const missing = (c: Cargo) => Math.max(0, need[c] - view.hand[c]);
  const cardWorth = (c: Cargo) => (missing(c) > 0 ? 1 + 0.05 * missing(c) : 0.3);
  const { moonCards, moonWorth, moonPlain } = { ...STANDARD, ...chartExpansion(view.voyage.chart)?.tuning };
  // What an unseen card is worth on average; there are 12 of each colour.
  const unseen = (moonCards * moonWorth + CARGOES.reduce((sum, c) => sum + 12 * cardWorth(c), 0)) / (moonCards + 12 * CARGOES.length);
  let best: Action | null = view.legal.blind ? { type: "blind" } : null;
  let bestScore = view.legal.blind ? unseen : -Infinity;
  for (const card of view.legal.take) {
    // A face-up moon usually uses up the second draw too.
    const score = card !== "moon" ? cardWorth(card) : moonPlain ? moonWorth : moonWorth - unseen;
    if (score > bestScore) { best = { type: "take", card }; bestScore = score; }
  }
  return best;
}

export function chooseAction(view: GameView): Action {
  if (view.offer) return chooseCommissions(view, view.offer.commissions, view.offer.min);

  const chosen = view.legal.choices.reduce<Choice | null>((a, b) => (a && a.worth >= b.worth ? a : b), null);
  if (chosen && (view.legal.must || chosen.worth >= (!chosen.endsTurn ? 0.01 : view.drawn ? CHOICE_WORTH / 2 : CHOICE_WORTH))) return { type: "choose", id: chosen.id };

  const lanterns = reach(view);
  const plan = planFor(view, view.commissions.filter((c) => !c.done), lanterns);
  const need = needs(view, plan.lanes);
  if (view.drawn) return gather(view, need) ?? (chosen ? { type: "choose", id: chosen.id } : { type: "blind" });
  const affordable = waters(view).lanes.filter((l) => view.legal.light[l.id]);
  const light = ({ lane, pay }: Lighting): Action => ({
    type: "light", lane: lane.id, cargo: pay.cargo, cargoCount: pay.cargoCount, moonCount: pay.moonCount,
    ...(pay.with !== undefined && { with: pay.with }),
  });

  // Nothing is worth saving for a turn that will not come.
  const ending = view.lastTurns !== null;
  const anything = bestLighting(view, affordable, need);
  if (ending && anything) return light(anything);

  const planned = bestLighting(view, plan.lanes, need);
  if (planned) return light(planned);

  const cards = Object.values(view.hand).reduce((a, b) => a + b, 0);
  if (plan.lanes.length === 0) {
    if (view.legal.commissions && !ending && lanterns >= 12) return { type: "commissions" };
    // Free to score: long lanes pay best per card, so wait for one unless the end is near.
    const worthwhile = affordable.filter((l) => l.length >= 4 || gain(view, l) >= 6 || lanterns <= 8 || cards >= 10);
    const lighting = bestLighting(view, worthwhile, need);
    if (lighting) return light(lighting);
    // Build on the cargo I hold most of.
    const target = waters(view).lanes.filter((l) => open(view, l) && l.length <= me(view).lanterns)
      .map((lane) => ({ lane, score: gain(view, lane) - 1.5 * Math.max(0, lane.length - (cargoOf(view, lane) ? view.hand[cargoOf(view, lane)!] : Math.max(...CARGOES.map((c) => view.hand[c])))) }))
      .sort((a, b) => b.score - a.score)[0];
    if (target) Object.assign(need, needs(view, [target.lane]));
  } else if (cards >= 16 && anything) {
    return light(anything);
  }

  const gathering = gather(view, need);
  if (gathering) return gathering;
  if (anything) return light(anything);
  if (view.legal.commissions) return { type: "commissions" };
  const last = view.legal.choices.find((c) => c.endsTurn);
  return !view.legal.pass && last ? { type: "choose", id: last.id } : { type: "pass" };
}
