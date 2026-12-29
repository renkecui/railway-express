/**
 * Switzerland: tunnels through the Alps, moonlight that works only inside them, and commissions that end in any of
 * several neighbouring countries.
 */
import { CARGOES, type Commission } from "../chart.ts";
import { chartFrom, wayLength } from "../charting.ts";
import { defineTwist, STANDARD, type Expansion } from "../expansion.ts";
import type { Card, PaymentOption } from "../types.ts";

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
    france: "France @ 62,250 border",
    deutschland: "Deutschland @ 470,62 border",
    oesterreich: "Österreich @ 915,205 border",
    italia: "Italia @ 800,560 border",
  },
  lanes: [
    "kreuzlingen winterthur 1 azure", "chaux neuchatel 1 azure shoal", "yverdon lausanne 2 pearl", "neuchatel fribourg 2 pearl",
    "schaffhausen deutschland 2 open", "basel delemont 2 open tunnel", "kreuzlingen stgallen 2 open", "neuchatel yverdon 2 open",
    "brig interlaken 2 open tunnel", "basel olten 2 kelp", "basel olten 2 amber", "winterthur zuerich 2 coral",
    "winterthur zuerich 2 plum", "bern fribourg 2 open", "bern fribourg 2 open", "chur vaduz 2 plum",
    "bern interlaken 2 amber tunnel", "martigny sion 2 open tunnel", "zuerich olten 2 open", "zuerich olten 2 open",
    "bellinzona lugano 2 azure tunnel", "locarno lugano 3 pearl", "brig zermatt 3 coral tunnel", "basel deutschland 3 coral",
    "schaffhausen zuerich 3 kelp", "zuerich pfaeffikon 3 azure", "zuerich pfaeffikon 3 pearl", "yverdon france 3 coral shoal",
    "delemont chaux 3 pearl shoal", "wassen bellinzona 3 plum tunnel", "olten deutschland 3 azure", "luzern wassen 3 pearl tunnel",
    "sion brig 3 plum tunnel", "chur davos 3 open tunnel", "pfaeffikon vaduz 3 amber shoal", "chaux france 3 open",
    "brig locarno 3 open tunnel", "davos oesterreich 3 kelp shoal", "sion zermatt 3 open tunnel", "lausanne martigny 3 azure tunnel",
    "interlaken luzern 3 kelp shoal", "lausanne geneve 3 open", "lausanne geneve 3 open", "davos brusio 3 amber shoal",
    "fribourg lausanne 4 amber", "fribourg lausanne 4 plum", "winterthur stgallen 4 open", "winterthur stgallen 4 pearl",
    "brusio italia 4 coral shoal", "lugano italia 4 open tunnel", "luzern pfaeffikon 4 coral", "luzern pfaeffikon 4 open",
    "stgallen oesterreich 4 azure", "vaduz oesterreich 4 open", "olten bern 4 pearl", "olten bern 4 plum",
    "schaffhausen kreuzlingen 4 amber", "delemont bern 4 kelp shoal", "chur bellinzona 4 kelp tunnel", "geneve martigny 5 amber",
    "bellinzona italia 5 open", "wassen pfaeffikon 5 open shoal", "brig wassen 5 kelp tunnel", "zermatt locarno 5 plum",
    "wassen chur 5 coral tunnel", "chur brusio 6 open tunnel", "yverdon geneve 6 azure",
  ],
  trips: [
    "stgallen neuchatel", "lausanne vaduz", "locarno geneve", "martigny basel", "kreuzlingen sion", "davos chaux",
    "olten brusio", "zermatt winterthur", "luzern lugano", "wassen fribourg", "zuerich brig", "bellinzona interlaken",
    "delemont pfaeffikon", "chur schaffhausen", "luzern yverdon", "bern bellinzona", "basel interlaken", "winterthur delemont",
    "locarno fribourg", "schaffhausen chaux", "pfaeffikon chur", "wassen lugano", "martigny neuchatel", "olten stgallen",
    "yverdon bern", "vaduz zuerich", "sion geneve", "zermatt interlaken", "chaux lausanne", "brig martigny",
  ],
});

/** Joining any one of the countries is enough. The first is the one worth least, which is also what failing costs. */
const abroad = (from: string, values: Record<string, number>): Commission => {
  const [least, ...others] = Object.entries(values).map(([to, value]) => ({ to, value })).sort((a, b) => a.value - b.value);
  return { id: `${from}>abroad`, from, ...least!, options: others };
};
/** Unverified: the published values of these commissions are not known to us, so each scores the length of the shortest way. */
const measured = (from: string, countries: string[]) =>
  abroad(from, Object.fromEntries(countries.map((to) => [to, wayLength(plain.lanes, from, to)])));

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
  ],
};

/** 40 pieces for the 45 of the base game. */
const LANTERNS = Math.round((STANDARD.lanterns * 40) / 45);
const TUNNEL = "tunnel";
const TURNED = 3;
const words = (cards: Card[]) => cards.map((c) => (c === "moon" ? "moonlight" : c)).join(", ");

/** Rough chance that more than `spare` of the three cards match, for bots: about one card in eight is moonlight. */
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
  blurb: "A tight mountain chart for 2 or 3, with tunnels whose price you learn only once you dig.",
  rules: [
    `You start with ${LANTERNS} lanterns and 5 commissions, of which you keep at least 2. Commissions you turn down, now or later, leave the game.`,
    "Moonlight can be spent only on tunnel lanes. Every other lane takes real cargo alone.",
    "Tunnel lanes have dark openings for spaces. When you try to light one, three cards are turned over from the deck. Each card that matches the cargo you are paying with, and each moonlight, costs you one more card: that cargo first, then moonlight. If you pay in moonlight alone, only moonlight matches.",
    "If you can pay the extra cards, they are paid for you and the lane is lit. If you cannot, the attempt fails: you keep your cards and your turn ends.",
    "Some commissions run to any of several neighbouring countries. Join one of them to score its value; if you join more than one, the best counts. If you join none, you lose the lowest value.",
    "The longest path scores 10 as usual.",
  ],
  players: { min: 2, max: 3 },
  chart,
  tuning: { lanterns: LANTERNS, playOffer: 3, playKeep: 1, setupOffer: 5, setupKeep: 2 },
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
