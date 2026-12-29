/** Italy: ferries that need ferry cards or locomotives, neighbours that are dead ends, and points for the regions each network touches. */
import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { PaymentOption, PlayerId } from "../types.ts";
import { cheapestWay } from "./iberia-ways.ts";

const chart = chartFrom({
  places: {
    torino: "Torino @ 65,130 Piemonte",
    milano: "Milano @ 185,85 Lombardia",
    bergamo: "Bergamo @ 280,65 Lombardia",
    verona: "Verona @ 373,104 Veneto",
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
    grosseto: "Grosseto @ 368,372 Toscana",
    perugia: "Perugia @ 449,316 Umbria",
    ancona: "Ancona @ 580,255 Marche",
    roma: "Roma @ 475,405 port Lazio",
    pescara: "Pescara @ 640,330 Abruzzo",
    napoli: "Napoli @ 610,445 port Campania",
    salerno: "Salerno @ 692,490 Campania",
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
    francia: "Francia @ 41,46 end abroad",
    monaco: "Monaco @ 62,285 end abroad",
    slovenia: "Slovenia @ 712,68 end abroad",
  },
  lanes: [
    "torino milano 3 jet",
    "milano bergamo 2 plum",
    "bergamo verona 2 coral",
    "torino genova 4 plum",
    "verona bolzano 2 kelp",
    "milano genova 3 azure",
    "venezia bolzano 1 copper",
    "venezia trieste 4 azure",
    "bergamo parma 2 copper",
    "bolzano trieste 6 coral",
    "verona parma 2 kelp",
    "verona bologna 1 copper",
    "venezia bologna 2 pearl",
    "venezia rimini 1 jet",
    "genova spezia 2 jet",
    "genova spezia 2 coral",
    "genova parma 2 pearl",
    "genova parma 2 coral",
    "spezia parma 2 amber",
    "parma bologna 2 plum",
    "parma bologna 2 azure",
    "spezia firenze 2 copper",
    "spezia pisa 1 plum",
    "bologna rimini 2 pearl",
    "bologna rimini 2 kelp",
    "trieste ancona 5 open ferry sea-spaces-2",
    "bologna firenze 1 coral",
    "firenze pisa 2 amber",
    "firenze pisa 2 kelp",
    "rimini perugia 1 azure",
    "firenze grosseto 2 azure",
    "rimini ancona 2 amber",
    "rimini ancona 2 copper",
    "pisa grosseto 2 coral",
    "firenze perugia 2 plum",
    "firenze perugia 2 amber",
    "grosseto perugia 2 kelp",
    "grosseto roma 2 plum",
    "grosseto roma 2 jet",
    "perugia roma 2 pearl",
    "ancona pescara 2 amber",
    "roma napoli 4 kelp",
    "genova sassari 6 open ferry sea-spaces-3",
    "pescara napoli 3 amber",
    "pescara napoli 3 copper",
    "napoli salerno 2 azure",
    "pescara foggia 3 plum",
    "salerno foggia 3 jet",
    "salerno foggia 3 pearl",
    "foggia bari 2 plum",
    "pisa olbia 2 open ferry sea-spaces-1",
    "bari taranto 1 kelp",
    "salerno cosenza 4 amber",
    "salerno reggio 3 coral",
    "bari lecce 3 jet",
    "napoli palermo 4 open ferry sea-spaces-2",
    "salerno catania 4 open ferry sea-spaces-2",
    "taranto lecce 2 amber",
    "roma olbia 5 open ferry sea-spaces-3",
    "taranto cosenza 1 jet",
    "roma cagliari 6 open ferry sea-spaces-4",
    "cosenza reggio 2 kelp",
    "reggio catania 2 open ferry sea-spaces-1",
    "catania palermo 2 pearl",
    "catania trapani 5 kelp",
    "palermo trapani 2 coral",
    "trapani cagliari 5 open ferry sea-spaces-3",
    "sassari olbia 2 copper",
    "sassari cagliari 5 jet",
    "olbia cagliari 5 azure",
    "torino francia 1 coral",
    "genova monaco 4 jet",
    "trieste slovenia 2 pearl",
    "milano parma 2 kelp",
    "perugia ancona 3 coral",
    "ancona roma 5 pearl",
    "roma pescara 4 azure",
    "napoli foggia 3 kelp",
    "salerno taranto 5 plum",
    "bologna perugia 3 plum",
    "trieste pescara 6 open ferry sea-spaces-3",
    "venezia ancona 5 open ferry sea-spaces-2",
    "spezia olbia 6 open ferry sea-spaces-3",
    "roma palermo 5 open ferry sea-spaces-3",
    "lecce cosenza 5 copper",
    "grosseto olbia 5 open ferry sea-spaces-2",
    "torino francia 1 amber",
    "genova monaco 4 pearl",
    "trieste slovenia 2 plum",
    "torino milano 3 amber",
    "torino genova 4 azure",
    "milano genova 3 copper",
    "milano bergamo 2 pearl",
    "roma napoli 4 coral",
    "bologna firenze 1 jet",
    "foggia bari 2 amber",
    "pescara foggia 3 copper",
    "napoli salerno 2 pearl",
    "salerno reggio 3 copper",
    "catania palermo 2 jet",
    "venezia bologna 2 amber",
  ],
  trips: [
    "rimini pescara",
    "ancona foggia",
    "bergamo pisa",
    "genova grosseto",
    "monaco verona",
    "genova rimini",
    "trieste bologna",
    "parma roma",
    "salerno lecce",
    "bolzano olbia",
    "monaco venezia",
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
    "monaco catania",
    "torino taranto",
    "francia bologna",
    "francia roma",
    "slovenia genova",
    "slovenia firenze",
    "monaco bolzano",
    "francia trieste",
    "slovenia napoli",
    "monaco ancona",
    "bergamo roma",
    "venezia firenze",
    "bolzano perugia",
    "torino bari",
    "milano pescara",
    "verona roma",
    "napoli trapani",
    "firenze salerno",
  ],
});

