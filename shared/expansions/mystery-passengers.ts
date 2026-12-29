import type { Chart } from "../chart.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
import { completed, isDone, leaders, shortPairs, trainsLeft } from "./grand-ledger-kit.ts";

// The published cards: one for the most cities (10), one for coast to coast (10), one that doubles a ticket of 10 or less,
// and two that fetch a ticket of your choice. A sixth, blank card is left out.
const VISITS = 10, COASTS = 10, SMALL = 10;
/** Places that count as each edge of the map: on the home map these are the ten coast cities. */
const EDGE = 5;

type Passenger = "traveller" | "magnate" | "auditor" | "scout" | "scout2";
const NAMES: Record<Passenger, string> = {
  traveller: "the Traveller", magnate: "the Magnate", auditor: "the Auditor", scout: "the Scout", scout2: "the Scout",
};
const GIFTS: Record<Passenger, string> = {
  traveller: `${VISITS} points if you visit the most places`,
  magnate: `${COASTS} points if your routes join the far west to the far east`,
  auditor: `doubles your best completed ticket worth ${SMALL} or less`,
  scout: "fetches any ticket from the pile once", scout2: "fetches any ticket from the pile once",
};
const isScout = (x: Passenger) => x === "scout" || x === "scout2";

interface Aboard {
  /** Ticket in the pile -> the passenger shuffled in beside it. Secret. */
  beside: Record<string, Passenger>;
  /** Who travels with each player. Secret until the end, except that everyone hears when somebody boards. */
  with: Record<PlayerId, Passenger[]>;
  /** The front of the pile when the turn began, to see what was drawn. */
  top: string[];
  size: number;
  /** A player whose scout is searching: first for a place, then for a ticket from there. */
  search: { player: PlayerId; from: string | null } | null;
}
type Train = Table<Aboard>;

const glance = (t: Pick<Train, "pile" | "tuning">) => ({ top: t.pile.slice(0, t.tuning.playOffer), size: t.pile.length });

const edges = new WeakMap<Chart, { west: Set<string>; east: Set<string> }>();
function edgesOf(chart: Chart) {
  let known = edges.get(chart);
  if (!known) {
    const ids = [...chart.islands].sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : 1)).map((i) => i.id);
    edges.set(chart, known = { west: new Set(ids.slice(0, EDGE)), east: new Set(ids.slice(-EDGE)) });
  }
  return known;
}
const crosses = (t: Train, player: PlayerId) => {
  const { west, east } = edgesOf(t.chart);
  return t.groups(player).some((g) => [...g].some((id) => west.has(id)) && [...g].some((id) => east.has(id)));
};
const visits = (t: Train, player: PlayerId) => new Set(t.owned(player).flatMap((l) => [l.from, l.to])).size;

/** Tickets in the pile that touch a place. */
const ticketsAt = (t: Train, place: string) => t.pile.filter((id) => {
  const c = t.commission(id);
  return [c.from, c.to, ...(c.options ?? []).map((o) => o.to)].includes(place);
});

/** Expected points from taking a ticket now. */
function worthOf(t: Train, p: PlayerState, id: string): number {
  const { from, to, value } = t.commission(id);
  const left = trainsLeft(t, p.id, from, to);
  if (left === 0) return value;
  return left > p.lanterns * 0.8 ? -value : value - 0.6 * left - (value * left) / (2 * p.lanterns);
}

