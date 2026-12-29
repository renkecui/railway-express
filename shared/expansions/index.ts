/** Every expansion in full, and what a voyage made of them comes to. For the server, bots and tests: the browser loads single expansions. */
import { HOME } from "../catalogue.ts";
import { CHART, type Chart } from "../chart.ts";
import type { Expansion } from "../expansion.ts";
import type { Voyage } from "../types.ts";
import { isOffered } from "../withheld.ts";
import { teamAsia } from "./team-asia.ts";
import { legendaryAsia } from "./legendary-asia.ts";
import { india } from "./india.ts";
import { switzerland } from "./switzerland.ts";
import { heartOfAfrica } from "./heart-of-africa.ts";
import { nederland } from "./nederland.ts";
import { unitedKingdom } from "./united-kingdom.ts";
import { pennsylvania } from "./pennsylvania.ts";
import { france } from "./france.ts";
import { oldWest } from "./old-west.ts";
import { poland } from "./poland.ts";
import { japan } from "./japan.ts";
import { italy } from "./italy.ts";
import { iberia } from "./iberia.ts";
import { southKorea } from "./south-korea.ts";
import { stayAtHome } from "./stay-at-home.ts";
import { mysteryPassengers } from "./mystery-passengers.ts";
import { grandLedger } from "./grand-ledger.ts";
import { stormDice } from "./storm-dice.ts";
import { storehouses } from "./storehouses.ts";
import { leviathans } from "./leviathans.ts";
import { longHauls } from "./long-hauls.ts";

export const CHARTS: readonly Expansion[] = [
  teamAsia, legendaryAsia, india, switzerland, heartOfAfrica, nederland, unitedKingdom, pennsylvania, france, oldWest, poland, japan, italy, iberia, southKorea, stayAtHome,
];
export const ADDONS: readonly Expansion[] = [mysteryPassengers, grandLedger, stormDice, storehouses, leviathans, longHauls];

export const chartExpansion = (id: string) => CHARTS.find((e) => e.id === id);
export const chartOf = (voyage: Voyage): Chart => chartExpansion(voyage.chart)?.chart ?? CHART;

/** The chart in play and its expansions, the chart's own first. */
export function resolve(voyage: Voyage): { chart: Chart; expansions: Expansion[] } {
  const own = chartExpansion(voyage.chart);
  if (!own && voyage.chart !== HOME) throw new Error(`No chart called ${voyage.chart}`);
  return { chart: chartOf(voyage), expansions: [...(own ? [own] : []), ...ADDONS.filter((e) => voyage.addons.includes(e.id))] };
}

/** Checks a voyage that came over the network. Null if any part of it is unknown or withheld. */
export function checkVoyage(input: unknown): Voyage | null {
  if (typeof input !== "object" || input === null) return null;
  const { chart, addons } = input as Record<string, unknown>;
  if (chart !== HOME && !CHARTS.some((e) => e.id === chart)) return null;
  if (!Array.isArray(addons) || addons.length > ADDONS.length || !addons.every((id) => ADDONS.some((e) => e.id === id))) return null;
  const voyage = { chart: chart as string, addons: ADDONS.filter((e) => addons.includes(e.id)).map((e) => e.id) };
  return isOffered(voyage) ? voyage : null;
}
