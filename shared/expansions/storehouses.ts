import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Card, Choice, PlayerId } from "../types.ts";
import { leaders, wantedLanes } from "./grand-ledger-kit.ts";

// As published in Europa 1912: five depots each, one of them placed at the start, and 10 points for the most left unused.
const DEPOTS = 5;
const MOST = 10;

interface Yard {
  /** Cards in each player's storehouse. Secret: only their number is shown. */
  stock: Record<PlayerId, Card[]>;
  /** Depots each player still has beside the storehouse. */
  spare: Record<PlayerId, number>;
  /** Place -> whose depot stands there, for good. */
  depots: Record<string, PlayerId>;
  /** Players who still have to place their first depot, in order. */
  opening: PlayerId[];
  /** What a player is in the middle of. */
  now:
    | { player: PlayerId; doing: "placing" }
    /** A card from the deck that nobody has seen, on its way to a storehouse. */
    | { player: PlayerId; doing: "storing"; card: Card }
    /** Storehouses that may be emptied, for a depot each. */
    | { player: PlayerId; doing: "collecting"; from: PlayerId[] }
    | null;
}
type Yards = Table<Yard>;

const cards = (n: number) => `${n} card${n === 1 ? "" : "s"}`;
const whose = (t: Yards, owner: PlayerId, you: PlayerId) => (owner === you ? "your own" : `${t.player(owner).name}'s`);
const ready = (t: Yards) => t.players.every((p) => !p.offer);

/** Where a depot could go. Bots like busy places on their own way. */
function sites(t: Yards, p: PlayerState): Choice[] {
  const wanted = wantedLanes(t, p.id);
  return t.chart.islands.filter((i) => t.data.depots[i.id] === undefined).map((i) => {
    const lanes = t.lanesAt(i.id).filter((l) => t.lit[l.id] === undefined);
    return {
      id: `at ${i.id}`, label: i.name, detail: `${lanes.length} unclaimed route${lanes.length === 1 ? "" : "s"}`,
      group: "Place a depot at", at: i.id, endsTurn: false,
      worth: 1 + lanes.length / 10 + lanes.filter((l) => wanted.has(l.id)).length,
    };
  }).sort((a, b) => a.label.localeCompare(b.label));
}

