/**
 * How a chart looks and what it calls things. Everything is optional; what is left out looks like the home map.
 * The page root carries data-theme="<chart id>" on every screen of that game, so a theme's CSS file may restyle anything,
 * and should set the colour variables listed at the top of styles.css.
 */
import type { ReactNode } from "react";
import type { DrawnIsland, DrawnLane } from "../geometry.ts";

export interface Theme {
  /** <defs> content: gradients, patterns, filters. Prefix ids with the chart id. */
  Defs?: () => ReactNode;
  /** Drawn first, below everything, across x -200..1200 and y -150..800. Leave the names of cities to the chart. */
  Ground?: () => ReactNode;
  /** One place, or what lies under a landmark. Keep within 22 units of its x, y. */
  Place?: (props: { island: DrawnIsland }) => ReactNode;
  /** Drawn on top of Place for a "port": a notable building or sight. Keep within 24 units. */
  Landmark?: (props: { island: DrawnIsland }) => ReactNode;
  /** What lies under a route's spaces, claimed (lit) or not. The CSS colour is the card's or the owner's. */
  Way?: (props: { lane: DrawnLane; lit: boolean }) => ReactNode;
  /**
   * A small sign on one space of a route, for what a player must know: a ferry, a tunnel, a sea space. It is drawn over the
   * space or the train on it, turned with it, centred on 0,0 and at most lane.size by 11 units. Return null for an ordinary space.
   * The spaces and trains themselves are the same on every chart; style .space, .train and .train-roof in the theme's CSS.
   */
  Sign?: (props: { lane: DrawnLane; index: number; lit: boolean }) => ReactNode;
  terms?: Partial<Terms>;
}

/** Trains, routes, tickets and cards keep their names on every chart. */
export interface Terms {
  place: string; places: string;
  /** The header when the game is over. */
  ending: string;
}

export const HOME_TERMS: Terms = { place: "city", places: "cities", ending: "The game is over" };
