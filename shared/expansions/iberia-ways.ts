/** Finding a way across the open routes, for honest estimates of what a ticket will cost. */
import type { Lane } from "../chart.ts";
import type { Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";

/** The dark lanes on the player's cheapest way between two places; empty if joined already, null if there is no way left. */
export function cheapestWay(t: Pick<Table, "island" | "lanesAt" | "lit">, player: PlayerId, from: string, to: string): Lane[] | null {
  const far = new Map([[from, 0]]);
  const via = new Map<string, { back: string; lane: Lane }>();
  const settled = new Set<string>();
  for (;;) {
    let here: string | undefined;
    for (const [place, d] of far) if (!settled.has(place) && (here === undefined || d < far.get(here)!)) here = place;
    if (here === undefined) return null;
    if (here === to) break;
    settled.add(here);
    if (here !== from && t.island(here).deadEnd) continue;
    for (const lane of t.lanesAt(here)) {
      const owner = t.lit[lane.id];
      if (owner !== undefined && owner !== player) continue;
      const next = lane.from === here ? lane.to : lane.from;
      const d = far.get(here)! + (owner === player ? 0 : lane.length);
      if (d < (far.get(next) ?? Infinity)) { far.set(next, d); via.set(next, { back: here, lane }); }
    }
  }
  const way: Lane[] = [];
  for (let at = to; at !== from;) {
    const step = via.get(at)!;
    if (t.lit[step.lane.id] === undefined) way.push(step.lane);
    at = step.back;
  }
  return way;
}

export const lengthOf = (way: readonly Lane[]) => way.reduce((sum, l) => sum + l.length, 0);