export const storehouses: Expansion = {
  id: "storehouses", name: "Storehouses", inspiredBy: "Europa 1912",
  blurb: "Storehouses fill up with cards while everyone draws. Claim a route to a depot and carry them off.",
  rules: [
    `Everyone has a storehouse and ${DEPOTS} depots. Once the first tickets are chosen, everyone places one depot at a place on the map, starting with the player who takes the last turn and going backwards. The other ${DEPOTS - 1} wait beside the storehouse.`,
    "Whenever you draw train cards, one more card from the deck goes into a storehouse, yours or anyone's: you choose which, but nobody sees the card. How many cards a storehouse holds is open to all.",
    "When you claim a route to a place with a depot, you may take all the cards from the storehouse of the depot's owner, even your own. That costs one of the depots beside your storehouse, which leaves the game. If the route joins two places with depots, you may empty both storehouses for two depots.",
    "On your turn you may also place depots from beside your storehouse at places without one. This does not use your turn. A place holds one depot at most, and depots on the map never move.",
    `At the end, whoever has the most depots left beside the storehouse scores ${MOST} points. If several players are level, each scores it.`,
    "If the deck cannot be filled up again and somebody has no depots left, all storehouses are emptied into the discards.",
  ],
  players: { min: 2, max: 5 },
  twist: defineTwist<Yard>({
    setup(t) {
      const first = t.players.indexOf(t.current), n = t.players.length;
      return {
        stock: Object.fromEntries(t.players.map((p) => [p.id, []])),
        spare: Object.fromEntries(t.players.map((p) => [p.id, DEPOTS])),
        depots: {}, now: null,
        opening: t.players.map((_, i) => t.players[(first + n - 1 - i) % n]!.id),
      };
    },
    waiting(t) {
      const { opening, now } = t.data;
      if (opening.length > 0) return ready(t) ? [opening[0]!] : [];
      return now ? [now.player] : [];
    },
    choices(t, p): Choice[] {
      const { opening, now, stock, spare } = t.data;
      if (opening.length > 0) return ready(t) && opening[0] === p.id ? sites(t, p) : [];
      if (now) {
        if (now.player !== p.id) return [];
        if (now.doing === "placing") return [...sites(t, p), { id: "back", label: "Not now", group: "Or", endsTurn: false, worth: 0 }];
        if (now.doing === "storing") {
          return t.players.map((q) => ({
            id: `store ${q.id}`, label: q === p ? "Your own storehouse" : `${q.name}'s storehouse`, detail: `Holds ${cards(stock[q.id]!.length)}`,
            group: "Put the unseen card in", endsTurn: false, worth: q === p ? 2 : 1 - stock[q.id]!.length / 10,
          }));
        }
        return [
          ...now.from.map((owner) => ({
            id: `empty ${owner}`, label: `Take ${cards(stock[owner]!.length)} from ${whose(t, owner, p.id)} storehouse`,
            detail: `Costs 1 of your ${spare[p.id]} depots`, group: "You reached a depot", endsTurn: false, worth: stock[owner]!.length - 2.5,
          })),
          { id: "leave", label: "Leave the rest", group: "You reached a depot", endsTurn: false, worth: 0 },
        ];
      }
      if (t.phase !== "playing" || t.current.id !== p.id || spare[p.id] === 0) return [];
      if (Object.keys(t.data.depots).length === t.chart.islands.length) return [];
      return [{
        id: "place", label: "Place a depot", detail: `You have ${spare[p.id]} beside your storehouse`, endsTurn: false,
        // Those kept to the end win the bonus, so bots place no more than they must.
        worth: 0,
      }];
    },
    choose(t, p, id) {
      const { data } = t, [what, which = ""] = id.split(" ");
      if (what === "place") data.now = { player: p.id, doing: "placing" };
      else if (what === "back" || what === "leave") data.now = null;
      else if (what === "at") {
        data.depots[which] = p.id;
        data.spare[p.id]!--;
        if (data.opening.length > 0) data.opening.shift();
        else data.now = null;
        t.note(p.id, `placed a depot at ${t.island(which).name}`);
      } else if (what === "store" && data.now?.doing === "storing") {
        data.stock[which]!.push(data.now.card);
        data.now = null;
        if (which !== p.id) t.note(p.id, `sent a card to ${t.player(which).name}'s storehouse`);
      } else if (what === "empty" && data.now?.doing === "collecting") {
        const taken = data.stock[which]!;
        for (const card of taken) t.gain(p, card);
        data.stock[which] = [];
        data.spare[p.id]!--;
        t.note(p.id, `took ${cards(taken.length)} from ${which === p.id ? "their own" : `${t.player(which).name}'s`} storehouse`);
        const from = data.now.from.filter((owner) => owner !== which);
        data.now = from.length > 0 && data.spare[p.id]! > 0 ? { ...data.now, from } : null;
      }
    },
    drew(t, p) {
      const { data } = t, card = t.draw();
      if (card) data.now = { player: p.id, doing: "storing", card };
      else if (Object.values(data.spare).includes(0)) {
        for (const [owner, stored] of Object.entries(data.stock)) {
          for (const c of stored) t.discard(c);
          data.stock[owner] = [];
        }
        t.note(null, "The deck ran out, so all storehouses were emptied.");
      }
    },
    lit(t, p, lane) {
      const { data } = t;
      const from = [...new Set([lane.from, lane.to].flatMap((place) => data.depots[place] ?? []))].filter((owner) => data.stock[owner]!.length > 0);
      if (from.length > 0 && data.spare[p.id]! > 0) data.now = { player: p.id, doing: "collecting", from };
    },
    final(t) {
      const best = leaders(t.players.map((p) => ({ player: p.id, count: t.data.spare[p.id]! })));
      return t.players.map((p) => ({ player: p.id, label: "Unused depots", points: best.has(p.id) ? MOST : 0 }));
    },
    view: (t) => ({
      tallies: t.players.flatMap((p) => [
        { player: p.id, label: "stored", value: t.data.stock[p.id]!.length }, { player: p.id, label: "depots left", value: t.data.spare[p.id]! },
      ]),
      marks: Object.entries(t.data.depots).map(([at, owner]) => ({
        at, owner, text: `D${t.data.stock[owner]!.length}`,
        title: `Depot of ${t.player(owner).name}, whose storehouse holds ${cards(t.data.stock[owner]!.length)}`,
      })),
    }),
  }),
};
