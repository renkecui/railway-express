/** North America, behind the home chart. Redraw with: node scripts/maps/home.mjs */
import { ISLANDS } from "../../shared/chart.ts";
import { drawMap, saveMap } from "../world-map.mjs";

/** Longitude, latitude, and for inland cities how loosely the map follows them. */
const WHERE = {
  "Vancouver": [-123.1, 49.3], "Dallas": [-96.8, 32.8, 1], "Pittsburgh": [-80, 40.4, 1], "Washington": [-77, 38.9, 0.1], "Charleston": [-79.9, 32.8],
  "Seattle": [-122.3, 47.6], "Portland": [-122.7, 45.5], "San Francisco": [-122.4, 37.8], "Los Angeles": [-118.2, 34.05],
  "Boston": [-71.1, 42.4], "New York": [-74, 40.7], "Raleigh": [-78.6, 35.8, 0.1], "Miami": [-80.2, 25.8],
  "New Orleans": [-90.1, 30], "Houston": [-95.4, 29.8], "El Paso": [-106.5, 31.8, 0.1],
  "Calgary": [-114.1, 51, 0.05], "Winnipeg": [-97.1, 49.9], "Duluth": [-92.1, 46.8, 0.1], "Sault Ste. Marie": [-84.3, 46.5, 0.1],
  "Montréal": [-73.6, 45.5, 0.1], "Toronto": [-79.4, 43.7, 0.1], "Chicago": [-87.6, 41.9, 0.1],
  "Helena": [-112, 46.6, 1], "Denver": [-105, 39.7, 1], "Salt Lake City": [-111.9, 40.8, 1], "Santa Fe": [-105.9, 35.7, 1],
  "Las Vegas": [-115.1, 36.2, 1], "Phoenix": [-112.1, 33.4, 1], "Omaha": [-95.9, 41.3, 1], "Kansas City": [-94.6, 39.1, 1],
  "Oklahoma City": [-97.5, 35.5, 1], "Little Rock": [-92.3, 34.7, 1], "Saint Louis": [-90.2, 38.6, 1],
  "Nashville": [-86.8, 36.2, 1], "Atlanta": [-84.4, 33.7, 1],
};

const LAKES = [
  // Superior, Michigan, Huron, Erie, Ontario
  [[-92, 46.7], [-90.8, 47.3], [-89.4, 48], [-88.3, 48.7], [-86.5, 48.7], [-85, 47.9], [-84.8, 46.9], [-86.3, 46.5], [-87.5, 46.5], [-88.2, 47.3], [-89.2, 46.9], [-90.6, 46.7]],
  [[-87.6, 41.8], [-87.8, 42.8], [-87.6, 44], [-87.8, 44.9], [-86.6, 45.7], [-85.2, 46], [-85, 45.5], [-86.1, 44.7], [-86.4, 43.6], [-86.3, 42.6], [-86.8, 41.8]],
  [[-84.5, 45.9], [-83.4, 45.2], [-83.3, 44.3], [-83.8, 43.7], [-82.8, 44], [-82.4, 43.1], [-81.7, 43.5], [-81.5, 44.8], [-80.1, 44.6], [-80.4, 45.7], [-82, 46.1]],
  [[-83.3, 41.8], [-82.6, 42.1], [-81.2, 42.6], [-79.2, 42.8], [-79.6, 42.2], [-81.6, 41.5], [-82.8, 41.5]],
  [[-79.7, 43.3], [-79.2, 43.8], [-77.6, 44], [-76.4, 44.1], [-76.3, 43.6], [-77.6, 43.3]],
];

const cities = ISLANDS.map(({ name, x, y }) => {
  if (!WHERE[name]) throw new Error(`Where is ${name}?`);
  const [longitude, latitude, looseness] = WHERE[name];
  return [longitude, latitude, x, y, looseness];
});
saveMap(new URL("../../web/homeMap.ts", import.meta.url), drawMap({ cities, lakes: LAKES }));
