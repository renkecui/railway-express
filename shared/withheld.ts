/**
 * What players cannot choose yet, because it does not follow its own rules or gives secrets away. The lobby leaves it out
 * and the server refuses it. Each reason is explained in docs/TODO.md. Once that is fixed, delete the line to bring the
 * feature back. Games already in progress go on.
 */
import { ADDON_LISTINGS, HOME, MAP_LISTINGS } from "./catalogue.ts";
import type { Voyage } from "./types.ts";

/** Map or add-on -> why. */
export const WITHHELD: Readonly<Record<string, string>> = {
  "pennsylvania": "gives away face-down shares",
  "united-kingdom": "Right of Way and Risky Contracts break their rules",
  "switzerland": "the last tickets turned down come back",
  "mystery-passengers": "passengers are gained or missed",
  "leviathans": "blocked routes can be claimed on some maps",
  "storm-dice": "four tokens can be used although three is the limit",
};

/** A map and an add-on that work by themselves but not together, and why. */
export const CLASHES: readonly { chart: string; addon: string; why: string }[] = [
  { chart: "heart-of-africa", addon: "storehouses", why: "terrain cards fill the storehouses" },
  { chart: "iberia", addon: "storehouses", why: "depots are placed before the first tickets are settled" },
  { chart: "south-korea", addon: "storehouses", why: "depots are placed before the first tickets are settled" },
  { chart: "stay-at-home", addon: "storehouses", why: "trains on a family route never open a storehouse" },
  { chart: "stay-at-home", addon: "grand-ledger", why: "first tickets that nobody kept come back" },
];

const isOut = (id: string) => Object.hasOwn(WITHHELD, id);
export const clash = (chart: string, addon: string) => CLASHES.some((c) => c.chart === chart && c.addon === addon);

export const OFFERED_MAPS = MAP_LISTINGS.filter((l) => !isOut(l.id));
export const OFFERED_ADDONS = ADDON_LISTINGS.filter((l) => !isOut(l.id));

export const isOffered = ({ chart, addons }: Voyage) =>
  (chart === HOME || OFFERED_MAPS.some((l) => l.id === chart))
  && addons.every((id) => OFFERED_ADDONS.some((l) => l.id === id) && !clash(chart, id));

/** The voyage of a saved room. A game keeps what it was started with; a lobby falls back to the home map if its choice is withheld. */
export const savedVoyage = (saved: Voyage | undefined, started: boolean): Voyage =>
  saved && (started || isOffered(saved)) ? saved : { chart: HOME, addons: [] };
