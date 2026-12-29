import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
import { leaders, wantedLanes } from "./grand-ledger-kit.ts";

const BEASTS = [{ id: "gulper", name: "Old Gulper", mark: "OG" }, { id: "marrow", name: "Lady Marrow", mark: "LM" }] as const;
type BeastId = (typeof BEASTS)[number]["id"];
const beastOf = (id: BeastId) => BEASTS.find((b) => b.id === id)!;

// As published in Alvin & Dexter: 20 cards for each monster, and up to 3 cities away for each locomotive.
const CARDS = 20;
const REACH = 3;
/** Reviews give 15 for each of the two bonus cards; one gives 10. The rulebook text we read names no number. */
const MOST = 15;

interface Lair {
  /** Absent until placed at the start. */
  at: Partial<Record<BeastId, string>>;
  /** Cards gained by moving each monster. Secret, though every move is seen. */
  cards: Record<BeastId, Record<PlayerId, number>>;
  /** Whose last card for a monster still lies face up: nobody may move that monster. turns: the holder's turn ends still to come. */
  fresh: Partial<Record<BeastId, { player: PlayerId; turns: number }>>;
  /** Paid for, but not yet told where to go. */
  driving: { player: PlayerId; beast: BeastId; reach: number } | null;
  /** Who places which monster at the start. */
  opening: { player: PlayerId; beast: BeastId }[];
}
type Lairs = Table<Lair>;

const beastsAt = (t: Lairs, place: string) => BEASTS.filter((b) => t.data.at[b.id] === place);
const ready = (t: Lairs) => t.players.every((p) => !p.offer);
const cardsLeft = (t: Lairs, beast: BeastId) => CARDS - Object.values(t.data.cards[beast]).reduce((a, b) => a + b, 0);

/** Routes to cross between a place and every other one, claimed or not. */
function stepsFrom(t: Pick<Lairs, "lanesAt">, start: string): Map<string, number> {
  const steps = new Map([[start, 0]]);
  for (const here of steps.keys()) { // a Map also visits what is added on the way
    for (const l of t.lanesAt(here)) {
      const next = l.from === here ? l.to : l.from;
      if (!steps.has(next)) steps.set(next, steps.get(here)! + 1);
    }
  }
  return steps;
}

const openAt = (t: Lairs, place: string) => t.lanesAt(place).filter((l) => t.lit[l.id] === undefined);

/** What a monster at this place costs the player: tickets halved or held up. Uses only the player's own cards. */
function harm(t: Lairs, p: PlayerState, place: string, wanted: ReadonlySet<string>): number {
  const halved = p.commissions.reduce((sum, id) => {
    const c = t.commission(id);
    return c.from === place || c.to === place ? sum + c.value / 2 : sum;
  }, 0);
  return halved + 2 * openAt(t, place).filter((l) => wanted.has(l.id)).length;
}

/** Unclaimed routes there that rivals would like, going by what everyone can see. */
const nuisance = (t: Lairs, p: PlayerState, place: string) => {
  const rivals = new Set(t.lanesAt(place).map((l) => t.lit[l.id]).filter((who) => who !== undefined && who !== p.id));
  return openAt(t, place).length * 0.2 + rivals.size * 0.5;
};

function goals(t: Lairs, p: PlayerState, group: string, allowed: (place: string) => boolean): Choice[] {
  const wanted = wantedLanes(t, p.id);
  return t.chart.islands.filter((i) => allowed(i.id)).map((i): Choice => {
    const open = openAt(t, i.id).length;
    return {
      id: `to ${i.id}`, label: i.name, detail: `Closes ${open} unclaimed route${open === 1 ? "" : "s"}`, group, at: i.id, endsTurn: false,
      worth: 1 + nuisance(t, p, i.id) - harm(t, p, i.id, wanted),
    };
  }).sort((a, b) => a.label.localeCompare(b.label));
}

