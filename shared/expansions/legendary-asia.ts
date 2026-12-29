/** Cloud Passes: mountain routes that use up extra trains and pay for them. */
import type { Chart, Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion } from "../expansion.ts";

const chart: Chart = chartFrom({
  places: {
    leh: "Leh @ 54,178 port",
    kathmandu: "Kathmandu @ 114,287",
    lhasa: "Lhasa @ 236,267",
    kolkata: "Kolkata @ 146,407",
    golmud: "Golmud @ 254,144",
    hami: "Hami @ 171,52",
    irkutsk: "Irkutsk @ 406,52",
    ulaanbaatar: "Ulaanbaatar @ 520,98",
    harbin: "Harbin @ 769,52 port",
    vladivostok: "Vladivostok @ 890,78",
    tokyo: "Tokyo @ 952,185 port",
    kagoshima: "Kagoshima @ 869,278",
    seoul: "Seoul @ 805,171",
    beijing: "Beijing @ 656,74",
    xining: "Xining @ 375,172",
    chengdu: "Chengdu @ 479,239",
    wuhan: "Wuhan @ 594,193",
    shanghai: "Shanghai @ 706,246",
    guangzhou: "Guangzhou @ 653,344 port",
    taipei: "Taipei @ 766,352",
    kunming: "Kunming @ 385,332",
    hanoi: "Hanoi @ 510,364",
    mandalay: "Mandalay @ 268,387",
    yangon: "Yangon @ 258,510",
    bangkok: "Bangkok @ 370,457",
    saigon: "Saigon @ 493,475",
    manila: "Manila @ 711,462",
    brunei: "Brunei @ 618,544",
    singapore: "Singapore @ 383,581 port",
    jakarta: "Jakarta @ 506,598",
    makassar: "Makassar @ 735,584",
  },
  lanes: [
    "mandalay yangon 3 coral", "mandalay yangon 3 jet", "taipei manila 2 open", "taipei manila 2 copper",
    "kathmandu lhasa 2 coral pass", "kolkata mandalay 2 copper pass", "brunei makassar 2 open", "vladivostok tokyo 3 pearl",
    "saigon jakarta 3 open", "saigon jakarta 3 jet", "hanoi saigon 2 kelp", "hanoi saigon 2 coral",
    "mandalay bangkok 3 azure", "mandalay bangkok 3 open", "xining chengdu 2 amber pass", "harbin vladivostok 3 open",
    "chengdu wuhan 2 coral", "chengdu wuhan 2 pearl", "golmud hami 3 open", "yangon bangkok 3 open",
    "yangon bangkok 3 open", "irkutsk xining 3 open", "irkutsk xining 3 open", "shanghai guangzhou 3 open",
    "shanghai guangzhou 3 kelp", "irkutsk ulaanbaatar 3 azure", "irkutsk ulaanbaatar 3 open", "manila brunei 2 coral",
    "manila brunei 2 amber", "guangzhou taipei 3 plum", "guangzhou taipei 3 coral", "kagoshima taipei 2 kelp",
    "chengdu hanoi 2 jet", "chengdu hanoi 2 azure", "singapore jakarta 2 azure", "kathmandu kolkata 3 amber pass",
    "seoul shanghai 2 open", "lhasa golmud 3 azure pass", "harbin seoul 3 open", "ulaanbaatar beijing 3 open",
    "ulaanbaatar beijing 3 jet", "beijing wuhan 2 kelp", "beijing wuhan 2 azure", "brunei jakarta 3 copper",
    "brunei jakarta 3 pearl", "manila makassar 2 kelp", "leh kathmandu 3 kelp pass", "harbin beijing 2 copper",
    "ulaanbaatar wuhan 3 jet", "ulaanbaatar wuhan 3 amber", "tokyo kagoshima 3 open", "kagoshima seoul 3 plum",
    "guangzhou manila 3 pearl", "guangzhou manila 3 jet", "bangkok singapore 3 plum", "bangkok singapore 3 pearl",
    "kunming bangkok 3 jet", "kunming bangkok 3 amber", "vladivostok seoul 3 open", "shanghai taipei 3 azure",
    "shanghai taipei 3 amber", "kunming mandalay 3 pearl pass", "kunming hanoi 3 open", "kunming hanoi 3 copper",
    "yangon singapore 3 amber", "tokyo seoul 3 open", "kolkata yangon 3 open", "saigon singapore 3 amber",
    "saigon singapore 3 open", "ulaanbaatar chengdu 3 open", "ulaanbaatar chengdu 3 open", "xining kunming 4 plum pass",
    "lhasa kunming 3 kelp pass", "kagoshima shanghai 4 open", "lhasa kolkata 4 open pass", "ulaanbaatar xining 3 copper",
    "ulaanbaatar xining 3 coral", "leh hami 3 azure", "wuhan hanoi 4 plum", "wuhan hanoi 4 copper",
    "golmud irkutsk 4 pearl", "seoul beijing 4 open", "guangzhou brunei 4 open", "guangzhou brunei 4 open",
    "guangzhou saigon 4 open", "guangzhou saigon 4 copper", "kathmandu golmud 4 open pass", "leh golmud 5 plum pass",
    "jakarta makassar 5 coral", "hami irkutsk 5 kelp",
  ],
  trips: [
    "xining kunming", "wuhan hanoi", "chengdu saigon", "kathmandu golmud", "taipei makassar", "bangkok jakarta",
    "hami irkutsk", "vladivostok kagoshima", "harbin tokyo", "lhasa mandalay", "ulaanbaatar seoul", "guangzhou singapore",
    "shanghai brunei", "harbin taipei", "mandalay saigon", "kathmandu irkutsk", "hami xining", "leh yangon",
    "tokyo brunei", "golmud bangkok", "kolkata chengdu", "yangon makassar", "vladivostok manila", "wuhan guangzhou",
    "lhasa ulaanbaatar", "beijing manila", "beijing jakarta", "shanghai kunming", "tokyo hanoi", "leh chengdu",
    "seoul kunming", "irkutsk guangzhou", "vladivostok singapore", "lhasa makassar", "kolkata kagoshima", "hami shanghai",
    "leh seoul", "kathmandu kagoshima",
  ],
});

