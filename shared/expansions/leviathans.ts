import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
import { leaders } from "./grand-ledger-kit.ts";

const BEASTS = [{ id: "gulper", name: "Old Gulper", mark: "OG" }, { id: "marrow", name: "Lady Marrow", mark: "LM" }] as const;
type BeastId = (typeof BEASTS)[number]["id"];

/** The published bonus for the most cards of each monster in Alvin & Dexter. */
const MOST = 15;
const REACH = 3;
const OFFERED = 10;

interface Deep {
  at: Record<BeastId, string>;
  tokens: Record<BeastId, Record<PlayerId, number>>;
  /** Already moved one this turn. */
  moved: boolean;
  /** Paid for, but not yet told where to go. */
  driving: { player: PlayerId; beast: BeastId; reach: number } | null;
}
type Waters = Table<Deep>;

const beastAt = (t: Waters, place: string) => BEASTS.find((b) => t.data.at[b.id] === place);

/** Lanes to cross between a place and every other one, lit or not. */
function stepsFrom(t: Pick<Waters, "lanesAt">, start: string): Map<string, number> {
  const steps = new Map([[start, 0]]);
  for (const here of steps.keys()) { // a Map also visits what is added on the way
    for (const l of t.lanesAt(here)) {
      const next = l.from === here ? l.to : l.from;
      if (!steps.has(next)) steps.set(next, steps.get(here)! + 1);
    }
  }
  return steps;
}

const darkAt = (t: Waters, place: string) => t.lanesAt(place).filter((l) => t.lit[l.id] === undefined).length;

/** What a beast at this place costs the player: commissions halved or held up. Uses only the player's own cards. */
function harm(t: Waters, p: PlayerState, place: string): number {
  return p.commissions.reduce((sum, id) => {
    const c = t.commission(id);
    return c.from === place || c.to === place ? sum + c.value / 2 : sum;
  }, 0);
}

/** Dark lanes there that rivals would like to light, going by what everyone can see. */
const nuisance = (t: Waters, p: PlayerState, place: string) => {
  const rivals = new Set(t.lanesAt(place).map((l) => t.lit[l.id]).filter((who) => who !== undefined && who !== p.id));
  return darkAt(t, place) * 0.2 + rivals.size * 0.5;
};

function goals(t: Waters, p: PlayerState, beast: BeastId, reach: number): Choice[] {
  const steps = stepsFrom(t, t.data.at[beast]);
  return t.chart.islands
    .filter((i) => !i.port && !beastAt(t, i.id) && (steps.get(i.id) ?? Infinity) <= reach)
    .map((i): Choice => {
      const dark = darkAt(t, i.id);
      return {
        id: `to ${i.id}`, label: i.name, detail: `Closes ${dark} dark lane${dark === 1 ? "" : "s"}`, at: i.id, endsTurn: false,
        worth: 1 + nuisance(t, p, i.id) - harm(t, p, i.id),
      };
    });
}

