/** Nederland: every lane has a bridge toll, paid to the bank or to the owner of the lane beside it. */
import type { Lane } from "../chart.ts";
import { chartFrom } from "../charting.ts";
import { defineTwist, STANDARD, type Expansion, type Table } from "../expansion.ts";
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
    "nijmegen denbosch 6 coral", "nijmegen denbosch 6 open", "denhaag zierikzee 1 azure", "middelburg zierikzee 1 open shoal",
    "alkmaar haarlem 1 open", "haarlem leiden 1 azure", "haarlem leiden 1 open", "apeldoorn arnhem 1 coral",
    "sneek lelystad 2 pearl shoal", "leiden gouda 2 open", "leiden gouda 2 coral", "hoorn amsterdam 2 azure",
    "groningen assen 2 open", "zwolle apeldoorn 2 open", "zwolle apeldoorn 2 plum", "denhelder alkmaar 2 plum",
    "leiden rotterdam 2 open", "denbosch eindhoven 2 plum", "denbosch eindhoven 2 amber", "leeuwarden sneek 2 open",
    "gouda breda 2 pearl", "texel denhelder 2 azure shoal", "arnhem nijmegen 2 kelp", "arnhem nijmegen 2 open",
    "leiden denhaag 2 kelp", "leiden denhaag 2 plum", "lelystad amersfoort 2 plum", "amsterdam utrecht 2 plum",
    "amsterdam utrecht 2 open", "nijmegen maastricht 2 azure", "rotterdam zierikzee 2 coral shoal", "denhelder hoorn 2 open shoal",
    "rotterdam antwerpen 2 azure", "nijmegen venlo 2 amber", "amsterdam haarlem 2 pearl", "amsterdam haarlem 2 kelp",
    "denhaag rotterdam 2 pearl", "venlo maastricht 2 pearl", "rotterdam gouda 2 kelp", "rotterdam gouda 2 open",
    "utrecht denbosch 3 pearl", "utrecht denbosch 3 kelp", "terneuzen zierikzee 3 amber", "gouda utrecht 3 amber",
    "gouda utrecht 3 azure", "alkmaar hoorn 3 pearl", "harlingen leeuwarden 3 open shoal", "amsterdam amersfoort 3 open",
    "amsterdam amersfoort 3 coral", "utrecht amersfoort 3 open", "utrecht amersfoort 3 open", "assen emmen 3 open",
    "sneek zwolle 3 amber", "terneuzen antwerpen 3 open shoal", "amersfoort apeldoorn 3 pearl", "amersfoort apeldoorn 3 azure",
    "assen zwolle 3 kelp", "middelburg terneuzen 3 coral shoal", "breda antwerpen 3 plum", "emmen enschede 3 open",
    "eindhoven maastricht 3 open", "enschede winterswijk 3 coral", "arnhem denbosch 4 azure", "texel harlingen 4 coral shoal",
    "winterswijk venlo 4 open", "lelystad hoorn 4 kelp shoal", "harlingen hoorn 4 plum shoal", "zwolle lelystad 4 azure shoal",
    "denbosch breda 4 open", "denbosch breda 4 open", "texel hoorn 4 open", "lelystad amsterdam 5 open",
    "lelystad amsterdam 5 amber", "leeuwarden groningen 5 pearl", "apeldoorn winterswijk 5 amber", "groningen emmen 5 plum",
    "breda eindhoven 6 kelp", "zwolle enschede 6 open",
  ],
  trips: [
    "rotterdam winterswijk", "zierikzee groningen", "denhaag nijmegen", "enschede texel", "terneuzen harlingen", "middelburg leeuwarden",
    "venlo haarlem", "maastricht denhelder", "assen gouda", "emmen amsterdam", "sneek antwerpen", "enschede utrecht",
    "emmen hoorn", "winterswijk breda", "eindhoven lelystad", "alkmaar denbosch", "zwolle leiden", "harlingen arnhem",
    "zierikzee amersfoort", "hoorn apeldoorn", "lelystad middelburg", "zwolle amsterdam", "arnhem leiden", "alkmaar sneek",
    "terneuzen denhelder", "amersfoort venlo", "nijmegen leeuwarden", "texel denhaag", "apeldoorn groningen", "eindhoven utrecht",
    "breda rotterdam", "maastricht denbosch", "antwerpen gouda", "assen lelystad", "haarlem texel", "gouda terneuzen",
    "utrecht hoorn", "antwerpen denbosch", "breda leiden", "zwolle amersfoort",
  ],
});
/** The toll is a tag as well, so that the chart can name it. */
const chart = { ...plain, lanes: plain.lanes.map((l): Lane => ({ ...l, tags: [`toll-${tollOf(l)}`] })) };

/** 40 pieces for the 45 of the base game. */
const LANTERNS = Math.round((STANDARD.lanterns * 40) / 45);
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
    `You start with ${LANTERNS} lanterns and 5 commissions, of which you keep at least 3. Whenever you take more, you draw 4 and keep at least 1.`,
    "Everyone starts with 30 toll tokens. The toll of a lane is its length, but never more than 4. The spaces with orange points on a lane count its toll. Only you see how many tokens you have left.",
    "When you light a lane you also pay its toll, to the bank. If the lane beside it is already lit, you pay the toll to that lane's owner instead. With 2 or 3 players only one of two twin lanes can be lit, so every toll goes to the bank.",
    `If you do not have enough tokens for a toll, you take a loan: it covers the whole toll and you keep the tokens you have. Each loan costs you ${LOAN_COST} points at the end and cannot be paid back.`,
    "At the end, players without a loan are ranked by the tokens they have left. With 5 players the places score 55, 35, 20, 10 and 0; with 4 players 55, 35, 20 and 0; with 3 players 55, 35 and 0; with 2 players 35 and 0. Tied players all score the higher place. A player with a loan gets none of this.",
    "There is no bonus for the longest path.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { lanterns: LANTERNS, setupOffer: 5, setupKeep: 3, playOffer: 4, pathPoints: 0 },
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
