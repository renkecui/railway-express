/** Nederland: every route has a bridge toll, paid to the bank or to the owner of the route beside it. */
import type { Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerId } from "../types.ts";

const TOP_TOLL = 4;
/** Our own measure: the published tolls are printed lane by lane on a board we do not copy. */
const tollOf = (lane: Lane) => Math.min(TOP_TOLL, lane.length);

const plain = chartFrom({
  places: {
    texel: "Texel @ 415,72",
    denhelder: "Den Helder @ 368,158 port",
    harlingen: "Harlingen @ 542,108",
    leeuwarden: "Leeuwarden @ 655,82",
    groningen: "Groningen @ 815,88 port",
    sneek: "Sneek @ 645,178",
    assen: "Assen @ 808,182",
    emmen: "Emmen @ 922,215",
    zwolle: "Zwolle @ 722,270",
    lelystad: "Lelystad @ 585,250",
    alkmaar: "Alkmaar @ 345,250",
    hoorn: "Hoorn @ 455,215",
    amsterdam: "Amsterdam @ 440,308 port",
    haarlem: "Haarlem @ 338,335",
    leiden: "Leiden @ 282,402",
    denhaag: "Den Haag @ 182,405",
    rotterdam: "Rotterdam @ 245,490 port",
    gouda: "Gouda @ 352,465",
    utrecht: "Utrecht @ 452,408",
    amersfoort: "Amersfoort @ 552,345",
    apeldoorn: "Apeldoorn @ 672,350",
    enschede: "Enschede @ 905,340",
    arnhem: "Arnhem @ 632,432",
    nijmegen: "Nijmegen @ 705,498",
    winterswijk: "Winterswijk @ 815,430",
    denbosch: "Den Bosch @ 518,498",
    breda: "Breda @ 390,555",
    eindhoven: "Eindhoven @ 565,582",
    venlo: "Venlo @ 790,560",
    maastricht: "Maastricht @ 690,600 port",
    middelburg: "Middelburg @ 62,505",
    terneuzen: "Terneuzen @ 150,592",
    zierikzee: "Zierikzee @ 142,478",
    antwerpen: "Antwerpen @ 270,592",
  },
  lanes: [
    "alkmaar haarlem 1 jet", "apeldoorn arnhem 1 kelp", "apeldoorn arnhem 1 plum", "denhaag zierikzee 1 kelp",
    "haarlem leiden 1 copper", "haarlem leiden 1 open", "middelburg zierikzee 1 coral", "denhelder alkmaar 2 kelp",
    "lelystad amersfoort 2 plum", "lelystad amersfoort 2 jet", "amsterdam haarlem 2 coral", "amsterdam haarlem 2 plum",
    "hoorn amsterdam 2 pearl", "hoorn amsterdam 2 open", "amsterdam utrecht 2 jet", "amsterdam utrecht 2 open",
    "rotterdam antwerpen 2 coral", "rotterdam antwerpen 2 plum", "zwolle apeldoorn 2 amber", "zwolle apeldoorn 2 copper",
    "arnhem nijmegen 2 amber", "arnhem nijmegen 2 azure", "groningen assen 2 jet", "groningen assen 2 open",
    "gouda breda 2 kelp", "gouda breda 2 open", "denbosch eindhoven 2 pearl", "denbosch eindhoven 2 kelp",
    "leiden denhaag 2 coral", "leiden denhaag 2 amber", "denhaag rotterdam 2 azure", "denhelder hoorn 2 amber",
    "texel denhelder 2 coral", "texel denhelder 2 open", "leiden gouda 2 jet", "leiden gouda 2 plum",
    "rotterdam gouda 2 amber", "rotterdam gouda 2 copper", "leeuwarden sneek 2 azure", "leeuwarden sneek 2 amber",
    "leiden rotterdam 2 pearl", "sneek lelystad 2 copper", "sneek lelystad 2 pearl", "nijmegen maastricht 2 pearl",
    "nijmegen maastricht 2 jet", "venlo maastricht 2 azure", "nijmegen venlo 2 coral", "rotterdam zierikzee 2 jet",
    "alkmaar hoorn 3 open", "amsterdam amersfoort 3 azure", "amsterdam amersfoort 3 open", "amersfoort apeldoorn 3 coral",
    "amersfoort apeldoorn 3 pearl", "utrecht amersfoort 3 open", "utrecht amersfoort 3 copper", "breda antwerpen 3 copper",
    "breda antwerpen 3 amber", "terneuzen antwerpen 3 open", "terneuzen antwerpen 3 kelp", "assen emmen 3 open",
    "assen emmen 3 kelp", "assen zwolle 3 plum", "assen zwolle 3 azure", "utrecht denbosch 3 azure",
    "utrecht denbosch 3 open", "eindhoven maastricht 3 coral", "eindhoven maastricht 3 copper", "emmen enschede 3 pearl",
    "emmen enschede 3 open", "enschede winterswijk 3 copper", "enschede winterswijk 3 plum", "gouda utrecht 3 coral",
    "gouda utrecht 3 pearl", "harlingen leeuwarden 3 open", "harlingen leeuwarden 3 open", "middelburg terneuzen 3 open",
    "sneek zwolle 3 jet", "sneek zwolle 3 open", "terneuzen zierikzee 3 azure", "arnhem denbosch 4 open",
    "denbosch breda 4 coral", "denbosch breda 4 jet", "harlingen hoorn 4 plum", "harlingen hoorn 4 jet",
    "texel harlingen 4 amber", "texel harlingen 4 kelp", "lelystad hoorn 4 azure", "lelystad hoorn 4 coral",
    "texel hoorn 4 copper", "zwolle lelystad 4 open", "winterswijk venlo 4 jet", "winterswijk venlo 4 open",
    "lelystad amsterdam 5 amber", "lelystad amsterdam 5 kelp", "apeldoorn winterswijk 5 azure", "groningen emmen 5 amber",
    "leeuwarden groningen 5 pearl", "leeuwarden groningen 5 plum", "breda eindhoven 6 open", "nijmegen denbosch 6 copper",
    "nijmegen denbosch 6 plum", "zwolle enschede 6 kelp", "zwolle enschede 6 pearl",
  ],
  trips: [
    "rotterdam winterswijk", "zierikzee groningen", "denhaag nijmegen", "enschede texel", "terneuzen harlingen", "middelburg leeuwarden",
    "venlo haarlem", "maastricht denhelder", "assen gouda", "emmen amsterdam", "sneek antwerpen", "enschede utrecht",
    "emmen hoorn", "winterswijk breda", "eindhoven lelystad", "alkmaar denbosch", "zwolle leiden", "harlingen arnhem",
    "zierikzee amersfoort", "hoorn apeldoorn", "lelystad middelburg", "zwolle amsterdam", "arnhem leiden", "alkmaar sneek",
    "terneuzen denhelder", "amersfoort venlo", "nijmegen leeuwarden", "texel denhaag", "apeldoorn groningen", "eindhoven utrecht",
    "breda rotterdam", "maastricht denbosch", "antwerpen gouda", "assen lelystad", "haarlem texel", "gouda terneuzen",
    "utrecht hoorn", "antwerpen denbosch", "breda leiden", "zwolle amersfoort",
    "leeuwarden utrecht", "nijmegen haarlem", "emmen arnhem", "denhelder rotterdam",
  ],
});
/** The toll is a tag as well, so that the chart can name it. */
const chart = { ...plain, lanes: plain.lanes.map((l): Lane => ({ ...l, tags: [`toll-${tollOf(l)}`] })) };