const joinNames = (all: string[]) => (all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`);

export const mysteryPassengers: Expansion = {
  id: "mystery-passengers", name: "Mystery Passengers", inspiredBy: "Mystery Train",
  blurb: "Five secret passengers and four short tickets hide in the ticket pile. Draw tickets to find them.",
  rules: [
    "Four short tickets are shuffled in with the map's own. After the first tickets are dealt, five passengers are hidden in the pile. If one lies among the tickets you draw, it joins you at the end of that turn, whichever tickets you keep. Everyone hears that somebody has joined you, but only you see who.",
    `The Traveller: at the end, ${VISITS} points if your routes touch the most places. If several players are level, that still counts.`,
    `The Magnate: at the end, ${COASTS} points if your routes join one of the ${EDGE} westernmost places to one of the ${EDGE} easternmost.`,
    `The Auditor: at the end, doubles the value of your best completed ticket worth ${SMALL} points or less.`,
    "The Scout, of whom there are two: once, instead of your usual turn, look through the ticket pile and take any one ticket. The pile is then shuffled.",
  ],
  players: { min: 2, max: 5 },
  commissions: (chart) => shortPairs(chart).map(({ from, to, far }) => ({ id: `short:${from}>${to}`, from, to, value: far })),
  twist: defineTwist<Aboard>({
    setup(t) {
      const spots = t.shuffle(t.pile);
      const hidden = (Object.keys(NAMES) as Passenger[]).slice(0, spots.length);
      return {
        beside: Object.fromEntries(hidden.map((x, i) => [spots[i]!, x])),
        with: Object.fromEntries(t.players.map((p) => [p.id, []])), ...glance(t), search: null,
      };
    },
    waiting: (t) => (t.data.search ? [t.data.search.player] : []),
    choices(t, p): Choice[] {
      const { search } = t.data;
      if (search) {
        if (search.player !== p.id) return [];
        if (search.from === null) {
          return t.chart.islands.flatMap((i): Choice[] => {
            const ids = ticketsAt(t, i.id);
            if (ids.length === 0) return [];
            return [{
              id: `from ${i.id}`, label: i.name, detail: `${ids.length} ticket${ids.length === 1 ? "" : "s"}`,
              group: "Look for tickets to or from", at: i.id, endsTurn: false, worth: Math.max(...ids.map((id) => worthOf(t, p, id))),
            }];
          }).sort((a, b) => a.label.localeCompare(b.label));
        }
        return ticketsAt(t, search.from).map((id) => {
          const c = t.commission(id), left = trainsLeft(t, p.id, c.from, c.to);
          const others = (c.options ?? []).filter((o) => o.to !== c.to).map((o) => ` or ${t.island(o.to).name}`).join("");
          return {
            id: `take ${id}`, label: `${t.island(c.from).name} to ${t.island(c.to).name}${others}`,
            detail: `${c.value} points, ${left === 0 ? "already joined" : Number.isFinite(left) ? `${left} trains still to place` : "no way left to join it"}`,
            group: "Take one ticket", at: c.from === search.from ? c.to : c.from, endsTurn: false, worth: worthOf(t, p, id),
          };
        });
      }
      if (t.phase !== "playing" || t.current.id !== p.id || t.pile.length === 0 || !t.data.with[p.id]!.some(isScout)) return [];
      const unfinished = p.commissions.length - completed(t, p.id);
      return [{
        id: "scout", label: "Send the Scout for a ticket", detail: "Look through the pile and take any one ticket. Once.",
        endsTurn: true, worth: unfinished === 0 && p.lanterns >= 12 && !t.players.some((q) => q.lanterns <= 6) ? 6 : 0,
      }];
    },
    choose(t, p, id) {
      const { data } = t;
      if (id === "scout") {
        const mine = data.with[p.id]!;
        mine.splice(mine.findIndex(isScout), 1);
        data.search = { player: p.id, from: null };
        return;
      }
      if (id.startsWith("from ")) {
        data.search!.from = id.slice("from ".length);
        return;
      }
      const ticket = id.slice("take ".length);
      t.pile.splice(t.pile.indexOf(ticket), 1);
      p.commissions.push(ticket);
      const rest = t.shuffle(t.pile);
      t.pile.splice(0, t.pile.length, ...rest);
      // A passenger beside that ticket moves on to another one.
      const guest = data.beside[ticket], next = rest.find((other) => !data.beside[other]);
      delete data.beside[ticket];
      if (guest && next) data.beside[next] = guest;
      Object.assign(data, glance(t));
      data.search = null;
      t.note(p.id, "sent the Scout to fetch a ticket from the pile");
    },
    turnEnd(t, p) {
      const { data } = t;
      // Tickets are drawn from the front, and those not kept go to the back.
      const all = t.pile.length < data.size && data.size <= t.tuning.playOffer;
      const end = data.top.findIndex((id) => id === t.pile[0]);
      const drawn = all || end < 0 ? data.top : data.top.slice(0, end);
      for (const id of drawn) {
        const guest = data.beside[id];
        if (!guest) continue;
        delete data.beside[id];
        data.with[p.id]!.push(guest);
        t.note(p.id, "met a mysterious passenger, who came along");
      }
      Object.assign(data, glance(t));
    },
    final(t) {
      const most = leaders(t.players.map((p) => ({ player: p.id, count: visits(t, p.id) })));
      return t.players.flatMap((p) => {
        const mine = t.data.with[p.id]!, groups = t.groups(p.id);
        const small = p.commissions.map((id) => t.commission(id)).filter((c) => isDone(groups, c) && c.value <= SMALL).map((c) => c.value);
        const points = (mine.includes("traveller") && most.has(p.id) ? VISITS : 0)
          + (mine.includes("magnate") && crosses(t, p.id) ? COASTS : 0) + (mine.includes("auditor") ? Math.max(0, ...small) : 0);
        return [{ player: p.id, label: "Passengers", points }];
      });
    },
    view(t, you) {
      if (t.phase === "over") {
        return {
          tallies: t.players.filter((p) => t.data.with[p.id]!.length > 0).map((p) => ({
            player: p.id, label: "passengers", value: t.data.with[p.id]!.map((x) => NAMES[x].replace("the ", "")).join(", "),
          })),
        };
      }
      const mine = t.data.with[you]!;
      return {
        ...(mine.length > 0 && { status: `Travelling with you: ${joinNames(mine.map((x) => `${NAMES[x]} (${GIFTS[x]})`))}.` }),
        tallies: t.players.filter((p) => t.data.with[p.id]!.length > 0).map((p) => ({ player: p.id, label: "passengers", value: t.data.with[p.id]!.length })),
      };
    },
  }),
};
