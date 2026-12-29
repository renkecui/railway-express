import { defineTwist, type Expansion } from "../expansion.ts";
import { completed, freshPairs, hashOf, haulPairs, leaders, pairOf, pickPairs } from "./grand-ledger-kit.ts";

const EXTRA = 35;
/** The published bonus for the most completed tickets in USA 1910. */
const MOST = 15;

export const grandLedger: Expansion = {
  id: "grand-ledger", name: "The Grand Ledger", inspiredBy: "USA 1910",
  blurb: "A thick book of extra commissions, and a prize for whoever completes the most.",
  rules: [
    `Up to ${EXTRA} extra commissions are shuffled into the pile. Each is worth the length of the shortest way between its two ends, from 3 to 20.`,
    `At the end, whoever has completed the most commissions scores ${MOST} points. If several players are level, each of them scores it. Nobody scores it if no commission was completed.`,
  ],
  players: { min: 2, max: 5 },
  commissions(chart) {
    const taken = new Set(haulPairs(chart).map((p) => pairOf(p.from, p.to)));
    const mixed = freshPairs(chart)
      .filter((p) => p.far >= 3 && p.far <= 20 && !taken.has(pairOf(p.from, p.to)))
      .map((p) => ({ p, at: hashOf(`${p.from}>${p.to}`) })).sort((a, b) => a.at - b.at).map(({ p }) => p);
    return pickPairs(mixed, EXTRA, 4).map(({ from, to, far }) => ({ id: `ledger:${from}>${to}`, from, to, value: far }));
  },
  twist: defineTwist<null>({
    setup: () => null,
    final(t) {
      const counts = t.players.map((p) => ({ player: p.id, count: completed(t, p.id) }));
      const best = leaders(counts);
      return counts.map(({ player }) => ({ player, label: "Most commissions", points: best.has(player) ? MOST : 0 }));
    },
  }),
};