/** Neighbours belong to no region, and routes only end there, as published. */
const ABROAD = "abroad";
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
for (const { id, tags } of chart.islands) if (tags![0] !== ABROAD) REGIONS.set(tags![0]!, [...(REGIONS.get(tags![0]!) ?? []), id]);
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
  const touching = groups.filter((g) => [lane.from, lane.to].some((id) => g.has(id) && !t.island(id).deadEnd));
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

/** Is a ferry that the player cannot yet cover on the way to one of their tickets? */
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
  blurb: "Collect ferry cards to cross the sea, and connect as many regions of Italy as you can.",
  rules: [
    "All grey routes are ferries. Their sea spaces are marked with a wave. Each sea space needs 1 locomotive, or a ferry card, which covers up to two of them. The other spaces take cards of any one colour. Ferry cards cannot be used for anything else.",
    "Instead of anything else on your turn, you may take one ferry card. You can hold two at most. Ferry cards left at the end are worth nothing.",
    "You start with 5 destination tickets and keep at least 3. Later you draw 4 and keep at least 1.",
    `Every Italian city belongs to a region. At the end each of your networks scores for the regions it touches: ${REGION_POINTS.flatMap((points, n) => (points > 0 ? [`${n}${n === REGION_POINTS.length - 1 ? " or more" : ""} regions ${points}`] : [])).join(", ")}. Fewer than 5 score nothing. Separate networks score separately.`,
    `${DOUBLE.slice(0, -1).join(", ")} and ${DOUBLE.at(-1)} count as two regions for a network that has all their cities.`,
    "Francia, Monaco and Slovenia are neighbours. They count for tickets but belong to no region, and routes only end there: they never run through.",
    "There are no points for the longest continuous path.",
    `The ${REGIONS.size} regions: ${[...REGIONS.keys()].map((r) => `${r} (${namesIn(r)})`).join("; ")}.`,
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { setupOffer: 5, setupKeep: 3, playOffer: 4, pathPoints: 0 },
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
