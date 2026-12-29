/** Route finding, ferries and the bonus for the most completed tickets, shared by the United Kingdom, Pennsylvania and France charts. */
import type { Commission, Lane } from "../chart.ts";
import type { Table } from "../expansion.ts";
import type { PaymentOption, PlayerId } from "../types.ts";

/** The cheapest set of lanes joining two places; cost is Infinity for a lane that cannot be used, 0 for one already owned. */
export function cheapestWay(t: Table<unknown>, from: string, to: string, cost: (lane: Lane) => number): { lanes: Lane[]; cost: number } | null {
  const far = new Map([[from, 0]]);
  const via = new Map<string, Lane>();
  const settled = new Set<string>();
  for (;;) {
    let here: string | undefined;
    for (const [place, d] of far) if (!settled.has(place) && (here === undefined || d < far.get(here)!)) here = place;
    if (here === undefined) return null;
    if (here === to) break;
    settled.add(here);
    for (const lane of t.lanesAt(here)) {
      const next = lane.from === here ? lane.to : lane.from;
      const d = far.get(here)! + cost(lane);
      if (d < (far.get(next) ?? Infinity)) { far.set(next, d); via.set(next, lane); }
    }
  }
  const lanes: Lane[] = [];
  for (let at = to; at !== from;) {
    const lane = via.get(at)!;
    lanes.push(lane);
    at = lane.from === at ? lane.to : lane.from;
  }
  return { lanes, cost: far.get(to)! };
}

export const twinOf = (t: Table<unknown>, lane: Lane): Lane | undefined =>
  lane.side && t.lanesAt(lane.from).find((l) => l.id !== lane.id && l.from === lane.from && l.to === lane.to);

/** Dark, and not shut by what has happened to the lane beside it. */
export function stillFree(t: Table<unknown>, player: PlayerId, lane: Lane): boolean {
  if (t.lit[lane.id] !== undefined) return false;
  const twin = twinOf(t, lane);
  const owner = twin && t.lit[twin.id];
  return owner === undefined || (owner !== player && t.players.length >= t.tuning.twinSeats);
}

export const isJoined = (t: Table<unknown>, player: PlayerId, c: Commission): boolean =>
  [c, ...(c.options ?? [])].some(({ to }) => t.joined(player, c.from, to));

export const joinedCount = (t: Table<unknown>, player: PlayerId): number =>
  t.player(player).commissions.filter((id) => isJoined(t, player, t.commission(id))).length;

/** 15 points for whoever completed the most tickets; everyone tied for it scores. */
export function mostJoined(t: Table<unknown>): { player: PlayerId; label: string; points: number }[] {
  const counts = t.players.map((p) => joinedCount(t, p.id));
  const best = Math.max(...counts);
  return t.players.map((p, i) => ({ player: p.id, label: "Most tickets", points: best > 0 && counts[i] === best ? 15 : 0 }));
}

/** One of a ferry's cards must be a locomotive. */
export const ferryPayments = (options: readonly PaymentOption[]): PaymentOption[] =>
  options.map((o) => (o.moonCount > 0 ? o : { ...o, cargoCount: o.cargoCount - 1, moonCount: 1 })).filter((o) => o.cargo === "moon" || o.cargoCount > 0);
