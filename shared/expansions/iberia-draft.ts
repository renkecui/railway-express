/** Drafting commissions, for the charts that deal them that way: pick one in secret, pass the rest on, return some at the end. */
import type { Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
import { cheapestWay, lengthOf } from "./iberia-ways.ts";

/** JSON, kept in an expansion's data while a draft goes on. */
export interface Drafting {
  packets: Record<PlayerId, string[]>;
  /** Picks stay here, unseen, until everyone has made theirs. */
  picks: Record<PlayerId, string | null>;
  drafted: Record<PlayerId, string[]>;
  toLeft: boolean;
  keep: number;
  /** All picked: these players still have commissions to return. Null before that. */
  returning: PlayerId[] | null;
}

type AnyTable = Table<unknown>;

export function startDraft(t: Pick<AnyTable, "players">, pile: string[], size: number, keep: number, toLeft: boolean): Drafting {
  const each = <T>(make: () => T) => Object.fromEntries(t.players.map((p) => [p.id, make()]));
  return { packets: each(() => pile.splice(0, size)), picks: each(() => null), drafted: each(() => []), toLeft, keep, returning: null };
}

export const draftWaiting = (d: Drafting): PlayerId[] => d.returning ?? Object.keys(d.picks).filter((id) => d.picks[id] === null);

/** Everyone has picked. The last card of each packet is no choice at all. */
function passOn(t: AnyTable, d: Drafting): void {
  const ids = t.players.map((p) => p.id);
  for (const id of ids) {
    const pick = d.picks[id]!;
    d.drafted[id]!.push(pick);
    d.packets[id] = d.packets[id]!.filter((c) => c !== pick);
    d.picks[id] = null;
  }
  const packets = ids.map((id) => d.packets[id]!);
  ids.forEach((id, seat) => { d.packets[id] = packets[(seat + (d.toLeft ? ids.length - 1 : 1)) % ids.length]!; });
  if (packets[0]!.length > 1) return;
  for (const id of ids) d.drafted[id]!.push(...d.packets[id]!.splice(0));
  d.returning = ids;
}

/** Returned commissions are added to `rest`. True when the draft is over. */
export function draftChoose(t: AnyTable, p: PlayerState, d: Drafting, id: string, rest: string[]): boolean {
  const commission = id.slice(id.indexOf("-") + 1);
  if (!d.returning) {
    d.picks[p.id] = commission;
    if (Object.values(d.picks).every((pick) => pick !== null)) passOn(t, d);
    return false;
  }
  d.drafted[p.id] = d.drafted[p.id]!.filter((c) => c !== commission);
  rest.push(commission);
  if (d.drafted[p.id]!.length > d.keep) return false;
  p.commissions.push(...d.drafted[p.id]!);
  t.note(p.id, `kept ${d.keep} commissions`);
  d.returning = d.returning.filter((who) => who !== p.id);
  return d.returning.length === 0;
}

export function tripName(t: AnyTable, id: string): string {
  const c = t.commission(id);
  return `${t.island(c.from).name} to ${[c.to, ...(c.options ?? []).map((o) => o.to)].map((to) => t.island(to).name).join(" or ")}`;
}

/** What a commission is likely to bring this player from here, given others they also want. */
function estimate(t: AnyTable, p: PlayerState, id: string, others: readonly string[]): number {
  const { from, to, value } = t.commission(id);
  const way = cheapestWay(t, p.id, from, to);
  if (!way) return -value;
  const wanted = others.map((other) => t.commission(other));
  const busy = wanted.reduce((sum, c) => sum + 0.6 * lengthOf(cheapestWay(t, p.id, c.from, c.to) ?? []), 0);
  const cost = lengthOf(way);
  // Commissions that lie close together share lanes.
  const ends = [t.island(from), t.island(to)];
  const near = Math.min(200, ...wanted.flatMap((c) => [t.island(c.from), t.island(c.to)]).flatMap((a) => ends.map((b) => Math.hypot(a.x - b.x, a.y - b.y))));
  return (busy + cost <= p.lanterns * 0.85 ? value - 0.5 * cost : -value) - near / 60;
}

export function draftChoices(t: AnyTable, p: PlayerState, d: Drafting): Choice[] {
  if (!draftWaiting(d).includes(p.id)) return [];
  const mine = d.drafted[p.id]!;
  const offer = (id: string) => ({ detail: `Worth ${t.commission(id).value} points`, at: t.commission(id).from, endsTurn: false });
  if (!d.returning) {
    const group = `Pick one, then pass the rest to the ${d.toLeft ? "left" : "right"}`;
    return d.packets[p.id]!.map((id) => ({ id: `pick-${id}`, label: tripName(t, id), group, ...offer(id), worth: estimate(t, p, id, [...p.commissions, ...mine]) }));
  }
  const group = `Return ${mine.length - d.keep} of the commissions you drafted`;
  return mine.map((id) => ({
    id: `return-${id}`, label: `Return ${tripName(t, id)}`, group, ...offer(id),
    worth: -estimate(t, p, id, [...p.commissions, ...mine.filter((c) => c !== id)]),
  }));
}

/** For the player's own eyes. */
export function draftStatus(t: AnyTable, d: Drafting, you: PlayerId): string {
  if (d.returning && !d.returning.includes(you)) return "The others are still returning commissions.";
  const mine = [...d.drafted[you]!, ...(d.picks[you] ? [d.picks[you]] : [])];
  return `You have drafted ${mine.length > 0 ? mine.map((id) => tripName(t, id)).join(", ") : "nothing yet"}.`;
}