export const leviathans: Expansion = {
  id: "leviathans", name: "Leviathans", inspiredBy: "Alvin & Dexter",
  blurb: "Two monsters lie across the lanes. Lure them away with moonlight, preferably towards your rivals.",
  rules: [
    "Old Gulper (OG) and Lady Marrow (LM) each lie at a place on the chart, never at one with a landmark and never both at the same one. No lane that ends where a monster lies can be lit.",
    `Once on each of your turns you may move one monster, besides your usual action. Pay 1 moonlight to move it up to ${REACH} lanes away, or 2 moonlight for up to ${REACH * 2}. It crosses lit and dark lanes alike. You are offered at most ${OFFERED} places: those in reach with the most dark lanes. You then gain one of that monster's tokens.`,
    "At the end, a completed commission with an end where a monster lies scores half its value, rounded up. One that is not completed costs its full value.",
    `At the end, whoever has the most of Old Gulper's tokens scores ${MOST} points, and so does whoever has the most of Lady Marrow's. If several players are level, each scores it.`,
  ],
  players: { min: 2, max: 5 },
  twist: defineTwist<Deep>({
    setup(t) {
      const homes = t.shuffle(t.chart.islands.filter((i) => !i.port && t.lanesAt(i.id).length >= 3).map((i) => i.id));
      const first = homes[0]!;
      const steps = stepsFrom(t, first);
      const second = homes.slice(1).find((id) => (steps.get(id) ?? 0) >= 4) ?? homes[1]!;
      return { at: { gulper: first, marrow: second }, tokens: { gulper: {}, marrow: {} }, moved: false, driving: null };
    },
    blocked(t, _p, lane) {
      const beast = beastAt(t, lane.from) ?? beastAt(t, lane.to);
      return beast ? { why: `${beast.name} lies across that lane.` } : null;
    },
    waiting: (t) => (t.data.driving ? [t.data.driving.player] : []),
    choices(t, p): Choice[] {
      const { driving, moved, tokens, at } = t.data;
      if (driving) {
        if (driving.player !== p.id) return [];
        const { name } = BEASTS.find((b) => b.id === driving.beast)!;
        return goals(t, p, driving.beast, driving.reach)
          .sort((a, b) => darkAt(t, b.at!) - darkAt(t, a.at!) || (a.id < b.id ? -1 : 1)).slice(0, OFFERED)
          .map((c) => ({ ...c, group: `Move ${name} to` }));
      }
      if (t.phase !== "playing" || t.current.id !== p.id || moved) return [];
      return BEASTS.flatMap((beast) => [1, 2].flatMap((price): Choice[] => {
        if (p.hand.moon < price || goals(t, p, beast.id, REACH * price).length === 0) return [];
        const mine = tokens[beast.id][p.id] ?? 0;
        const best = Math.max(0, ...t.players.filter((q) => q !== p).map((q) => tokens[beast.id][q.id] ?? 0));
        const race = mine <= best + 1 ? 2 : 0;
        return [{
          id: `${beast.id} ${price}`, label: `Move ${beast.name} for ${price} moonlight`, detail: `Up to ${REACH * price} lanes from ${t.island(at[beast.id]).name}`,
          group: "Monsters", at: at[beast.id], endsTurn: false,
          worth: race + harm(t, p, at[beast.id]) - (p.hand.moon > 2 ? 1.3 : 2.5) * price,
        }];
      }));
    },
    choose(t, p, id) {
      if (!t.data.driving) {
        const [beast, price] = id.split(" ") as [BeastId, string];
        t.spend(p, "moon", Number(price));
        t.data.moved = true;
        t.data.driving = { player: p.id, beast, reach: REACH * Number(price) };
        return;
      }
      const { beast } = t.data.driving;
      const place = id.slice("to ".length);
      t.data.at[beast] = place;
      t.data.tokens[beast][p.id] = (t.data.tokens[beast][p.id] ?? 0) + 1;
      t.data.driving = null;
      t.note(p.id, `moved ${BEASTS.find((b) => b.id === beast)!.name} to ${t.island(place).name}`);
    },
    turnEnd(t) { t.data.moved = false; },
    commissionValue(t, player, c, value, done) {
      if (!done) return value;
      // Of several destinations the best one joined is the one that counts.
      const to = [{ to: c.to, value: c.value }, ...(c.options ?? [])].sort((a, b) => b.value - a.value).find((o) => t.joined(player, c.from, o.to))?.to;
      return beastAt(t, c.from) || (to !== undefined && beastAt(t, to)) ? Math.ceil(value / 2) : value;
    },
    final: (t) => BEASTS.flatMap(({ id, name }) => {
      const counts = t.players.map((p) => ({ player: p.id, count: t.data.tokens[id][p.id] ?? 0 }));
      const best = leaders(counts);
      return counts.map(({ player }) => ({ player, label: name, points: best.has(player) ? MOST : 0 }));
    }),
    view: (t) => ({
      tallies: t.players.map((p) => ({ player: p.id, label: "monster tokens", value: BEASTS.map((b) => t.data.tokens[b.id][p.id] ?? 0).join(" and ") })),
      marks: BEASTS.map(({ id, name, mark }) => ({ at: t.data.at[id], text: mark, title: `${name} lies here: no lane that ends here can be lit` })),
    }),
  }),
};
