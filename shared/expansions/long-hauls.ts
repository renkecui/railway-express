import type { Expansion } from "../expansion.ts";
import { haulPairs } from "./grand-ledger-kit.ts";
import { listing } from "../catalogue.ts";

export const longHauls: Expansion = {
  ...listing("long-hauls"),
  rules: [
    "Up to seven long tickets are shuffled in with the map's own. They join places at opposite ends of the map, and each is worth the length of the shortest way between them.",
    "They work like any other ticket: you score the value if you complete one, and lose it if you do not.",
  ],
  commissions: (chart) => haulPairs(chart).map(({ from, to, far }) => ({ id: `haul:${from}>${to}`, from, to, value: far })),
};
