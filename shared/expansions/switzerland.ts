/**
 * Switzerland: tunnels through the Alps, locomotives that work only inside them, and tickets that end in any of
 * several neighbouring countries.
 */
import { CARGOES, type Commission } from "../chart.ts";
import { chartFrom, wayLength } from "../charting.ts";
import { defineTwist, type Expansion } from "../expansion.ts";
import { CARD_NAMES, type Card, type PaymentOption } from "../types.ts";

const plain = chartFrom({
  places: {
    basel: "Basel @ 372,118 port",
    schaffhausen: "Schaffhausen @ 565,72",
    kreuzlingen: "Kreuzlingen @ 712,82",
    winterthur: "Winterthur @ 655,145",
    zuerich: "Zürich @ 560,185 port",
    stgallen: "St. Gallen @ 790,142",
    olten: "Olten @ 452,182",
    delemont: "Delémont @ 292,172",
    chaux: "La Chaux-de-Fonds @ 185,222",
    neuchatel: "Neuchâtel @ 222,305",
    bern: "Bern @ 368,300",
    fribourg: "Fribourg @ 290,368",
    yverdon: "Yverdon @ 132,345",
    lausanne: "Lausanne @ 172,428",
    geneve: "Genève @ 80,520 port",
    martigny: "Martigny @ 235,540",
    sion: "Sion @ 335,505",
    brig: "Brig @ 455,480",
    zermatt: "Zermatt @ 430,590",
    interlaken: "Interlaken @ 435,382",
    luzern: "Luzern @ 520,285",
    wassen: "Wassen @ 585,388",
    pfaeffikon: "Pfäffikon @ 655,248",
    chur: "Chur @ 750,340 port",
    davos: "Davos @ 872,325",
    brusio: "Brusio @ 885,455",
    vaduz: "Vaduz @ 778,240",
    locarno: "Locarno @ 578,510",
    bellinzona: "Bellinzona @ 672,470",
    lugano: "Lugano @ 665,580 port",
    france: "France @ 62,250 border end",
    deutschland: "Deutschland @ 470,62 border end",
    oesterreich: "Österreich @ 915,205 border end",
    italia: "Italia @ 800,560 border end",
  },
  lanes: [
    "chaux neuchatel 1 open", "kreuzlingen winterthur 1 plum", "basel delemont 2 open tunnel", "basel olten 2 jet",
    "basel olten 2 plum", "bellinzona lugano 2 open tunnel", "bern fribourg 2 open", "bern fribourg 2 kelp",
    "bern interlaken 2 copper tunnel", "brig interlaken 2 open tunnel", "chur vaduz 2 jet", "schaffhausen deutschland 2 amber",
    "schaffhausen deutschland 2 coral", "neuchatel fribourg 2 azure", "kreuzlingen stgallen 2 open", "yverdon lausanne 2 open",
    "martigny sion 2 open tunnel", "neuchatel yverdon 2 coral", "zuerich olten 2 copper", "zuerich olten 2 coral",
    "winterthur zuerich 2 amber", "winterthur zuerich 2 open", "basel deutschland 3 copper", "wassen bellinzona 3 azure tunnel",
    "brig locarno 3 plum tunnel", "sion brig 3 kelp tunnel", "brig zermatt 3 open tunnel", "davos brusio 3 amber",
    "davos brusio 3 kelp", "delemont chaux 3 coral", "chaux france 3 open", "chur davos 3 pearl tunnel",
    "davos oesterreich 3 open", "davos oesterreich 3 jet", "olten deutschland 3 open", "yverdon france 3 copper",
    "lausanne geneve 3 open", "lausanne geneve 3 coral", "interlaken luzern 3 jet", "lausanne martigny 3 azure tunnel",
    "locarno lugano 3 pearl", "luzern wassen 3 pearl tunnel", "pfaeffikon vaduz 3 open", "zuerich pfaeffikon 3 jet",
    "zuerich pfaeffikon 3 pearl", "schaffhausen zuerich 3 kelp", "sion zermatt 3 jet tunnel", "chur bellinzona 4 open tunnel",
    "delemont bern 4 plum", "olten bern 4 pearl", "olten bern 4 amber", "brusio italia 4 coral",
    "brusio italia 4 open", "fribourg lausanne 4 plum", "fribourg lausanne 4 jet", "lugano italia 4 amber tunnel",
    "schaffhausen kreuzlingen 4 open", "luzern pfaeffikon 4 kelp", "luzern pfaeffikon 4 azure", "stgallen oesterreich 4 pearl",
    "vaduz oesterreich 4 coral", "winterthur stgallen 4 open", "winterthur stgallen 4 azure", "bellinzona italia 5 kelp",
    "brig wassen 5 copper tunnel", "wassen chur 5 amber tunnel", "geneve martigny 5 copper", "zermatt locarno 5 azure",
    "wassen pfaeffikon 5 open", "chur brusio 6 plum tunnel", "yverdon geneve 6 open",
  ],
  trips: [
    "stgallen neuchatel", "lausanne vaduz", "locarno geneve", "martigny basel", "kreuzlingen sion", "davos chaux",
    "olten brusio", "zermatt winterthur", "luzern lugano", "wassen fribourg", "zuerich brig", "bellinzona interlaken",
    "delemont pfaeffikon", "chur schaffhausen", "luzern yverdon", "bern bellinzona", "basel interlaken", "winterthur delemont",
    "locarno fribourg", "schaffhausen chaux", "pfaeffikon chur", "wassen lugano", "martigny neuchatel", "olten stgallen",
    "yverdon bern", "vaduz zuerich", "sion geneve", "zermatt interlaken", "chaux lausanne", "brig martigny",
    "lugano basel", "vaduz interlaken", "brusio luzern", "kreuzlingen bern",
  ],
});