export const leviathans: Expansion = {
  id: "leviathans", name: "Leviathans", inspiredBy: "Alvin & Dexter",
  blurb: "Two monsters sit on the railway. Lure them away with locomotives, preferably towards your rivals.",
  rules: [
    "Once the first tickets are chosen, the player who takes the last turn places Old Gulper (OG) at any place on the map. The player before them in turn order then places Lady Marrow (LM) at any other place.",
    "Nobody can claim a route into or out of a place where a monster sits.",
    `On your turn you may move one monster, as well as your usual action. Discard 1 locomotive to move it up to ${REACH} places away, or 2 locomotives for up to ${REACH * 2}. It may follow any routes, claimed or not, and may join the other monster. You then gain one of that monster's ${CARDS} cards.`,
    "The card lies face up until the end of your next turn, and until then nobody can move that monster. After that it is hidden among your others. Once a monster's cards have run out it cannot be moved again.",
    "At the end, a ticket to or from a place where a monster sits counts for half its value, rounded down, whether you completed it or not.",
    `At the end, whoever has the most of Old Gulper's cards scores ${MOST} points, and so does whoever has the most of Lady Marrow's. If several players are level, each scores it.`,
  ],
  players: { min: 2, max: 5 },
  twist: defineTwist<Lair>({
    setup(t) {
      const first = t.players.indexOf(t.current), n = t.players.length;
      const back = (by: number) => t.players[(first - by + n) % n]!.id;
      return {
        at: {}, cards: { gulper: {}, marrow: {} }, fresh: {}, driving: null,
        opening: [{ player: back(1), beast: "gulper" }, { player: back(2), beast: "marrow" }],
      };
    },
    blocked(t, _p, lane) {
      const beast = beastsAt(t, lane.from)[0] ?? beastsAt(t, lane.to)[0];
      return beast ? { why: `${beast.name} sits at one end of that route.` } : null;
    },
    waiting(t) {
      const { opening, driving } = t.data;
      if (opening.length > 0) return ready(t) ? [opening[0]!.player] : [];
      return driving ? [driving.player] : [];
    },
    choices(t, p): Choice[] {
      const { driving, opening, at, cards, fresh } = t.data;
      if (opening.length > 0) {
        const { player, beast } = opening[0]!;
        return player === p.id && ready(t) ? goals(t, p, `Place ${beastOf(beast).name} at`, (place) => beastsAt(t, place).length === 0) : [];
      }
      if (driving) {
        if (driving.player !== p.id) return [];
        const steps = stepsFrom(t, at[driving.beast]!);
        return goals(t, p, `Move ${beastOf(driving.beast).name} to`, (place) => place !== at[driving.beast] && (steps.get(place) ?? Infinity) <= driving.reach);
      }
      // A card gained this turn has two turn ends to go: both monsters can never move in one turn.
      if (t.phase !== "playing" || t.current.id !== p.id || Object.values(fresh).some((f) => f.player === p.id && f.turns === 2)) return [];
      const wanted = wantedLanes(t, p.id);
      return BEASTS.filter((beast) => !fresh[beast.id] && cardsLeft(t, beast.id) > 0).flatMap((beast) => [1, 2].flatMap((price): Choice[] => {
        if (p.hand.moon < price) return [];
        const place = at[beast.id]!, mine = cards[beast.id][p.id] ?? 0;
        const best = Math.max(0, ...t.players.filter((q) => q !== p).map((q) => cards[beast.id][q.id] ?? 0));
        const race = mine <= best + 1 ? 2 : 0;
        return [{
          id: `${beast.id} ${price}`, label: `Move ${beast.name} for ${price} locomotive${price === 1 ? "" : "s"}`,
          detail: `Up to ${REACH * price} places from ${t.island(place).name}`, group: "Monsters", at: place, endsTurn: false,
          worth: race + harm(t, p, place, wanted) - (p.hand.moon > 2 ? 1.3 : 2.5) * price,
        }];
      }));
    },
    choose(t, p, id) {
      const { data } = t;
      if (!id.startsWith("to ")) {
        const [beast, price] = id.split(" ") as [BeastId, string];
        t.spend(p, "moon", Number(price));
        data.driving = { player: p.id, beast, reach: REACH * Number(price) };
        return;
      }
      const place = id.slice("to ".length);
      const beast = data.opening[0]?.beast ?? data.driving!.beast;
      data.at[beast] = place;
      if (data.opening.length > 0) data.opening.shift();
      else {
        data.cards[beast][p.id] = (data.cards[beast][p.id] ?? 0) + 1;
        data.fresh[beast] = { player: p.id, turns: 2 };
        data.driving = null;
      }
      t.note(p.id, `${data.fresh[beast] ? "moved" : "placed"} ${beastOf(beast).name} ${data.fresh[beast] ? "to" : "at"} ${t.island(place).name}`);
    },
    turnEnd(t, p) {
      for (const { id } of BEASTS) {
        const card = t.data.fresh[id];
        if (card?.player === p.id && --card.turns === 0) delete t.data.fresh[id];
      }
    },
    commissionValue(t, player, c, value, done) {
      // Of several destinations the best one joined counts; if none is, the first one does.
      const to = done
        ? [{ to: c.to, value: c.value }, ...(c.options ?? [])].sort((a, b) => b.value - a.value).find((o) => t.joined(player, c.from, o.to))?.to
        : c.to;
      return [c.from, to].some((place) => place !== undefined && beastsAt(t, place).length > 0) ? Math.floor(value / 2) : value;
    },
    final: (t) => BEASTS.flatMap(({ id, name }) => {
      const counts = t.players.map((p) => ({ player: p.id, count: t.data.cards[id][p.id] ?? 0 }));
      const best = leaders(counts);
      return counts.map(({ player }) => ({ player, label: name, points: best.has(player) ? MOST : 0 }));
    }),
    view(t, you) {
      const { at, cards, fresh } = t.data;
      const resting = BEASTS.flatMap(({ id, name }) => (fresh[id] ? [`${name} cannot be moved until ${fresh[id].player === you ? "you have" : `${t.player(fresh[id].player).name} has`} finished ${fresh[id].turns === 2 && t.current.id === fresh[id].player ? "the turn after this one" : "another turn"}.`] : []));
      return {
        ...(resting.length > 0 && t.phase === "playing" && { status: resting.join(" ") }),
        tallies: t.players.filter((p) => t.phase === "over" || p.id === you)
          .map((p) => ({ player: p.id, label: "monster cards", value: BEASTS.map((b) => cards[b.id][p.id] ?? 0).join(" and ") })),
        marks: BEASTS.flatMap(({ id, name, mark }) => (at[id] ? [{ at: at[id], text: mark, title: `${name} sits here: no route to or from this place can be claimed` }] : [])),
      };
    },
  }),
};