const POINTS_PER_LOST_TRAIN = 2;
const EXPLORER_POINTS = 10;

/** Trains lost on the way over: 1 on a pass of up to 3 spaces, 2 on a longer one. The theme draws one peak for each. */
export const crossings = (lane: Pick<Lane, "length" | "tags">) => (lane.tags?.includes("pass") ? (lane.length <= 3 ? 1 : 2) : 0);
const trains = (n: number) => `${n} train${n === 1 ? "" : "s"}`;

const twist = defineTwist<Record<string, number>>({
  setup: (t) => Object.fromEntries(t.players.map((p) => [p.id, 0])),
  lanterns: (_t, _p, lane, count) => count + crossings(lane),
  points: (_t, _p, lane, _payment, points) => points + crossings(lane) * POINTS_PER_LOST_TRAIN,
  payments(_t, _p, lane, options) {
    const lost = crossings(lane);
    if (lost === 0) return options;
    const label = `and lose ${trains(lost)} for ${lost * POINTS_PER_LOST_TRAIN} points`;
    // A lost train scores 2, but would have been worth about 1.3 on a route.
    return options.map((o) => ({ ...o, label: o.label ? `${o.label}, ${label}` : label, worth: (o.worth ?? 0) + 0.7 * lost }));
  },
  lit(t, p, lane) {
    const lost = crossings(lane);
    if (lost === 0) return;
    t.data[p.id] = (t.data[p.id] ?? 0) + lost;
    t.note(p.id, `lost ${trains(lost)} in the mountains for ${lost * POINTS_PER_LOST_TRAIN} points`);
  },
  final(t) {
    const sizes = t.players.map((p) => Math.max(0, ...t.groups(p.id).map((g) => g.size)));
    const widest = Math.max(...sizes);
    return t.players.map((p, i) => ({ player: p.id, label: "Most cities connected", points: widest > 0 && sizes[i] === widest ? EXPLORER_POINTS : 0 }));
  },
  view: (t) => ({
    tallies: t.players.flatMap((p) => [
      { player: p.id, label: "Connected cities", value: Math.max(0, ...t.groups(p.id).map((g) => g.size)) },
      { player: p.id, label: "Lost in the mountains", value: t.data[p.id] ?? 0 },
    ]),
  }),
});

export const legendaryAsia: Expansion = {
  id: "legendary-asia", name: "Cloud Passes", inspiredBy: "Map Collection 1: Legendary Asia",
  blurb: "High passes use up extra trains, and every train lost scores.",
  rules: [
    "Routes marked with peaks are passes. Claiming one uses up trains from your supply beyond the route's length: 1 more on a pass of up to 3 spaces, 2 more on a longer one. You pay cards for the length only.",
    "Every train lost this way scores 2 points at once, on top of the route's own points. You need enough trains for the route and the loss together.",
    "Passes empty your supply sooner, so they also bring the end of the game nearer.",
    "There is no bonus for the longest path. Instead, the player with the most cities connected in one network scores 10 points. All tied players score.",
  ],
  players: { min: 2, max: 5 }, tuning: { pathPoints: 0 }, chart, twist,
};
