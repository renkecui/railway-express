/** Monsoon Ferries: ferries that need locomotives, and a prize for tickets connected two ways. */
import type { Chart, Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";

const chart: Chart = chartFrom({
  places: {
    srinagar: "Srinagar @ 323,52",
    amritsar: "Amritsar @ 203,86",
    delhi: "Delhi @ 397,146 port",
    karachi: "Karachi @ 48,198",
    jodhpur: "Jodhpur @ 167,214",
    jaipur: "Jaipur @ 281,177",
    bhuj: "Bhuj @ 93,309",
    ahmedabad: "Ahmedabad @ 242,312",
    mumbai: "Mumbai @ 149,415 port",
    goa: "Goa @ 259,464",
    kochi: "Kochi @ 291,598 port",
    kavaratti: "Kavaratti @ 162,534",
    bengaluru: "Bengaluru @ 370,508",
    hyderabad: "Hyderabad @ 382,389",
    nagpur: "Nagpur @ 470,307",
    bhopal: "Bhopal @ 355,272",
    lucknow: "Lucknow @ 515,167",
    varanasi: "Varanasi @ 583,266",
    patna: "Patna @ 654,169",
    kolkata: "Kolkata @ 708,277 port",
    dhaka: "Dhaka @ 827,259",
    guwahati: "Guwahati @ 859,143",
    imphal: "Imphal @ 945,238",
    sittwe: "Sittwe @ 897,356",
    puri: "Puri @ 680,393",
    vizag: "Visakhapatnam @ 560,386",
    chennai: "Chennai @ 495,487",
    madurai: "Madurai @ 450,598",
    colombo: "Colombo @ 570,598",
    portblair: "Port Blair @ 851,507 port",
  },
  lanes: [
    "kolkata puri 3 plum ferry", "goa bengaluru 3 plum", "bengaluru hyderabad 3 open", "bengaluru hyderabad 3 amber",
    "goa kavaratti 3 open ferry", "dhaka sittwe 2 kelp", "srinagar delhi 2 jet", "mumbai kavaratti 2 jet ferry",
    "kochi bengaluru 2 azure", "nagpur vizag 3 open", "nagpur vizag 3 copper", "karachi bhuj 3 plum ferry",
    "chennai madurai 2 coral", "amritsar jaipur 2 jet", "delhi lucknow 3 amber", "delhi lucknow 3 open",
    "dhaka imphal 2 open", "jodhpur jaipur 3 copper", "ahmedabad bhopal 2 jet", "ahmedabad bhopal 2 kelp",
    "bhuj mumbai 3 open", "madurai colombo 2 open ferry", "delhi jaipur 2 open", "karachi jodhpur 3 azure",
    "hyderabad bhopal 2 copper", "hyderabad bhopal 2 plum", "lucknow varanasi 3 coral", "lucknow varanasi 3 azure",
    "vizag chennai 3 jet", "vizag chennai 3 pearl", "puri vizag 3 azure", "puri vizag 3 coral",
    "nagpur bhopal 2 open", "nagpur bhopal 2 amber", "varanasi patna 2 plum", "varanasi patna 2 jet",
    "nagpur varanasi 2 open", "nagpur varanasi 2 pearl", "hyderabad nagpur 3 open", "hyderabad nagpur 3 open",
    "dhaka guwahati 3 plum", "kolkata dhaka 2 azure", "bengaluru madurai 2 jet", "jodhpur bhuj 3 open",
    "jaipur bhopal 3 azure", "mumbai goa 2 coral", "patna kolkata 2 kelp", "varanasi vizag 3 amber",
    "varanasi vizag 3 kelp", "srinagar amritsar 2 pearl", "varanasi kolkata 3 open", "varanasi kolkata 3 open",
    "bengaluru chennai 3 open", "bengaluru chennai 3 copper", "imphal sittwe 3 copper", "guwahati imphal 3 pearl",
    "srinagar jaipur 3 plum", "amritsar jodhpur 3 open", "chennai colombo 3 open ferry", "goa kochi 3 copper",
    "ahmedabad mumbai 3 pearl", "lucknow patna 2 copper", "lucknow patna 2 open", "jaipur ahmedabad 3 coral",
    "kochi kavaratti 3 kelp ferry", "goa hyderabad 3 open", "nagpur lucknow 3 kelp", "nagpur lucknow 3 open",
    "bhuj ahmedabad 3 amber", "sittwe portblair 3 azure ferry", "kochi madurai 4 open", "delhi nagpur 4 coral",
    "delhi nagpur 4 open", "amritsar karachi 5 open", "dhaka puri 5 open", "puri portblair 5 pearl ferry",
    "patna guwahati 5 open", "sittwe puri 5 jet ferry", "puri colombo 5 amber ferry", "colombo portblair 6 kelp ferry",
  ],
  trips: [
    "bengaluru bhopal", "dhaka portblair", "kolkata guwahati", "mumbai kochi", "delhi varanasi", "lucknow puri",
    "amritsar hyderabad", "kavaratti madurai", "srinagar karachi", "jaipur patna", "bhuj nagpur", "ahmedabad vizag",
    "goa colombo", "jodhpur nagpur", "delhi mumbai", "varanasi madurai", "karachi kavaratti", "lucknow sittwe",
    "jaipur goa", "guwahati puri", "bhuj kochi", "amritsar patna", "bhopal colombo", "srinagar kolkata",
    "imphal vizag", "bengaluru portblair", "sittwe chennai", "ahmedabad dhaka", "imphal chennai", "hyderabad portblair",
    "delhi colombo", "kochi kolkata", "jodhpur puri", "bhuj dhaka", "jodhpur chennai", "amritsar imphal",
    "goa sittwe", "karachi guwahati",
  ],
});

/** By the number of grand tours; more than five count as five. */
export const TOUR_POINTS: readonly number[] = [0, 5, 10, 20, 30, 40];
const tourPoints = (tours: number) => TOUR_POINTS[Math.min(tours, TOUR_POINTS.length - 1)]!;

/** Locomotives that a ferry asks for: 1 on a route of up to 3 spaces, 2 on a longer one. The theme signs one space for each. */
export const ferryMoons = (lane: Pick<Lane, "length" | "tags">) => (lane.tags?.includes("ferry") ? (lane.length <= 3 ? 1 : 2) : 0);

/** Are there two ways from one place to the other that share no lane? */
export function twoWays(lanes: readonly Lane[], from: string, to: string): boolean {
  // Each lane carries one traveller. The second may turn the first back along a lane they used.
  const flow = new Map<Lane, string>(); // lane -> the end it is travelled towards
  for (let trip = 0; trip < 2; trip++) {
    const via = new Map<string, Lane | null>([[from, null]]);
    const queue = [from];
    while (queue.length > 0 && !via.has(to)) {
      const here = queue.shift()!;
      for (const lane of lanes) {
        if (lane.from !== here && lane.to !== here) continue;
        const next = lane.from === here ? lane.to : lane.from;
        if (via.has(next) || flow.get(lane) === next) continue;
        via.set(next, lane);
        queue.push(next);
      }
    }
    if (!via.has(to)) return false;
    for (let at = to; at !== from;) {
      const lane = via.get(at)!;
      if (flow.has(lane)) flow.delete(lane);
      else flow.set(lane, at);
      at = lane.from === at ? lane.to : lane.from;
    }
  }
  return true;
}

function toursOf(t: Table<unknown>, player: string, lanes: readonly Lane[]): number {
  return t.player(player).commissions.map((id) => t.commission(id))
    .filter((c) => [c.to, ...(c.options ?? []).map((o) => o.to)].some((to) => twoWays(lanes, c.from, to))).length;
}

const twist = defineTwist<null>({
  setup: () => null,
  payments(t, p, lane, options) {
    const moons = ferryMoons(lane);
    const ways = moons === 0 ? options : options.flatMap((o) => {
      if (o.cargo === "moon") return [o];
      const more = Math.max(0, moons - o.moonCount);
      return o.cargoCount - more < 1 ? [] : [{ ...o, cargoCount: o.cargoCount - more, moonCount: o.moonCount + more }];
    });
    // Closing a ring may turn commissions into grand tours: tell bots what that is worth.
    if (ways.length === 0 || !t.joined(p.id, lane.from, lane.to)) return ways;
    const mine = t.owned(p.id);
    const gain = tourPoints(toursOf(t, p.id, [...mine, lane])) - tourPoints(toursOf(t, p.id, mine));
    return gain > 0 ? ways.map((o) => ({ ...o, worth: (o.worth ?? 0) + gain })) : ways;
  },
  final: (t) => t.players.map((p) => ({ player: p.id, label: "Grand tours", points: tourPoints(toursOf(t, p.id, t.owned(p.id))) })),
  view(t, you) {
    const tours = toursOf(t, you, t.owned(you));
    return { tallies: [{ player: you, label: "Grand tours", value: `${tours} (${tourPoints(tours)} points)` }] };
  },
});

export const india: Expansion = {
  id: "india", name: "Monsoon Ferries", inspiredBy: "Map Collection 2: India",
  blurb: "Ferries need locomotives, and connecting a ticket two ways pays.",
  rules: [
    "Routes with a boat are ferries. At least 1 of the cards you pay must be a locomotive on a ferry of up to 3 spaces, and at least 2 on a longer one. The boats show how many. The rest is paid as usual, and more locomotives may stand in for other cards.",
    "A ticket is a grand tour if your routes connect its two cities by two separate ways that have no route in common. The two ways may meet at a city.",
    "Grand tours score extra at the end, besides the tickets themselves: 5 points for 1, 10 for 2, 20 for 3, 30 for 4, and 40 for 5 or more.",
    "You see your own grand tours beside your name. The others see them only at the end. The longest path scores 10 as usual.",
  ],
  players: { min: 2, max: 4 }, chart, twist,
};
