/**
 * How a chart looks and what it calls things. Everything is optional; what is left out looks like the home archipelago.
 * The page root carries data-theme="<chart id>" on every screen of that game, so a theme's CSS file may restyle anything,
 * and should set the colour variables listed at the top of styles.css.
 */
import type { ReactNode } from "react";
import type { Tide } from "../../shared/types.ts";
import type { DrawnIsland, DrawnLane } from "../geometry.ts";

export interface Theme {
  /** <defs> content: gradients, patterns, filters. Prefix ids with the chart id. */
  Defs?: () => ReactNode;
  /** Drawn first, below everything, across x -200..1200 and y -150..800. Replaces the sea's depth lines. */
  Ground?: () => ReactNode;
  /** One place that is not a beacon port, or the land under a port. Replaces the island outline. Keep within 27 units of its x, y. */
  Place?: (props: { island: DrawnIsland }) => ReactNode;
  /** Drawn on top of Place for a port: a notable building or sight. Decoration only. */
  Landmark?: (props: { island: DrawnIsland }) => ReactNode;
  /** What lies under a lane's floats, lit or not: replaces the rope. The CSS colour is the cargo's or the owner's. */
  Way?: (props: { lane: DrawnLane; lit: boolean }) => ReactNode;
  /** One empty space of a dark lane, centred on 0,0, before its cargo shape is drawn. At most 20 units across. */
  Space?: (props: { lane: DrawnLane }) => ReactNode;
  /** One placed lantern in the owner's colour (currentColor), centred on 0,0 and at most 26 units across. The player's shape is drawn on top. */
  Lantern?: () => ReactNode;
  terms?: Partial<Terms>;
}

/** Lanterns, lanes, commissions and cargoes keep their names on every chart. */
export interface Terms {
  place: string; places: string;
  /** What changes each round, such as "tide" or "season", and its four states. */
  tide: string; tides: Record<Tide, string>;
  /** Lanes that the tide cheapens and closes, such as "shoal lane" or "mountain pass". */
  shoal: string; shoals: string;
  /** Shown as the log's and header's flavour when the oil runs out. */
  ending: string;
}

export const HOME_TERMS: Terms = {
  place: "island", places: "islands",
  tide: "tide", tides: { high: "High", falling: "Falling", low: "Low", rising: "Rising" },
  shoal: "shoal lane", shoals: "shoal lanes",
  ending: "The oil has run out",
};
