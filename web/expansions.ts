/** Expansions are downloaded one at a time, when a game on them starts. Until then the lobby makes do with the catalogue. */
import { useEffect, useState } from "react";
import { CHART, type Chart } from "../shared/chart.ts";
import type { Expansion } from "../shared/expansion.ts";
import type { Voyage } from "../shared/types.ts";
import { HOME } from "../shared/catalogue.ts";
import { placeWith } from "./landmarks.tsx";
import { HOME_LANDMARKS } from "./landmarksHome.ts";
import { reloadForNewVersion } from "./version.ts";
import { WORLD_MAP } from "./WorldMap.tsx";
import type { Theme } from "./themes/theme.ts";

const DEFINITIONS: Record<string, () => Promise<Expansion>> = {
  "team-asia": () => import("../shared/expansions/team-asia.ts").then((m) => m.teamAsia),
  "legendary-asia": () => import("../shared/expansions/legendary-asia.ts").then((m) => m.legendaryAsia),
  "india": () => import("../shared/expansions/india.ts").then((m) => m.india),
  "switzerland": () => import("../shared/expansions/switzerland.ts").then((m) => m.switzerland),
  "heart-of-africa": () => import("../shared/expansions/heart-of-africa.ts").then((m) => m.heartOfAfrica),
  "nederland": () => import("../shared/expansions/nederland.ts").then((m) => m.nederland),
  "united-kingdom": () => import("../shared/expansions/united-kingdom.ts").then((m) => m.unitedKingdom),
  "pennsylvania": () => import("../shared/expansions/pennsylvania.ts").then((m) => m.pennsylvania),
  "france": () => import("../shared/expansions/france.ts").then((m) => m.france),
  "old-west": () => import("../shared/expansions/old-west.ts").then((m) => m.oldWest),
  "poland": () => import("../shared/expansions/poland.ts").then((m) => m.poland),
  "japan": () => import("../shared/expansions/japan.ts").then((m) => m.japan),
  "italy": () => import("../shared/expansions/italy.ts").then((m) => m.italy),
  "iberia": () => import("../shared/expansions/iberia.ts").then((m) => m.iberia),
  "south-korea": () => import("../shared/expansions/south-korea.ts").then((m) => m.southKorea),
  "stay-at-home": () => import("../shared/expansions/stay-at-home.ts").then((m) => m.stayAtHome),
  "mystery-passengers": () => import("../shared/expansions/mystery-passengers.ts").then((m) => m.mysteryPassengers),
  "grand-ledger": () => import("../shared/expansions/grand-ledger.ts").then((m) => m.grandLedger),
  "storm-dice": () => import("../shared/expansions/storm-dice.ts").then((m) => m.stormDice),
  "storehouses": () => import("../shared/expansions/storehouses.ts").then((m) => m.storehouses),
  "leviathans": () => import("../shared/expansions/leviathans.ts").then((m) => m.leviathans),
  "long-hauls": () => import("../shared/expansions/long-hauls.ts").then((m) => m.longHauls),
};
const LOOKS: Record<string, () => Promise<Theme>> = {
  "team-asia": () => import("./themes/team-asia.tsx").then((m) => m.teamAsia),
  "legendary-asia": () => import("./themes/legendary-asia.tsx").then((m) => m.legendaryAsia),
  "india": () => import("./themes/india.tsx").then((m) => m.india),
  "switzerland": () => import("./themes/switzerland.tsx").then((m) => m.switzerland),
  "heart-of-africa": () => import("./themes/heart-of-africa.tsx").then((m) => m.heartOfAfrica),
  "nederland": () => import("./themes/nederland.tsx").then((m) => m.nederland),
  "united-kingdom": () => import("./themes/united-kingdom.tsx").then((m) => m.unitedKingdom),
  "pennsylvania": () => import("./themes/pennsylvania.tsx").then((m) => m.pennsylvania),
  "france": () => import("./themes/france.tsx").then((m) => m.france),
  "old-west": () => import("./themes/old-west.tsx").then((m) => m.oldWest),
  "poland": () => import("./themes/poland.tsx").then((m) => m.poland),
  "japan": () => import("./themes/japan.tsx").then((m) => m.japan),
  "italy": () => import("./themes/italy.tsx").then((m) => m.italy),
  "iberia": () => import("./themes/iberia.tsx").then((m) => m.iberia),
  "south-korea": () => import("./themes/south-korea.tsx").then((m) => m.southKorea),
  "stay-at-home": () => import("./themes/stay-at-home.tsx").then((m) => m.stayAtHome),
};

const definitions = new Map<string, Expansion>();
const looks = new Map<string, Theme>([[HOME, { Ground: () => WORLD_MAP, Place: placeWith(HOME_LANDMARKS) }]]);

function present<T>(from: Map<string, T>, id: string): T {
  const found = from.get(id);
  if (!found) throw new Error(`${id} was used before it was downloaded`);
  return found;
}

// These need the expansion to be ready, see useExpansions. The home map always is.
export const definitionOf = (id: string) => present(definitions, id);
export const chartOf = (voyage: Voyage): Chart => (voyage.chart === HOME ? CHART : definitionOf(voyage.chart).chart!);
export const themeOf = (chart: string) => present(looks, chart);

const isHere = (ids: readonly string[], look: string) => ids.every((id) => definitions.has(id)) && looks.has(look);

const definitionLoads = new Map<string, Promise<Expansion>>();
const lookLoads = new Map<string, Promise<Theme>>();

function loadDefinition(id: string) {
  if (definitions.has(id)) return Promise.resolve(definitions.get(id)!);
  let pending = definitionLoads.get(id);
  if (!pending) {
    pending = DEFINITIONS[id]!().then((definition) => { definitions.set(id, definition); return definition; })
      .finally(() => definitionLoads.delete(id));
    definitionLoads.set(id, pending);
  }
  return pending;
}

function loadLook(id: string) {
  if (looks.has(id)) return Promise.resolve(looks.get(id)!);
  let pending = lookLoads.get(id);
  if (!pending) {
    pending = LOOKS[id]!().then((theme) => { looks.set(id, theme); return theme; })
      .finally(() => lookLoads.delete(id));
    lookLoads.set(id, pending);
  }
  return pending;
}

export async function download(ids: readonly string[], look: string) {
  await Promise.all([...ids.map(loadDefinition), loadLook(look)]);
}

export type Download = "ready" | "loading" | "failed";

/** Downloads these expansions, and the look of one map if it is named, unless they are here already. */
export function useExpansions(ids: readonly string[], look = HOME): Download {
  const ready = isHere(ids, look);
  const wanted = [...ids, look].join(" ");
  const [failed, setFailed] = useState<string | null>(null);
  const [, setArrived] = useState("");

  useEffect(() => {
    if (ready) return;
    let current = true;
    download(ids, look).then(
      () => { if (current) setArrived(wanted); },
      async () => { if (!(await reloadForNewVersion()) && current) setFailed(wanted); },
    );
    return () => { current = false; };
    // wanted stands for ids and look
  }, [ready, wanted]);

  return ready ? "ready" : failed === wanted ? "failed" : "loading";
}
