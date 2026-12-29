/** Sums that several add-ons need. */
import type { Chart, Commission, Lane } from "../chart.ts";
import { wayLength } from "../charting.ts";
import type { Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";

export const pairOf = (a: string, b: string) => [a, b].sort().join("|");

/** Every pair the chart already has a ticket for. */
export const pairsOf = (chart: Chart) =>
  new Set(chart.commissions.flatMap((c) => [c.to, ...(c.options ?? []).map((o) => o.to)].map((to) => pairOf(c.from, to))));

/** A fixed number for a text, spread evenly from 0 up to but not including 1. */
export function hashOf(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

export interface Pair { from: string; to: string; far: number }

const deadEnds = (chart: Chart) => new Set(chart.islands.filter((i) => i.deadEnd).map((i) => i.id));

const measured = new WeakMap<Chart, readonly Pair[]>();
/** Every two places that no ticket of the chart joins yet, with the length of the shortest way. */
export function freshPairs(chart: Chart): readonly Pair[] {
  let pairs = measured.get(chart);
  if (!pairs) {
    const known = pairsOf(chart), ends = deadEnds(chart);
    pairs = chart.islands.flatMap((a, i) => chart.islands.slice(i + 1).flatMap((b) => {
      if (known.has(pairOf(a.id, b.id))) return [];
      const far = wayLength(chart.lanes, a.id, b.id, ends);
      return Number.isFinite(far) ? [{ from: a.id, to: b.id, far }] : [];
    }));
    measured.set(chart, pairs);
  }
  return pairs;
}

/** Takes pairs in the order given, using no place more than `most` times. */
export function pickPairs(pairs: readonly Pair[], count: number, most: number): Pair[] {
  const used = new Map<string, number>();
  const times = (id: string) => used.get(id) ?? 0;
  const out: Pair[] = [];
  for (const p of pairs) {
    if (out.length === count) break;
    if (times(p.from) >= most || times(p.to) >= most) continue;
    out.push(p);
    for (const id of [p.from, p.to]) used.set(id, times(id) + 1);
  }
  return out;
}

const HAULS = 7;
const hauls = new WeakMap<Chart, Pair[]>();
/** The pairs the long hauls use. Other add-ons leave them out whether or not long hauls are in play. */
export function haulPairs(chart: Chart): Pair[] {
  let picked = hauls.get(chart);
  if (!picked) {
    // Beyond 24 a ticket would need most of the trains a player has.
    const far = freshPairs(chart).filter((p) => p.far <= 24)
      .sort((a, b) => b.far - a.far || hashOf(`${a.from}>${a.to}`) - hashOf(`${b.from}>${b.to}`));
    picked = pickPairs(far, HAULS, 2);
    hauls.set(chart, picked);
  }
  return picked;
}

const SHORT = 4;
/** The pairs of the four short tickets that come with the passengers. */
export function shortPairs(chart: Chart): Pair[] {
  const near = freshPairs(chart).filter((p) => p.far >= 3 && p.far <= 7);
  return pickPairs(mixed(near), SHORT, 1);
}

/** The same pairs in an order that is fixed but follows no pattern. */
export const mixed = (pairs: readonly Pair[]) =>
  pairs.map((p) => ({ p, at: hashOf(`${p.from}>${p.to}`) })).sort((a, b) => a.at - b.at).map(({ p }) => p);

type AnyTable = Pick<Table, "chart" | "groups" | "lit" | "commission" | "player" | "players" | "tuning">;

export const isDone = (groups: Set<string>[], c: Commission) =>
  groups.some((g) => g.has(c.from) && [c.to, ...(c.options ?? []).map((o) => o.to)].some((to) => g.has(to)));

export function completed(t: AnyTable, player: PlayerId): number {
  const groups = t.groups(player);
  return t.player(player).commissions.filter((id) => isDone(groups, t.commission(id))).length;
}

export interface Way { cost: number; lanes: Lane[] }

/** Works out ways for one player on the table as it is now. The cost of a way counts only the unclaimed lanes on it. */
export function wayfinder(t: AnyTable, player: PlayerId, costOf: (lane: Lane) => number = (l) => l.length) {
  const groups = t.groups(player), ends = deadEnds(t.chart);
  const pairs = new Map<string, Lane[]>();
  for (const l of t.chart.lanes) pairs.set(pairOf(l.from, l.to), [...(pairs.get(pairOf(l.from, l.to)) ?? []), l]);
  const closed = (l: Lane) => t.lit[l.id] !== undefined
    || (t.players.length < t.tuning.twinSeats && pairs.get(pairOf(l.from, l.to))!.some((o) => t.lit[o.id] !== undefined));
  const at = new Map<string, Lane[]>();
  for (const l of t.chart.lanes) if (!closed(l)) for (const end of [l.from, l.to]) at.set(end, [...(at.get(end) ?? []), l]);

  /** The cheapest way, or null if rivals have cut every one. */
  return (from: string, to: string): Way | null => {
    const far = new Map([[from, 0]]), via = new Map<string, { from: string; lane?: Lane }>(), settled = new Set<string>();
    for (;;) {
      let here: string | undefined;
      for (const [place, cost] of far) if (!settled.has(place) && (here === undefined || cost < far.get(here)!)) here = place;
      if (here === undefined) return null;
      if (here === to) break;
      settled.add(here);
      if (here !== from && ends.has(here)) continue;
      const step = (next: string, cost: number, lane?: Lane) => {
        if (cost >= (far.get(next) ?? Infinity)) return;
        far.set(next, cost);
        via.set(next, { from: here!, ...(lane && { lane }) });
      };
      for (const g of groups) if (g.has(here)) for (const next of g) step(next, far.get(here)!);
      for (const l of at.get(here) ?? []) step(l.from === here ? l.to : l.from, far.get(here)! + costOf(l), l);
    }
    const lanes: Lane[] = [];
    for (let place = to; place !== from;) {
      const last = via.get(place)!;
      if (last.lane) lanes.push(last.lane);
      place = last.from;
    }
    return { cost: far.get(to)!, lanes };
  };
}

/** Trains the player still needs to join two places over unclaimed lanes; Infinity if rivals have cut every way. */
export const trainsLeft = (t: AnyTable, player: PlayerId, from: string, to: string): number =>
  wayfinder(t, player)(from, to)?.cost ?? Infinity;

/** The unclaimed lanes on the cheapest ways to the tickets a player can still complete. */
export function wantedLanes(t: AnyTable, player: PlayerId, costOf?: (lane: Lane) => number): Set<string> {
  const find = wayfinder(t, player, costOf), { commissions, lanterns } = t.player(player);
  return new Set(commissions.flatMap((id) => {
    const { from, to } = t.commission(id), way = find(from, to);
    return way && way.lanes.reduce((sum, l) => sum + l.length, 0) <= lanterns ? way.lanes.map((l) => l.id) : [];
  }));
}

/** The scores of a race for the most of something: everyone level at the top scores, unless that is none at all. */
export function leaders(counts: readonly { player: PlayerId; count: number }[]): Set<PlayerId> {
  const most = Math.max(0, ...counts.map((c) => c.count));
  return new Set(most > 0 ? counts.filter((c) => c.count === most).map((c) => c.player) : []);
}
