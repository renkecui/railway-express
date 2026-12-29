/** Italy: ferries that need ferry cards or moonlight, and points for the regions each network touches. */
import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { PaymentOption, PlayerId } from "../types.ts";
import { cheapestWay } from "./iberia-ways.ts";

const chart = chartFrom({
  places: {
    torino: "Torino @ 65,130 Piemonte",
    cuneo: "Cuneo @ 95,225 Piemonte",
    milano: "Milano @ 185,85 Lombardia",
    bergamo: "Bergamo @ 280,65 Lombardia",
    verona: "Verona @ 365,112 Veneto",
    venezia: "Venezia @ 480,135 port Veneto",
    bolzano: "Bolzano @ 450,50 Trentino",
    trieste: "Trieste @ 615,95 Friuli",
    genova: "Genova @ 185,200 port Liguria",
    spezia: "La Spezia @ 262,262 Liguria",
    parma: "Parma @ 282,165 Emilia-Romagna",
    bologna: "Bologna @ 388,196 Emilia-Romagna",
    rimini: "Rimini @ 490,222 Emilia-Romagna",
    firenze: "Firenze @ 365,278 Toscana",
    pisa: "Pisa @ 280,345 Toscana",
    grosseto: "Grosseto @ 378,372 Toscana",
    perugia: "Perugia @ 465,308 Umbria",
    ancona: "Ancona @ 580,255 Marche",
    roma: "Roma @ 480,400 port Lazio",
    pescara: "Pescara @ 640,330 Abruzzo",
    napoli: "Napoli @ 615,450 port Campania",
    salerno: "Salerno @ 700,490 Campania",
    foggia: "Foggia @ 740,380 Puglia",
    bari: "Bari @ 840,410 Puglia",
    taranto: "Taranto @ 850,495 Puglia",
    lecce: "Lecce @ 945,480 Puglia",
    cosenza: "Cosenza @ 805,575 Calabria",
    reggio: "Reggio @ 715,600 Calabria",
    catania: "Catania @ 615,595 Sicilia",
    palermo: "Palermo @ 520,550 port Sicilia",
    trapani: "Trapani @ 425,590 Sicilia",
    sassari: "Sassari @ 125,425 Sardegna",
    olbia: "Olbia @ 225,440 Sardegna",
    cagliari: "Cagliari @ 175,585 Sardegna",
  },
  lanes: [
    "torino cuneo 2 kelp",
    "torino milano 3 pearl",
    "milano bergamo 2 plum",
    "bergamo verona 2 open",
    "torino genova 4 open",
    "cuneo genova 2 plum shoal",
    "verona bolzano 2 coral",
    "milano genova 3 kelp",
    "venezia bolzano 1 kelp",
    "venezia trieste 4 open shoal",
    "bergamo parma 2 open",
    "bolzano trieste 6 azure",
    "verona parma 2 kelp",
    "verona bologna 1 open",
    "venezia bologna 2 azure shoal",
    "venezia rimini 1 pearl shoal",
    "genova spezia 2 open shoal",
    "genova spezia 2 pearl shoal",
    "genova parma 2 amber",
    "genova parma 2 azure",
    "spezia parma 2 coral",
    "parma bologna 2 plum",
    "parma bologna 2 open",
    "spezia firenze 2 open",
    "spezia pisa 1 azure shoal",
    "bologna rimini 2 coral",
    "bologna rimini 2 open",
    "trieste ancona 5 amber ferry sea-spaces-2",
    "bologna firenze 1 amber",
    "firenze pisa 2 kelp",
    "firenze pisa 2 coral",
    "rimini perugia 1 amber",
    "firenze grosseto 2 azure",
    "rimini ancona 2 open shoal",
    "rimini ancona 2 azure shoal",
    "pisa grosseto 2 plum",
    "firenze perugia 2 plum",
    "firenze perugia 2 pearl",
    "grosseto perugia 2 open",
    "grosseto roma 2 coral shoal",
    "grosseto roma 2 pearl shoal",
    "perugia roma 2 open",
    "ancona pescara 2 open shoal",
    "roma napoli 4 open shoal",
    "genova sassari 6 pearl ferry sea-spaces-3",
    "pescara napoli 3 kelp",
    "pescara napoli 3 pearl",
    "napoli salerno 2 open",
    "pescara foggia 3 open shoal",
    "salerno foggia 3 open",
    "salerno foggia 3 amber",
    "foggia bari 2 azure",
    "pisa olbia 2 open ferry sea-spaces-1",
    "bari taranto 1 open",
    "salerno cosenza 4 open",
    "salerno reggio 3 azure",
    "bari lecce 3 open shoal",
    "napoli palermo 4 open ferry sea-spaces-2",
    "salerno catania 4 plum ferry sea-spaces-2",
    "taranto lecce 2 amber shoal",
    "roma olbia 5 amber ferry sea-spaces-3",
    "taranto cosenza 1 azure",
    "roma cagliari 5 kelp ferry sea-spaces-3",
    "cosenza reggio 2 plum shoal",
    "reggio catania 2 kelp ferry sea-spaces-1",
    "catania palermo 2 pearl",
    "catania trapani 5 coral",
    "palermo trapani 2 amber",
    "trapani cagliari 5 open ferry sea-spaces-3",
    "sassari olbia 2 open",
    "sassari cagliari 5 plum",
    "olbia cagliari 5 coral",
  ],
  trips: [
    "rimini pescara",
    "ancona foggia",
    "bergamo pisa",
    "genova grosseto",
    "cuneo verona",
    "genova rimini",
    "trieste bologna",
    "parma roma",
    "salerno lecce",
    "bolzano olbia",
    "cuneo venezia",
    "milano olbia",
    "perugia sassari",
    "torino firenze",
    "trieste roma",
    "ancona cosenza",
    "bergamo pescara",
    "firenze cagliari",
    "spezia napoli",
    "grosseto palermo",
    "torino venezia",
    "ancona trapani",
    "bologna bari",
    "bolzano salerno",
    "roma taranto",
    "perugia catania",
    "pescara cagliari",
    "pisa foggia",
    "rimini reggio",
    "verona salerno",
    "foggia olbia",
    "milano napoli",
    "genova palermo",
    "spezia cosenza",
    "parma lecce",
    "trieste trapani",
    "bergamo reggio",
    "bari sassari",
    "cuneo catania",
    "torino taranto",
  ],
});

