import { CARGOES, type Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARD_NAMES, type Card, type Choice, type PlayerId } from "../types.ts";
import { wantedLanes } from "./grand-ledger-kit.ts";

/** Four tickets for each member of the family, as in the published game. The journeys are our own. */
const FAMILY: Record<string, string[]> = {
  Dad: ["kitchen shed", "laundry hall", "beans hall", "shed piano"],
  Mom: ["trunk bed", "bath piano", "sewing bikes", "step letterbox"],
  "Big Sister": ["bunks stairs", "railway letterbox", "balcony sandpit", "treehouse kitchen"],
  "Baby Brother": ["hutch step", "attic sofa", "swing landing", "pond bath"],
};
const ROLES = Object.keys(FAMILY);

const chart = chartFrom({
  places: {
    // Under the roof
    trunk: "Old Trunk @ 438,122",
    skylight: "Skylight @ 590,55",
    attic: "Attic @ 590,152",
    railway: "Train Set @ 742,122 port",
    // Upstairs
    bunks: "Bunk Beds @ 312,232",
    bath: "Bathtub @ 440,268",
    landing: "Landing @ 566,254",
    bed: "Big Bed @ 690,232",
    sewing: "Sewing Box @ 806,282",
    balcony: "Balcony @ 920,196",
    // Downstairs
    laundry: "Laundry @ 300,372",
    kitchen: "Kitchen @ 418,420 port",
    stairs: "Stair Cubby @ 548,366",
    hall: "Hall @ 580,476",
    sofa: "Sofa @ 696,390",
    piano: "Piano @ 806,428",
    window: "Window Seat @ 924,352",
    // The garden
    treehouse: "Treehouse @ 118,110 port",
    swing: "Swing @ 200,232",
    line: "Clothesline @ 66,270",
    pond: "Frog Pond @ 84,404",
    shed: "Shed @ 196,462",
    hutch: "Rabbit Hutch @ 84,570",
    beans: "Bean Rows @ 236,590",
    step: "Back Step @ 376,560",
    door: "Front Door @ 512,592 port",
    letterbox: "Letterbox @ 664,590",
    sandpit: "Sandpit @ 794,572",
    bikes: "Bike Rack @ 926,548 port",
  },
  lanes: [
    // Under the roof
    "trunk skylight 4 open",
    "trunk attic 4 open",
    "skylight attic 2 pearl",
    "skylight railway 4 coral",
    "attic railway 4 azure",
    "trunk bunks 3 jet",
    "trunk bath 3 coral family",
    "attic landing 2 jet",
    "attic landing 2 open",
    "attic bed 2 amber",
    "railway bed 2 open",
    "railway sewing 4 open",
    "railway balcony 5 pearl",
    "trunk landing 3 open",
    // Upstairs
    "bunks bath 3 azure",
    "bath landing 3 kelp",
    "bath landing 3 open",
    "landing bed 2 azure",
    "landing bed 2 pearl",
    "bed sewing 2 coral",
    "sewing balcony 2 open",
    "treehouse trunk 6 amber",
    "treehouse bunks 5 kelp",
    // Between floors
    "bunks laundry 3 coral family",
    "bath laundry 3 amber",
    "bath kitchen 3 open",
    "bath stairs 3 pearl",
    "landing stairs 2 plum family",
    "bed stairs 4 jet",
    "bed sofa 3 copper family",
    "sewing sofa 3 kelp",
    "sewing piano 3 azure",
    "sewing window 2 copper",
    "balcony window 3 kelp family",
    // Downstairs
    "laundry kitchen 2 open",
    "laundry kitchen 2 pearl",
    "kitchen stairs 3 copper family",
    "kitchen stairs 3 open",
    "kitchen hall 4 jet",
    "stairs hall 2 open",
    "stairs sofa 3 amber",
    "hall sofa 3 azure",
    "sofa piano 3 pearl",
    "sofa piano 3 open",
    "piano window 3 jet family",
    // The garden
    "treehouse swing 3 plum family",
    "treehouse line 4 open",
    "swing line 3 open",
    "swing bunks 2 copper",
    "swing laundry 4 open",
    "swing pond 4 open",
    "line pond 3 open",
    "pond shed 3 pearl family",
    "pond hutch 4 open",
    "shed laundry 3 jet",
    "shed hutch 3 kelp",
    "shed beans 3 plum",
    "hutch beans 4 copper",
    "shed step 5 open",
    "beans step 3 open",
    "step kitchen 3 coral",
    "step kitchen 3 plum",
    "step door 3 amber family",
    "hall door 3 open",
    "hall door 3 copper",
    "hall letterbox 3 plum",
    "door letterbox 4 azure family",
    "sofa letterbox 5 plum",
    "letterbox sandpit 3 amber family",
    "piano sandpit 3 open",
    "piano sandpit 3 kelp",
    "piano bikes 3 copper",
    "sandpit bikes 3 open",
    "window bikes 4 coral",
  ],
  trips: [
    ...Object.values(FAMILY).flat(),
    "bunks kitchen", "landing kitchen", "skylight sewing", "bath sofa", "swing shed", "stairs letterbox",
    "sofa window", "line laundry", "balcony sofa", "bed piano", "trunk hall", "skylight door",
    "laundry sofa", "attic step", "treehouse sofa", "line landing", "hutch stairs", "railway kitchen", "trunk bikes",
    "pond bed", "treehouse sandpit", "hutch balcony", "line railway", "beans window",
    "pond sofa", "laundry window", "skylight stairs", "beans bed", "treehouse attic", "trunk letterbox",
  ],
});

