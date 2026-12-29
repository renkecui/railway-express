import { WORLD_MAP } from "../WorldMap.tsx";
import type { Theme } from "./theme.ts";
import { teamAsia } from "./team-asia.tsx";
import { legendaryAsia } from "./legendary-asia.tsx";
import { india } from "./india.tsx";
import { switzerland } from "./switzerland.tsx";
import { heartOfAfrica } from "./heart-of-africa.tsx";
import { nederland } from "./nederland.tsx";
import { unitedKingdom } from "./united-kingdom.tsx";
import { pennsylvania } from "./pennsylvania.tsx";
import { france } from "./france.tsx";
import { oldWest } from "./old-west.tsx";
import { poland } from "./poland.tsx";
import { japan } from "./japan.tsx";
import { italy } from "./italy.tsx";
import { iberia } from "./iberia.tsx";
import { southKorea } from "./south-korea.tsx";
import { stayAtHome } from "./stay-at-home.tsx";

const THEMES: Record<string, Theme> = {
  "team-asia": teamAsia,
  "legendary-asia": legendaryAsia,
  "india": india,
  "switzerland": switzerland,
  "heart-of-africa": heartOfAfrica,
  "nederland": nederland,
  "united-kingdom": unitedKingdom,
  "pennsylvania": pennsylvania,
  "france": france,
  "old-west": oldWest,
  "poland": poland,
  "japan": japan,
  "italy": italy,
  "iberia": iberia,
  "south-korea": southKorea,
  "stay-at-home": stayAtHome,
};
const HOME_THEME: Theme = { Ground: () => WORLD_MAP };

/** The look of a chart; the home chart uses the plain styles. */
export const themeOf = (chart: string): Theme => THEMES[chart] ?? HOME_THEME;