const TRAINS = 40;
const TOKENS = 30;
const LOAN_COST = 5;
/** The published bonus by place, for each number of players. */
const BONUS: Record<number, number[]> = { 2: [35, 0], 3: [55, 35, 0], 4: [55, 35, 20, 0], 5: [55, 35, 20, 10, 0] };

interface Data { tokens: Record<PlayerId, number>; loans: Record<PlayerId, number> }

/** Who is paid for this lane: the owner of its twin, or null for the bank. */
function payeeOf(t: Table<Data>, lane: Lane): PlayerId | null {
  const twin = t.lanesAt(lane.from).find((l) => l.id !== lane.id && (l.from === lane.to || l.to === lane.to));
  return (twin && t.lit[twin.id]) ?? null;
}

export const nederland: Expansion = {
  id: "nederland", name: "Bridges of Nederland", inspiredBy: "Map Collection 4: Nederland",
  blurb: "Pay a toll at every bridge, take tolls from whoever follows you, and keep some tokens back.",
  rules: [
    `You start with ${TRAINS} trains and 5 tickets, of which you keep at least 3. Whenever you take more, you draw 4 and keep at least 1.`,
    "Everyone starts with 30 toll tokens. The toll of a route is its length, but never more than 4. The spaces with orange points on a route count its toll. Only you see how many tokens you have left.",
    "When you claim a route you also pay its toll, to the bank. If the route beside it is already claimed, you pay the toll to that route's owner instead.",
    "Most cities are joined by double routes. Both routes of a double can be claimed at any number of players, but never both by the same player.",
    `If you do not have enough tokens for a toll, you take a loan: it covers the whole toll and you keep the tokens you have. Each loan costs you ${LOAN_COST} points at the end and cannot be paid back.`,
    "At the end, players without a loan are ranked by the tokens they have left. With 5 players the places score 55, 35, 20, 10 and 0; with 4 players 55, 35, 20 and 0; with 3 players 55, 35 and 0; with 2 players 35 and 0. Tied players all score the higher place. A player with a loan gets none of this.",
    "There is no bonus for the longest path.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { lanterns: TRAINS, twinSeats: 2, setupOffer: 5, setupKeep: 3, playOffer: 4, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup: ({ players }) => ({
      tokens: Object.fromEntries(players.map((p) => [p.id, TOKENS])),
      loans: Object.fromEntries(players.map((p) => [p.id, 0])),
    }),
    payments(t, p, lane, options) {
      const toll = tollOf(lane), payee = payeeOf(t, lane);
      const loan = t.data.tokens[p.id]! < toll;
      const label = `toll of ${toll} to ${payee === null ? "the bank" : t.player(payee).name}${loan ? `, on a loan that costs ${LOAN_COST} points` : ""}`;
      // The first loan also gives up a share of the bonus.
      const cost = loan ? LOAN_COST + (t.data.loans[p.id] === 0 ? 10 : 0) : 0.8 * toll;
      return options.map((o) => ({ ...o, label: [o.label, label].filter(Boolean).join(", "), worth: (o.worth ?? 0) - cost - (payee === null ? 0 : 0.4 * toll) }));
    },
    lit(t, p, lane) {
      const toll = tollOf(lane), payee = payeeOf(t, lane);
      const { tokens, loans } = t.data;
      const loan = tokens[p.id]! < toll;
      if (loan) loans[p.id]!++;
      else tokens[p.id]! -= toll;
      if (payee !== null) tokens[payee]! += toll;
      const to = payee === null ? "the bank" : t.player(payee).name;
      t.note(p.id, loan ? `took a loan to pay a toll of ${toll} to ${to}` : `paid a toll of ${toll} to ${to}`);
    },
    final({ data: { tokens, loans }, players }) {
      const sound = players.filter((p) => loans[p.id] === 0);
      const places = BONUS[players.length]!;
      return players.flatMap((p) => {
        const place = sound.filter((q) => tokens[q.id]! > tokens[p.id]!).length;
        return [
          { player: p.id, label: "Tokens", points: sound.includes(p) ? places[place]! : 0 },
          { player: p.id, label: "Loans", points: 0 - LOAN_COST * loans[p.id]! },
        ];
      });
    },
    view: ({ data: { tokens, loans }, players, phase }, you) => ({
      tallies: players.flatMap((p) => [
        ...(p.id === you || phase === "over" ? [{ player: p.id, label: "Toll tokens", value: tokens[p.id]! }] : []),
        ...(loans[p.id]! > 0 ? [{ player: p.id, label: "Loans", value: loans[p.id]! }] : []),
      ]),
    }),
  }),
};