const TRAINS = 32;
/** Tickets for one's own role, out of the four; the others dealt are ordinary ones. */
const OWN = 2;

interface House {
  /** Trains each player has on a family route, by route, in the order they joined it. */
  trains: Record<string, [PlayerId, number][]>;
  roles: Record<PlayerId, string>;
  /** Every ticket dealt at the start: those nobody kept leave the game. Empty once that is done. */
  dealt: string[];
}
type Rooms = Table<House>;

const isFamily = (lane: Lane) => lane.tags?.includes("family") ?? false;
const onRoute = (t: Rooms, lane: string) => t.data.trains[lane] ?? [];
const room = (t: Rooms, lane: Lane) => lane.length - onRoute(t, lane.id).reduce((sum, [, n]) => sum + n, 0);

/** Cards for a number of spaces: the route's colour first (or the colour held most), then locomotives. Null if there are too few. */
function fare(p: PlayerState, lane: Lane, spaces: number): { card: Card; count: number }[] | null {
  const colour = lane.cargo ?? CARGOES.reduce((a, b) => (p.hand[b] > p.hand[a] ? b : a));
  const plain = Math.min(p.hand[colour], spaces);
  if (spaces - plain > p.hand.moon) return null;
  return [{ card: colour, count: plain }, { card: "moon" as const, count: spaces - plain }].filter((x) => x.count > 0);
}

