/** Sums that several add-ons need. */
import type { Chart, Commission } from "../chart.ts";
import { wayLength } from "../charting.ts";
import type { Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";

export const pairOf = (a: string, b: string) => [a, b].sort().join("|");

/** Every pair the chart already sends somebody between. */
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

const measured = new WeakMap<Chart, readonly Pair[]>();
/** Every two places that no commission of the chart joins yet, with the length of the shortest way. */
export function freshPairs(chart: Chart): readonly Pair[] {
  let pairs = measured.get(chart);
  if (!pairs) {
    const known = pairsOf(chart);
    pairs = chart.islands.flatMap((a, i) => chart.islands.slice(i + 1).flatMap((b) => {
      if (known.has(pairOf(a.id, b.id))) return [];
      const far = wayLength(chart.lanes, a.id, b.id);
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
/** The pairs the long hauls use. The grand ledger leaves them out whether or not long hauls are in play. */
export function haulPairs(chart: Chart): Pair[] {
  let picked = hauls.get(chart);
  if (!picked) {
    // Beyond 24 a commission would need nearly every lantern a player has.
    const far = freshPairs(chart).filter((p) => p.far <= 24)
      .sort((a, b) => b.far - a.far || hashOf(`${a.from}>${a.to}`) - hashOf(`${b.from}>${b.to}`));
    picked = pickPairs(far, HAULS, 2);
    hauls.set(chart, picked);
  }
  return picked;
}

type AnyTable = Pick<Table, "chart" | "groups" | "lit" | "commission" | "player">;

export const isDone = (groups: Set<string>[], c: Commission) =>
  groups.some((g) => g.has(c.from) && [c.to, ...(c.options ?? []).map((o) => o.to)].some((to) => g.has(to)));

export function completed(t: AnyTable, player: PlayerId): number {
  const groups = t.groups(player);
  return t.player(player).commissions.filter((id) => isDone(groups, t.commission(id))).length;
}

/** Lanterns the player still needs to join two places over dark lanes; Infinity if rivals have cut every way. */
export function lanternsLeft(t: AnyTable, player: PlayerId, from: string, to: string, alsoJoined: readonly [string, string][] = []): number {
  const groups = t.groups(player);
  // A group of joined places counts as one.
  const nameOf = new Map<string, string>();
  for (const [i, g] of groups.entries()) for (const id of g) nameOf.set(id, `group ${i}`);
  const spot = (id: string) => nameOf.get(id) ?? id;
  const lanes = t.chart.lanes.filter((l) => t.lit[l.id] === undefined).map((l) => ({ ...l, from: spot(l.from), to: spot(l.to) }));
  const free = alsoJoined.map(([a, b]) => ({ id: "", from: spot(a), to: spot(b), length: 0, cargo: null, shoal: false }));
  return wayLength([...lanes, ...free], spot(from), spot(to));
}

/** The scores of a race for the most of something: everyone level at the top scores, unless that is none at all. */
export function leaders(counts: readonly { player: PlayerId; count: number }[]): Set<PlayerId> {
  const most = Math.max(0, ...counts.map((c) => c.count));
  return new Set(most > 0 ? counts.filter((c) => c.count === most).map((c) => c.player) : []);
}