const MOST_FERRIES = 2;
/** Sea spaces that one ferry card covers. */
const COVERS = 2;
/** Points by the number of regions in a network, as published. */
const REGION_POINTS = [0, 0, 0, 0, 0, 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56];
/** These count twice for a network that has all their places, as published. */
const DOUBLE = ["Puglia", "Sicilia", "Sardegna"];

interface Data { ferries: Record<PlayerId, number> }

/** Region name -> its places. */
export const REGIONS = new Map<string, string[]>();
for (const { id, tags } of chart.islands) REGIONS.set(tags![0]!, [...(REGIONS.get(tags![0]!) ?? []), id]);
const namesIn = (region: string) => REGIONS.get(region)!.map((id) => chart.islands.find((i) => i.id === id)!.name).join(", ");

export const pointsForRegions = (n: number) => REGION_POINTS[Math.min(n, REGION_POINTS.length - 1)]!;
export function regionsOf(network: ReadonlySet<string>): number {
  let n = 0;
  for (const [region, places] of REGIONS) {
    const held = places.filter((id) => network.has(id)).length;
    if (held > 0) n += held === places.length && DOUBLE.includes(region) ? 2 : 1;
  }
  return n;
}
const totalPoints = (networks: readonly ReadonlySet<string>[]) => networks.reduce((sum, g) => sum + pointsForRegions(regionsOf(g)), 0);
const mostRegions = (networks: readonly ReadonlySet<string>[]) => Math.max(0, ...networks.map(regionsOf));

/** Sea spaces of a ferry lane, 0 for any other. */
export const seaSpaces = (lane: Lane) => Number(lane.tags?.find((tag) => tag.startsWith("sea-spaces-"))?.slice("sea-spaces-".length) ?? 0);

/** What the lane would add to the player's points for regions, with something for getting nearer to the next step. */
function regionGain(t: Table<Data>, p: PlayerState, lane: Lane): number {
  const groups = t.groups(p.id);
  const touching = groups.filter((g) => g.has(lane.from) || g.has(lane.to));
  const joined = new Set([lane.from, lane.to, ...touching.flatMap((g) => [...g])]);
  const after = [...groups.filter((g) => !touching.includes(g)), joined];
  return totalPoints(after) - totalPoints(groups) + 0.5 * Math.max(0, mostRegions(after) - mostRegions(groups));
}