const names = (all: string[]) => (all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`);

const twist = defineTwist<House>({
  setup(t) {
    const roles = t.shuffle(ROLES), dealt: string[] = [];
    // Take every family ticket out, then deal each player two of their own and fill up with ordinary ones.
    const own = new Map(ROLES.map((r) => [r, t.shuffle(FAMILY[r]!.map((trip) => trip.replace(" ", ">")))]));
    const family = new Set([...own.values()].flat());
    const plain = [...t.players.flatMap((p) => p.offer ?? []), ...t.pile].filter((id) => !family.has(id));
    for (const [i, p] of t.players.entries()) {
      p.offer = [...own.get(roles[i]!)!.slice(0, OWN), ...plain.splice(0, t.tuning.setupOffer - OWN)];
      dealt.push(...p.offer);
    }
    t.pile.splice(0, t.pile.length, ...plain);
    return { trains: {}, dealt, roles: Object.fromEntries(t.players.map((p, i) => [p.id, roles[i]!])) };
  },
  blocked: (_t, _p, lane) => (isFamily(lane) ? { why: "A family route fills up train by train: use the family route choices." } : null),
  choices(t, p): Choice[] {
    if (t.phase !== "playing" || t.current.id !== p.id) return [];
    const most = t.players.length === 2 ? 2 : 1;
    // To a bot a family route is as long as the room left on it.
    const wanted = wantedLanes(t, p.id, (l) => (isFamily(l) ? room(t, l) : l.length) + 0.6);
    return t.chart.lanes.filter((l) => isFamily(l) && t.lit[l.id] === undefined).flatMap((l) =>
      Array.from({ length: Math.min(most, room(t, l), p.lanterns) }, (_, i) => i + 1).flatMap((spaces): Choice[] => {
        const cards = fare(p, l, spaces);
        if (!cards) return [];
        const mine = onRoute(t, l.id).find(([who]) => who === p.id)?.[1] ?? 0;
        return [{
          id: `${l.id} ${spaces}`, label: `${t.island(l.from).name} to ${t.island(l.to).name}: ${spaces} train${spaces === 1 ? "" : "s"}`,
          detail: `Pay ${names(cards.map(({ card, count }) => `${count} ${CARD_NAMES[card]}`))}. ${room(t, l)} of ${l.length} spaces free${mine > 0 ? `, ${mine} yours` : ""}.`,
          group: "Join a family route", at: l.id, endsTurn: true, worth: wanted.has(l.id) ? 4.5 + spaces / 10 : spaces / 2,
        }];
      })).sort((a, b) => b.worth - a.worth);
  },
  choose(t, p, id) {
    const [route, count] = id.split(" ") as [string, string];
    const lane = t.lane(route), spaces = Number(count);
    for (const { card, count: n } of fare(p, lane, spaces)!) t.spend(p, card, n);
    p.lanterns -= spaces;
    p.lanePoints += spaces;
    const on = t.data.trains[route] ??= [];
    const mine = on.find(([who]) => who === p.id);
    if (mine) mine[1] += spaces;
    else on.push([p.id, spaces]);
    const full = room(t, lane) === 0;
    // A full route is shown in the colour of whoever has the most trains on it; it belongs to all of them.
    if (full) t.lit[route] = [...on].sort((a, b) => b[1] - a[1])[0]![0];
    t.note(p.id, `put ${spaces} train${spaces === 1 ? "" : "s"} on the family route from ${t.island(lane.from).name} to ${t.island(lane.to).name}${full ? ", which is now full" : ""}`);
  },
  shared: (t, player) => Object.keys(t.data.trains).filter((id) => onRoute(t, id).some(([who]) => who === player)),
  turnEnd(t) {
    if (t.data.dealt.length === 0) return;
    const gone = new Set(t.data.dealt);
    t.pile.splice(0, t.pile.length, ...t.pile.filter((id) => !gone.has(id)));
    t.data.dealt = [];
  },
  view: (t, you) => ({
    ...(t.phase === "setup" && { status: `You are ${t.data.roles[you]}: the first ${OWN} tickets are your own family tickets.` }),
    tallies: t.players.map((p) => ({ player: p.id, label: "plays", value: t.data.roles[p.id]! })),
    marks: Object.entries(t.data.trains).map(([at, on]) => ({
      at, text: `${t.lane(at).length - room(t, t.lane(at))}/${t.lane(at).length}`,
      title: `Family route, trains so far: ${names(on.map(([who, n]) => `${who === you ? "you" : t.player(who).name} ${n}`))}`,
      ...(on.some(([who]) => who === you) && { owner: you }),
    })),
  }),
});

export const stayAtHome: Expansion = {
  id: "stay-at-home", name: "The Long Rainy Day", inspiredBy: "Stay at Home",
  blurb: "One big house, from the skylight to the rabbit hutch, with family routes that everyone fills together.",
  rules: [
    `Everyone has ${TRAINS} trains and is one of the family. You are dealt ${OWN} of your own four family tickets and 2 ordinary ones, and keep at least 2. Tickets not kept leave the game.`,
    "Family routes are drawn on a pink ribbon. Nobody claims one whole. As your turn you may put one train on a space of a family route: it costs one card of its colour, or a locomotive, and scores 1 point. You may do so again on later turns. With two players you may put one or two trains there in a turn, for a card and a point each.",
    "Once a family route is full, everyone with at least one train on it can use it for their tickets. A family route that is not full joins nothing.",
    "With two players only one route of a double can be claimed. With three or four both can, by different players.",
    "There is no bonus for the longest path.",
  ],
  players: { min: 2, max: 4 }, tuning: { lanterns: TRAINS, setupOffer: 4, setupKeep: 2, pathPoints: 0, twinSeats: 3 }, chart, twist,
};