/** Joining any one of the countries is enough. The first is the one worth least, which is also what failing costs. */
const abroad = (from: string, values: Record<string, number>): Commission => {
  const [least, ...others] = Object.entries(values).map(([to, value]) => ({ to, value })).sort((a, b) => a.value - b.value);
  return { id: `${from}>abroad`, from, ...least!, options: others };
};
/** Unverified: the published values of these commissions are not known to us, so each scores the length of the shortest way. */
const COUNTRIES = new Set(plain.islands.filter((i) => i.deadEnd).map((i) => i.id));
const measured = (from: string, countries: string[]) =>
  abroad(from, Object.fromEntries(countries.map((to) => [to, wayLength(plain.lanes, from, to, COUNTRIES)])));

const chart = {
  ...plain,
  commissions: [
    ...plain.commissions,
    // These two carry the values printed in the published rules.
    abroad("bern", { france: 5, deutschland: 6, italia: 8, oesterreich: 11 }),
    abroad("oesterreich", { deutschland: 5, italia: 6, france: 14 }),
    measured("zuerich", ["france", "oesterreich", "italia"]),
    measured("lausanne", ["deutschland", "oesterreich", "italia"]),
    measured("interlaken", ["france", "deutschland", "oesterreich", "italia"]),
    measured("chur", ["france", "deutschland", "italia"]),
    measured("bellinzona", ["france", "deutschland", "oesterreich"]),
    measured("france", ["deutschland", "oesterreich", "italia"]),
    measured("deutschland", ["france", "oesterreich", "italia"]),
    measured("italia", ["france", "deutschland", "oesterreich"]),
    measured("sion", ["deutschland", "oesterreich", "italia"]),
    measured("winterthur", ["france", "oesterreich", "italia"]),
  ],
};

const TRAINS = 40;
const TUNNEL = "tunnel";
const TURNED = 3;
const words = (cards: Card[]) => cards.map((c) => CARD_NAMES[c]).join(", ");

/** Rough chance that more than `spare` of the three cards match, for bots: about one card in eight is a locomotive. */
function risk(payment: PaymentOption, spare: number): number {
  const p = 1 / 8 + (payment.cargo === "moon" ? 0 : 7 / 8 / CARGOES.length), q = 1 - p;
  return [1 - q ** 3, 3 * p * p * q + p ** 3, p ** 3][spare] ?? 0;
}

