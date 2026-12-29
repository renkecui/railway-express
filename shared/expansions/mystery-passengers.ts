import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
import { completed, lanternsLeft, leaders } from "./grand-ledger-kit.ts";

interface Aboard {
  /** The passenger each player carries: secret until the end. */
  carries: Record<PlayerId, string>;
  /** Players who have already had their passenger's advice. */
  advised: PlayerId[];
  /** A player looking through commissions now, and what they see. Secret. */
  looking: { player: PlayerId; ids: string[] } | null;
}
type Boat = Table<Aboard>;

interface Passenger { id: string; name: string; goal: string; points: number; wins: (t: Boat, player: PlayerId) => boolean }

/** A race that everyone level at the top wins, but nobody with nothing. */
const most = (count: (t: Boat, player: PlayerId) => number) => (t: Boat, player: PlayerId) =>
  leaders(t.players.map((p) => ({ player: p.id, count: count(t, p.id) }))).has(player);

// Unverified: the published passengers and their bonuses. These goals are our own and the points follow the 5 to 10 we were given.
const PASSENGERS: readonly Passenger[] = [
  { id: "clerk", name: "the Shipping Clerk", goal: "complete the most commissions", points: 10, wins: most(completed) },
  { id: "lamplighter", name: "the Lamplighter", goal: "have the fewest lanterns left", points: 6,
    wins: (t, player) => t.player(player).lanterns === Math.min(...t.players.map((p) => p.lanterns)) },
  { id: "traveller", name: "the Traveller", goal: "touch the most places with your lanes", points: 8,
    wins: most((t, player) => new Set(t.owned(player).flatMap((l) => [l.from, l.to])).size) },
  { id: "engineer", name: "the Engineer", goal: "own the longest single lane", points: 5,
    wins: most((t, player) => Math.max(0, ...t.owned(player).map((l) => l.length))) },
  { id: "carrier", name: "the Letter Carrier", goal: "own the most lanes", points: 8, wins: most((t, player) => t.owned(player).length) },
  { id: "quartermaster", name: "the Quartermaster", goal: "hold the most cards at the end", points: 5,
    wins: most((t, player) => Object.values(t.player(player).hand).reduce((a, b) => a + b, 0)) },
  { id: "banker", name: "the Banker", goal: "score the most points for lanes", points: 7, wins: most((t, player) => t.player(player).lanePoints) },
  { id: "hermit", name: "the Hermit", goal: "complete every commission you hold, and at least two", points: 6,
    wins: (t, player) => { const held = t.player(player).commissions.length; return held >= 2 && completed(t, player) === held; } },
];
const passengerOf = (t: Boat, player: PlayerId) => PASSENGERS.find((x) => x.id === t.data.carries[player])!;
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

const LOOK = 5;

/** Expected points from taking a commission now. */
function worthOf(t: Boat, p: PlayerState, id: string): number {
  const { from, to, value } = t.commission(id);
  const left = lanternsLeft(t, p.id, from, to);
  if (left === 0) return value;
  return left > p.lanterns * 0.8 ? -value : value - 0.6 * left - (value * left) / (2 * p.lanterns);
}

export const mysteryPassengers: Expansion = {
  id: "mystery-passengers", name: "Mystery Passengers", inspiredBy: "Mystery Train",
  blurb: "Each player carries a secret passenger who pays well for the right kind of voyage and gives advice once.",
  rules: [
    "At the start everyone is dealt one passenger, no two alike. Only you see yours, until the end of the game.",
    `If your passenger's wish comes true at the end, you score: ${PASSENGERS.map((x) => `${capital(x.name)}, ${x.points} points if you ${x.goal}`).join("; ")}. Where several players are level for the most or the fewest, a wish still counts as met. Having none of a thing never counts as the most.`,
    `Once in the game, on your turn, you may ask your passenger for advice: look at the top ${LOOK} commissions, take exactly one and put the others under the pile. This does not use your turn.`,
  ],
  players: { min: 2, max: 5 },
  twist: defineTwist<Aboard>({
    setup(t) {
      const dealt = t.shuffle(PASSENGERS);
      return { carries: Object.fromEntries(t.players.map((p, i) => [p.id, dealt[i]!.id])), advised: [], looking: null };
    },
    waiting: (t) => (t.data.looking ? [t.data.looking.player] : []),
    choices(t, p): Choice[] {
      const { looking, advised } = t.data;
      if (looking) {
        if (looking.player !== p.id) return [];
        return looking.ids.map((id) => {
          const c = t.commission(id);
          const others = (c.options ?? []).filter((o) => o.to !== c.to).map((o) => ` or ${t.island(o.to).name}`).join("");
          const left = lanternsLeft(t, p.id, c.from, c.to);
          return {
            id, label: `${t.island(c.from).name} to ${t.island(c.to).name}${others}`,
            detail: `${c.value} points, ${left === 0 ? "already joined" : Number.isFinite(left) ? `${left} lanterns still to place` : "no way left to join it"}`,
            group: "Take one commission", at: c.from, endsTurn: false, worth: worthOf(t, p, id),
          };
        });
      }
      if (t.phase !== "playing" || t.current.id !== p.id || advised.includes(p.id) || t.pile.length === 0) return [];
      const unfinished = p.commissions.length - completed(t, p.id);
      return [{
        id: "advice", label: "Ask your passenger for advice", detail: `Look at the top ${Math.min(LOOK, t.pile.length)} commissions and take one. Once in the game.`,
        endsTurn: false, worth: unfinished <= 1 && p.lanterns >= 14 ? 3 : -1,
      }];
    },
    choose(t, p, id) {
      if (id === "advice") {
        t.data.advised.push(p.id);
        t.data.looking = { player: p.id, ids: t.pile.splice(0, LOOK) };
        return;
      }
      const { ids } = t.data.looking!;
      p.commissions.push(id);
      t.pile.push(...ids.filter((other) => other !== id));
      t.data.looking = null;
      t.note(p.id, `took a commission on a passenger's advice`);
    },
    final: (t) => t.players.map((p) => {
      const x = passengerOf(t, p.id);
      return { player: p.id, label: "Passenger", points: x.wins(t, p.id) ? x.points : 0 };
    }),
    view(t, you) {
      const name = (player: PlayerId) => passengerOf(t, player).name.replace("the ", "");
      if (t.phase === "over") return { tallies: t.players.map((p) => ({ player: p.id, label: "passenger", value: name(p.id) })) };
      const x = passengerOf(t, you);
      return { status: `You carry ${x.name}: ${x.points} points if you ${x.goal}.` };
    },
  }),
};
