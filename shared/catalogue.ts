/**
 * What the lobby shows of every expansion, without its map, rules or look. The browser loads this at once and the rest
 * when a game starts. The full definitions in expansions/ take these fields from here, so the two cannot differ.
 */
import type { Voyage } from "./types.ts";

export interface Listing {
  id: string;
  /** Its name in this game. */
  name: string;
  /** The published expansion whose ideas it adapts, such as "Map Collection 2: India". */
  inspiredBy: string;
  /** One sentence for the lobby. */
  blurb: string;
  /** Seats it works with. The game allows 2 to 5. */
  players: { min: number; max: number };
}

/** The id of the home map, which is not an expansion. */
export const HOME = "";

/** Add-ons work on any map. */
export const MAP_LISTINGS: readonly Listing[] = [
  {
    id: "team-asia", name: "Caravan Alliance", inspiredBy: "Map Collection 1: Team Asia", players: { min: 4, max: 4 },
    blurb: "Two pairs of partners link the caravan cities, sharing routes and a rack of cards.",
  },
  {
    id: "legendary-asia", name: "Cloud Passes", inspiredBy: "Map Collection 1: Legendary Asia", players: { min: 2, max: 5 },
    blurb: "High passes use up extra trains, and every train lost scores.",
  },
  {
    id: "india", name: "Monsoon Ferries", inspiredBy: "Map Collection 2: India", players: { min: 2, max: 4 },
    blurb: "Ferries need locomotives, and connecting a ticket two ways pays.",
  },
  {
    id: "switzerland", name: "Alpine Tunnels", inspiredBy: "Map Collection 2: Switzerland", players: { min: 2, max: 3 },
    blurb: "A tight mountain map for 2 or 3, with tunnels whose price you learn only once you dig.",
  },
  {
    id: "heart-of-africa", name: "Heart of Africa", inspiredBy: "Map Collection 3: The Heart of Africa", players: { min: 2, max: 5 },
    blurb: "Gather terrain cards and spend them to double the points of routes across savanna, forest and mountain.",
  },
  {
    id: "nederland", name: "Bridges of Nederland", inspiredBy: "Map Collection 4: Nederland", players: { min: 2, max: 5 },
    blurb: "Pay a toll at every bridge, take tolls from whoever follows you, and keep some tokens back.",
  },
  {
    id: "united-kingdom", name: "Patent Office", inspiredBy: "Map Collection 5: United Kingdom", players: { min: 2, max: 4 },
    blurb: "Start with short routes in England, and buy technology cards to reach farther and cross the sea.",
  },
  {
    id: "pennsylvania", name: "Gilded Shares", inspiredBy: "Map Collection 5: Pennsylvania", players: { min: 2, max: 5 },
    blurb: "Every route you claim earns a share in a company, and the largest holders collect at the end.",
  },
  {
    id: "france", name: "Uncharted France", inspiredBy: "Map Collection 6: France", players: { min: 2, max: 5 },
    blurb: "Most routes have no colour until someone builds their track, so every card you draw also shapes the map.",
  },
  {
    id: "old-west", name: "Old West", inspiredBy: "Map Collection 6: Old West", players: { min: 2, max: 5 },
    blurb: "Grow outwards from one starting city, take control of others, and score the routes your rivals build to them.",
  },
  {
    id: "poland", name: "Poland", inspiredBy: "Map Collection 6½: Poland", players: { min: 2, max: 4 },
    blurb: "Join the countries around Poland and take their cards before your rivals do.",
  },
  {
    id: "japan", name: "Japan", inspiredBy: "Map Collection 7: Japan", players: { min: 2, max: 5 },
    blurb: "Build the express line together: everyone may use it, but those who gave most to it are rewarded.",
  },
  {
    id: "italy", name: "The Mosaic Coast", inspiredBy: "Map Collection 7: Italy", players: { min: 2, max: 5 },
    blurb: "Collect ferry cards to cross the sea, and connect as many regions of Italy as you can.",
  },
  {
    id: "iberia", name: "The Tiled Peninsula", inspiredBy: "Map Collection 8: Iberia", players: { min: 2, max: 5 },
    blurb: "Draft your tickets, and reach the festivals of Spain and Portugal when their cards are out.",
  },
  {
    id: "south-korea", name: "The Inlaid Night", inspiredBy: "Map Collection 8: South Korea", players: { min: 2, max: 5 },
    blurb: "Every province has a colour of its own. Win its line on the province chart, and pick the moment for your three express cards.",
  },
  {
    id: "stay-at-home", name: "The Long Rainy Day", inspiredBy: "Stay at Home", players: { min: 2, max: 4 },
    blurb: "One big house, from the skylight to the rabbit hutch, with family routes that everyone fills together.",
  },
];
export const ADDON_LISTINGS: readonly Listing[] = [
  {
    id: "mystery-passengers", name: "Mystery Passengers", inspiredBy: "Mystery Train", players: { min: 2, max: 5 },
    blurb: "Five secret passengers and four short tickets hide in the ticket pile. Draw tickets to find them.",
  },
  {
    id: "grand-ledger", name: "The Grand Ledger", inspiredBy: "USA 1910", players: { min: 2, max: 5 },
    blurb: "A thick book of extra tickets, more of them in every hand, and a prize for whoever completes the most.",
  },
  {
    id: "storm-dice", name: "Storm Dice", inspiredBy: "Dice Expansion", players: { min: 2, max: 5 },
    blurb: "Leave the cards alone: roll five dice and claim a route with them in the same turn.",
  },
  {
    id: "storehouses", name: "Storehouses", inspiredBy: "Europa 1912", players: { min: 2, max: 5 },
    blurb: "Storehouses fill up with cards while everyone draws. Claim a route to a depot and carry them off.",
  },
  {
    id: "leviathans", name: "Leviathans", inspiredBy: "Alvin & Dexter", players: { min: 2, max: 5 },
    blurb: "Two monsters sit on the railway. Lure them away with locomotives, preferably towards your rivals.",
  },
  {
    id: "long-hauls", name: "Long Hauls", inspiredBy: "Orient Express", players: { min: 2, max: 5 },
    blurb: "Seven very long tickets from one end of the map to the other.",
  },
];

export function listing(id: string): Listing {
  const found = [...MAP_LISTINGS, ...ADDON_LISTINGS].find((l) => l.id === id);
  if (!found) throw new Error(`No expansion called ${id}`);
  return found;
}

export function seatsFor(voyage: Voyage): { min: number; max: number } {
  const all = [...(voyage.chart === HOME ? [] : [voyage.chart]), ...voyage.addons].map((id) => listing(id).players);
  return { min: Math.max(2, ...all.map((p) => p.min)), max: Math.min(5, ...all.map((p) => p.max)) };
}