function ferryPayments(p: PlayerState, lane: Lane, ferries: number): PaymentOption[] {
  const sea = seaSpaces(lane), land = lane.length - sea;
  const options: PaymentOption[] = [];
  for (let used = 0; used <= Math.min(ferries, Math.ceil(sea / COVERS)); used++) {
    const moonAtSea = Math.max(0, sea - used * COVERS);
    const variant = used > 0 ? { with: `ferry-${used}`, label: used === 1 ? "and 1 ferry card" : `and ${used} ferry cards`, worth: -1.5 * used } : {};
    for (const cargo of lane.cargo ? [lane.cargo] : CARGOES) {
      const cargoCount = Math.min(p.hand[cargo], land);
      const moonCount = land - cargoCount + moonAtSea;
      if (cargoCount > 0 && moonCount <= p.hand.moon) options.push({ cargo, cargoCount, moonCount, ...variant });
    }
    if (land + moonAtSea <= p.hand.moon) options.push({ cargo: "moon", cargoCount: 0, moonCount: land + moonAtSea, ...variant });
  }
  return options;
}

/** Is a ferry that the player cannot yet cover on the way to one of their commissions? */
function wantsFerry(t: Table<Data>, p: PlayerState): boolean {
  const covered = t.data.ferries[p.id]! * COVERS + p.hand.moon;
  return p.commissions.some((id) => {
    const { from, to } = t.commission(id);
    return cheapestWay(t, p.id, from, to)?.some((lane) => seaSpaces(lane) > covered);
  });
}

export const italy: Expansion = {
  id: "italy",
  name: "The Mosaic Coast",
  inspiredBy: "Map Collection 7: Italy",
  blurb: "Collect ferry cards to cross the sea, and join as many regions of Italy as you can.",
  rules: [
    "Ferry lanes have 1, 2 or 3 sea spaces, marked with waves. Each sea space needs 1 moonlight, or a ferry card, which covers up to two of them. The other spaces are paid as usual.",
    "Instead of anything else on your turn, you may take one ferry card. You can hold two at most. Ferry cards left at the end are worth nothing.",
    "You start with 5 commissions and keep at least 3. Later you draw 4 and keep at least 1.",
    `Every place belongs to a region. At the end each of your networks scores for the regions it touches: ${REGION_POINTS.flatMap((points, n) => (points > 0 ? [`${n}${n === REGION_POINTS.length - 1 ? " or more" : ""} regions ${points}`] : [])).join(", ")}. Fewer than 5 score nothing. Separate networks score separately.`,
    `${DOUBLE.slice(0, -1).join(", ")} and ${DOUBLE.at(-1)} count as two regions for a network that has all their places.`,
    "There are no points for the longest path.",
    `The ${REGIONS.size} regions: ${[...REGIONS.keys()].map((r) => `${r} (${namesIn(r)})`).join("; ")}.`,
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { lanterns: 33, setupOffer: 5, setupKeep: 3, playOffer: 4, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup: (t) => ({ ferries: Object.fromEntries(t.players.map((p) => [p.id, 0])) }),
    payments(t, p, lane, options) {
      const ways = seaSpaces(lane) > 0 ? ferryPayments(p, lane, t.data.ferries[p.id]!) : options;
      const gain = ways.length > 0 ? regionGain(t, p, lane) : 0;
      return gain > 0 ? ways.map((o) => ({ ...o, worth: (o.worth ?? 0) + gain })) : ways;
    },
    lit(t, p, _lane, payment) {
      const used = Number(/ferry-(\d)/.exec(payment.with ?? "")?.[1] ?? 0);
      if (used === 0) return;
      t.data.ferries[p.id]! -= used;
      t.note(p.id, used === 1 ? "used a ferry card" : `used ${used} ferry cards`);
    },
    choices(t, p) {
      const held = t.data.ferries[p.id]!;
      if (t.phase !== "playing" || t.current.id !== p.id || held >= MOST_FERRIES) return [];
      return [{
        id: "ferry", label: "Take a ferry card", detail: `Covers up to two sea spaces. You hold ${held} of ${MOST_FERRIES}.`,
        endsTurn: true, worth: wantsFerry(t, p) ? 4.5 : 0,
      }];
    },
    choose(t, p) {
      t.data.ferries[p.id]!++;
      t.note(p.id, "took a ferry card");
    },
    final: (t) => t.players.map((p) => ({ player: p.id, label: "Regions", points: totalPoints(t.groups(p.id)) })),
    view(t, you) {
      const networks = t.groups(you);
      const n = mostRegions(networks), points = totalPoints(networks);
      return {
        status: `Your largest network counts ${n} ${n === 1 ? "region" : "regions"}. Your points for regions so far: ${points}.`,
        tallies: t.players.flatMap((p) => [
          { player: p.id, label: "Regions", value: mostRegions(t.groups(p.id)) },
          { player: p.id, label: "Ferry cards", value: t.data.ferries[p.id]! },
        ]),
      };
    },
  }),
};
