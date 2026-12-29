import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Card, Choice, PlayerId } from "../types.ts";
import { leaders } from "./grand-ledger-kit.ts";

// Unverified: the published number of depots, and the points for depots built and depots kept.
const DEPOTS = 3;
const MOST = 10;
const KEPT = 2;
/** So that storehouses cannot swallow the deck. */
const FULL = 6;
const SITES = 8;

interface Quay {
  /** By owner. The cards are secret: only their number is shown. */
  houses: Record<PlayerId, { at: string; cards: Card[]; /** Who has already emptied it. */ depots: PlayerId[] }>;
}
type Yard = Table<Quay>;

const built = (t: Yard, player: PlayerId) => Object.values(t.data.houses).filter((h) => h.depots.includes(player)).length;
const cards = (n: number) => `${n} card${n === 1 ? "" : "s"}`;

/** The busiest free places the player's own lanes touch. */
function sites(t: Yard, p: PlayerState): string[] {
  const taken = new Set(Object.values(t.data.houses).map((h) => h.at));
  return [...new Set(t.owned(p.id).flatMap((l) => [l.from, l.to]))].filter((id) => !taken.has(id))
    .sort((a, b) => t.lanesAt(b).length - t.lanesAt(a).length || (a < b ? -1 : 1)).slice(0, SITES);
}

export const storehouses: Expansion = {
  id: "storehouses", name: "Storehouses", inspiredBy: "Europa 1912",
  blurb: "Build a storehouse, watch it fill with cargo, and place depots to carry the cargo off.",
  rules: [
    `Everyone has one storehouse and ${DEPOTS} depots. On your turn you may build your storehouse at a place one of your own lanes touches and that has no storehouse yet. You are offered the ${SITES} such places with the most lanes. This does not use your turn.`,
    `Whenever a player draws blind, one more card from the deck goes face down into a storehouse: the drawer's own if it is built, otherwise the next player's in turn order. On the chart, S3 marks a storehouse with 3 cards. Storehouses that hold ${FULL} cards are full and passed over.`,
    "On your turn, if one of your own lanes touches a place with a storehouse, whoever built it, you may place a depot there and take all its cards into your hand. This does not use your turn. You can do it once at each storehouse, and the depot stays there.",
    `At the end, whoever has placed the most depots scores ${MOST} points; if several players are level, each scores it. Every depot you did not place scores ${KEPT} points.`,
  ],
  players: { min: 2, max: 5 },
  twist: defineTwist<Quay>({
    setup: () => ({ houses: {} }),
    drew(t, p, from) {
      if (from !== "deck") return;
      const seat = t.players.indexOf(p);
      const order = t.players.map((_, i) => t.players[(seat + i) % t.players.length]!.id);
      const owner = order.find((id) => t.data.houses[id] && t.data.houses[id].cards.length < FULL);
      const card = owner === undefined ? undefined : t.draw();
      if (card) t.data.houses[owner!]!.cards.push(card);
    },
    choices(t, p): Choice[] {
      if (t.phase !== "playing" || t.current.id !== p.id) return [];
      const touched = new Set(t.owned(p.id).flatMap((l) => [l.from, l.to]));
      const empty: Choice[] = built(t, p.id) >= DEPOTS ? [] : Object.entries(t.data.houses)
        .filter(([, h]) => h.cards.length > 0 && touched.has(h.at) && !h.depots.includes(p.id))
        .map(([owner, h]) => ({
          id: `empty ${owner}`, label: `Place a depot at ${t.island(h.at).name}`, detail: `Take the ${cards(h.cards.length)} stored there`,
          group: "Depots", at: h.at, endsTurn: false,
          // About a point a card, and a step towards the most depots, for a depot worth its points unplaced.
          worth: h.cards.length + 1.5 - KEPT - 2,
        }));
      const build: Choice[] = t.data.houses[p.id] ? [] : sites(t, p).map((at) => ({
        id: `build ${at}`, label: `Build at ${t.island(at).name}`, group: "Build your storehouse", at, endsTurn: false,
        worth: 0.5 + t.lanesAt(at).length / 10,
      }));
      return [...empty, ...build];
    },
    choose(t, p, id) {
      const [what, which] = [id.slice(0, id.indexOf(" ")), id.slice(id.indexOf(" ") + 1)];
      if (what === "build") {
        t.data.houses[p.id] = { at: which, cards: [], depots: [] };
        t.note(p.id, `built a storehouse at ${t.island(which).name}`);
        return;
      }
      const house = t.data.houses[which]!;
      for (const card of house.cards) t.gain(p, card);
      t.note(p.id, `placed a depot at ${t.island(house.at).name} and took ${cards(house.cards.length)}`);
      house.cards = [];
      house.depots.push(p.id);
    },
    final(t) {
      const counts = t.players.map((p) => ({ player: p.id, count: built(t, p.id) }));
      const best = leaders(counts);
      return counts.flatMap(({ player, count }) => [
        { player, label: "Most depots", points: best.has(player) ? MOST : 0 },
        { player, label: "Depots kept", points: KEPT * (DEPOTS - count) },
      ]);
    },
    view: (t) => ({
      tallies: t.players.map((p) => ({ player: p.id, label: "depots left", value: DEPOTS - built(t, p.id) })),
      marks: Object.entries(t.data.houses).map(([owner, h]) => ({
        at: h.at, text: `S${h.cards.length}`, owner,
        title: `Storehouse of ${t.player(owner).name} with ${cards(h.cards.length)}. Depots: ${h.depots.map((id) => t.player(id).name).join(", ") || "none"}`,
      })),
    }),
  }),
};
