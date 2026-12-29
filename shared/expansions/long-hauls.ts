import { defineTwist, type Expansion } from "../expansion.ts";
import { haulPairs } from "./grand-ledger-kit.ts";

// Unverified: whether the published ticket packs pay anything beyond the ticket's own value.
const BONUS = 5;
const isHaul = (id: string) => id.startsWith("haul:");

export const longHauls: Expansion = {
  id: "long-hauls", name: "Long Hauls", inspiredBy: "Orient Express",
  blurb: "A few very long commissions from one end of the chart to the other, each with a bonus.",
  rules: [
    "Up to seven long hauls are shuffled into the commission pile. They join the places farthest apart on the chart, and each is worth the length of the shortest way between them.",
    `A long haul you complete scores ${BONUS} more than its value. One you do not complete costs its plain value.`,
  ],
  players: { min: 2, max: 5 },
  commissions: (chart) => haulPairs(chart).map(({ from, to, far }) => ({ id: `haul:${from}>${to}`, from, to, value: far })),
  twist: defineTwist<null>({
    setup: () => null,
    commissionValue: (_t, _player, commission, value, done) => (done && isHaul(commission.id) ? value + BONUS : value),
    view(t, you) {
      const p = t.player(you);
      const open = [...p.commissions, ...(p.offer ?? [])].filter((id) => isHaul(id)).map((id) => t.commission(id))
        .filter((c) => !t.joined(you, c.from, c.to));
      if (open.length === 0) return {};
      const names = open.map((c) => `${t.island(c.from).name} to ${t.island(c.to).name}`).join(", ");
      return { status: `Long haul, ${BONUS} more if you join it: ${names}.` };
    },
  }),
};
