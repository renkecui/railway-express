/** Builds a chart from short notation, so that charts read like lists of places and lanes. */
import { CARGOES, type Cargo, type Chart, type Commission, type Island, type Lane } from "./chart.ts";

export interface Draft {
  /** id: "Name @ x,y" then optional words: "port" for a landmark, "end" for a dead end, anything else is a tag. The canvas is 1000 x 650. */
  places: Record<string, string>;
  /**
   * "from to length cargo", then optional tags. Cargo "open" is any one cargo.
   * Naming the same two places twice makes twin lanes.
   */
  lanes: string[];
  /** "from to": scores the length of the shortest way. "from to 12": scores 12. */
  trips: string[];
}

export function chartFrom({ places, lanes, trips }: Draft): Chart {
  const islands = Object.entries(places).map(([id, text]): Island => {
    const m = /^(.+?) @ (\d+),(\d+)((?: \S+)*)$/.exec(text);
    if (!m) throw new Error(`Cannot read place ${id}: ${text}`);
    const words = m[4]!.split(" ").filter(Boolean);
    const tags = words.filter((w) => w !== "port" && w !== "end");
    return { id, name: m[1]!, x: Number(m[2]), y: Number(m[3]), ...(words.includes("port") && { port: true as const }), ...(words.includes("end") && { deadEnd: true as const }), ...(tags.length > 0 && { tags }) };
  });
  const known = new Set(islands.map((i) => i.id));
  const pair = (a: string, b: string) => [a, b].sort().join("|");
  const read = lanes.map((text) => {
    const [from = "", to = "", length, cargo = "", ...tags] = text.split(" ");
    if (!known.has(from) || !known.has(to) || from === to) throw new Error(`Unknown place in lane: ${text}`);
    if (!/^[1-6]$/.test(length ?? "")) throw new Error(`Bad length in lane: ${text}`);
    if (cargo !== "open" && !CARGOES.includes(cargo as Cargo)) throw new Error(`Unknown cargo in lane: ${text}`);
    return { from, to, length: Number(length), cargo: cargo === "open" ? null : cargo as Cargo, ...(tags.length > 0 && { tags }) };
  });
  const built = read.map((lane, i): Lane => {
    const twins = read.filter((o) => pair(o.from, o.to) === pair(lane.from, lane.to));
    if (twins.length > 2) throw new Error(`More than two lanes from ${lane.from} to ${lane.to}`);
    if (twins.length === 1) return { id: `${lane.from}-${lane.to}`, ...lane };
    const second = read.indexOf(twins[1]!) === i;
    const { from, to } = twins[0]!; // both sides are measured in the same direction
    if (twins[0]!.length !== twins[1]!.length) throw new Error(`Twin lanes from ${from} to ${to} differ in length`);
    return { id: `${from}-${to}${second ? "-2" : ""}`, ...lane, from, to, side: second ? 1 : -1 };
  });
  const ends = new Set(islands.filter((i) => i.deadEnd).map((i) => i.id));
  const commissions = trips.map((text): Commission => {
    const [from = "", to = "", value] = text.split(" ");
    if (!known.has(from) || !known.has(to)) throw new Error(`Unknown place in trip: ${text}`);
    return { id: `${from}>${to}`, from, to, value: value ? Number(value) : wayLength(built, from, to, ends) };
  });
  return { islands, lanes: built, commissions };
}

/** Total length of the shortest way between two islands, not running through any of `ends`; Infinity if there is none. */
export function wayLength(lanes: readonly Lane[], from: string, to: string, ends: ReadonlySet<string> = new Set()): number {
  const far = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length > 0) {
    queue.sort((a, b) => far.get(a)! - far.get(b)!);
    const here = queue.shift()!;
    if (here === to) return far.get(here)!;
    if (here !== from && ends.has(here)) continue;
    for (const l of lanes) {
      if (l.from !== here && l.to !== here) continue;
      const next = l.from === here ? l.to : l.from;
      const d = far.get(here)! + l.length;
      if (d < (far.get(next) ?? Infinity)) { far.set(next, d); queue.push(next); }
    }
  }
  return Infinity;
}
