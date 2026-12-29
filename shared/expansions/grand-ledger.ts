import { defineTwist, type Expansion } from "../expansion.ts";
import { completed, freshPairs, haulPairs, leaders, mixed, pairOf, pickPairs, shortPairs } from "./grand-ledger-kit.ts";

// As published for the Mega Game of USA 1910: 35 new tickets, deal 5 and keep 3, draw 4 and keep 1, and 15 points for the most completed.
const EXTRA = 35;
const DEAL = 5, KEEP = 3, DRAW = 4;
const MOST = 15;

export const grandLedger: Expansion = {
  id: "grand-ledger", name: "The Grand Ledger", inspiredBy: "USA 1910",
  blurb: "A thick book of extra tickets, more of them in every hand, and a prize for whoever completes the most.",
  rules: [
    `Up to ${EXTRA} extra tickets are shuffled in with the map's own. Each is worth the length of the shortest way between its two ends, from 3 to 20.`,
    `Where a map deals tickets at the start, everyone gets ${DEAL} and keeps at least ${KEEP}. Later, drawing tickets means drawing ${DRAW} and keeping at least 1.`,
    `At the end, whoever has completed the most tickets scores ${MOST} points. If several players are level, each of them scores it. Nobody scores it if no ticket was completed. If the map has a bonus for the longest path, that counts too.`,
  ],
  players: { min: 2, max: 5 },
  tuning: { setupKeep: KEEP, playOffer: DRAW, playKeep: 1 },
  commissions(chart) {
    const taken = new Set([...haulPairs(chart), ...shortPairs(chart)].map((p) => pairOf(p.from, p.to)));
    const free = freshPairs(chart).filter((p) => p.far >= 3 && p.far <= 20 && !taken.has(pairOf(p.from, p.to)));
    return pickPairs(mixed(free), EXTRA, 4).map(({ from, to, far }) => ({ id: `ledger:${from}>${to}`, from, to, value: far }));
  },
  twist: defineTwist<null>({
    setup(t) {
      // Some maps deal no tickets, or deal them in their own way: only fill up hands that were dealt.
      for (const p of t.players) if (p.offer) p.offer.push(...t.pile.splice(0, Math.max(0, DEAL - p.offer.length)));
      return null;
    },
    final(t) {
      const counts = t.players.map((p) => ({ player: p.id, count: completed(t, p.id) }));
      const best = leaders(counts);
      return counts.map(({ player }) => ({ player, label: "Grand ledger", points: best.has(player) ? MOST : 0 }));
    },
  }),
};