/** Cards left after paying that could pay for matches. */
const spareFor = (hand: Record<Card, number>, { cargo, cargoCount, moonCount }: PaymentOption) =>
  cargo === "moon" ? hand.moon - cargoCount - moonCount : hand[cargo] - cargoCount + hand.moon - moonCount;

/** pile: the commissions nobody had been offered when the last turn ended. */
interface Data { pile: string[] }

export const switzerland: Expansion = {
  id: "switzerland", name: "Alpine Tunnels", inspiredBy: "Map Collection 2: Switzerland",
  blurb: "A tight mountain map for 2 or 3, with tunnels whose price you learn only once you dig.",
  rules: [
    `You start with ${TRAINS} trains and 5 tickets, of which you keep at least 2. Later you draw 3 and keep at least 1. Tickets you turn down, now or later, leave the game.`,
    "Locomotives can be spent only in tunnels. Every other route takes cards of one colour alone. In return, a face-up locomotive counts as an ordinary card: you may take it as your first or second card, or take two.",
    "Tunnels have dark edges and a small arch on each space. When you try to claim one, three cards are turned over from the deck. Each card of the colour you are paying with, and each locomotive, costs you one more card: that colour first, then locomotives. If you pay in locomotives alone, only locomotives match.",
    "If you can pay the extra cards, they are paid for you and the route is yours. If you cannot, the attempt fails: you keep your cards and your turn ends.",
    "Some tickets run to any of several neighbouring countries. Connect one of them to score its value; if you connect more than one, the best counts. If you connect none, you lose the lowest value.",
    "The neighbouring countries are dead ends: routes may end there, but never run through.",
    "With 3 players both routes of a double can be claimed, by different players. With 2 players only one of them can.",
    "The longest path scores 10 as usual.",
  ],
  players: { min: 2, max: 3 },
  chart,
  tuning: { lanterns: TRAINS, twinSeats: 3, moonPlain: true, moonWorth: 0.9, playOffer: 3, playKeep: 1, setupOffer: 5, setupKeep: 2 },
  twist: defineTwist<Data>({
    setup: (t) => ({ pile: [...t.pile] }),
    payments(_t, p, lane, options) {
      if (!lane.tags?.includes(TUNNEL)) return options.filter((o) => o.moonCount === 0 && o.cargo !== "moon");
      return options.map((o) => {
        const spare = Math.max(0, spareFor(p.hand, o));
        return {
          ...o,
          label: [o.label, spare > 0 ? `with ${spare} more to cover the tunnel` : "with nothing left to cover the tunnel"].filter(Boolean).join(", "),
          worth: (o.worth ?? 0) - 0.5 - 4 * risk(o, spare),
        };
      });
    },
    attempt(t, p, lane, payment) {
      if (!lane.tags?.includes(TUNNEL)) return true;
      const turned: Card[] = [];
      for (let i = 0; i < TURNED; i++) {
        const card = t.draw();
        if (card) turned.push(card);
      }
      for (const card of turned) t.discard(card);
      const extra = turned.filter((c) => c === payment.cargo || c === "moon").length;
      const name = `${t.island(lane.from).name} to ${t.island(lane.to).name}`;
      const shown = turned.length > 0 ? words(turned) : "no cards left";
      if (extra > spareFor(p.hand, payment)) {
        t.note(p.id, `could not finish the tunnel from ${name}: ${shown}, so ${extra} more to pay`);
        return false;
      }
      const cargo = payment.cargo === "moon" ? 0 : Math.min(extra, p.hand[payment.cargo] - payment.cargoCount);
      if (cargo > 0) t.spend(p, payment.cargo, cargo);
      if (extra > cargo) t.spend(p, "moon", extra - cargo);
      t.note(p.id, `dug the tunnel from ${name}: ${shown}, so ${extra === 0 ? "nothing" : extra} more to pay`);
      return true;
    },
    turnEnd(t) {
      // Commissions are offered from the top and turned down to the bottom, where they are taken out here.
      const { pile } = t.data;
      const unseen = new Set(t.pile[0] === pile[0] ? pile : pile.slice(t.tuning.playOffer));
      t.pile.splice(0, t.pile.length, ...t.pile.filter((id) => unseen.has(id)));
      t.data.pile = [...t.pile];
    },
  }),
};
