/** South Korea: each province has one colour and a line of slots to occupy, and express cards give a push. */
import { chartFrom } from "../charting.ts";
import type { Lane } from "../chart.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import { CARD_NAMES, type Choice, type PaymentOption, type PlayerId } from "../types.ts";
import { draftChoices, draftChoose, draftStatus, draftWaiting, startDraft, type Drafting } from "./iberia-draft.ts";

const chart = chartFrom({
  places: {
    incheon: "Incheon @ 105,165 Gyeonggi",
    paju: "Paju @ 175,78 Gyeonggi",
    seoul: "Seoul @ 225,155 port Gyeonggi",
    suwon: "Suwon @ 190,240 Gyeonggi",
    icheon: "Icheon @ 305,223 Gyeonggi",
    chuncheon: "Chuncheon @ 375,98 Gangwon",
    sokcho: "Sokcho @ 560,60 Gangwon",
    gangneung: "Gangneung @ 640,125 port Gangwon",
    wonju: "Wonju @ 417,182 Gangwon",
    samcheok: "Samcheok @ 715,200 Gangwon",
    jecheon: "Jecheon @ 505,235 Chungbuk",
    chungju: "Chungju @ 400,265 Chungbuk",
    cheonan: "Cheonan @ 240,315 Chungnam",
    seosan: "Seosan @ 100,290 Chungnam",
    daejeon: "Daejeon @ 330,370 port Chungnam",
    boryeong: "Boryeong @ 135,380 Chungnam",
    gunsan: "Gunsan @ 165,455 Jeonbuk",
    jeonju: "Jeonju @ 285,445 Jeonbuk",
    namwon: "Namwon @ 368,442 Jeonbuk",
    gwangju: "Gwangju @ 220,518 Jeonnam",
    mokpo: "Mokpo @ 95,555 port Jeonnam",
    suncheon: "Suncheon @ 350,520 Jeonnam",
    yeosu: "Yeosu @ 385,595 Jeonnam",
    andong: "Andong @ 625,295 Gyeongbuk",
    gimcheon: "Gimcheon @ 445,365 Gyeongbuk",
    uljin: "Uljin @ 760,280 Gyeongbuk",
    daegu: "Daegu @ 575,400 Gyeongbuk",
    pohang: "Pohang @ 780,375 Gyeongbuk",
    gyeongju: "Gyeongju @ 705,430 Gyeongbuk",
    ulleung: "Ulleungdo @ 910,170 Gyeongbuk",
    jinju: "Jinju @ 475,480 Gyeongnam",
    changwon: "Changwon @ 595,500 Gyeongnam",
    tongyeong: "Tongyeong @ 520,575 Gyeongnam",
    busan: "Busan @ 705,545 port Gyeongnam",
    ulsan: "Ulsan @ 790,485 Gyeongnam",
    jeju: "Jeju @ 230,605 Jeju",
  },
  lanes: [
    "incheon paju 3 pearl Gyeonggi",
    "incheon seoul 3 pearl Gyeonggi",
    "paju seoul 1 pearl Gyeonggi",
    "incheon suwon 3 pearl Gyeonggi",
    "seoul suwon 1 pearl Gyeonggi",
    "seoul icheon 2 open",
    "seoul icheon 2 pearl Gyeonggi",
    "paju chuncheon 6 open",
    "seoul chuncheon 5 open",
    "icheon chuncheon 4 pearl Gyeonggi",
    "chuncheon sokcho 6 azure Gangwon",
    "chuncheon wonju 2 open",
    "chuncheon wonju 2 azure Gangwon",
    "sokcho gangneung 2 azure Gangwon",
    "incheon seosan 3 amber Chungnam",
    "sokcho wonju 6 open",
    "suwon cheonan 1 amber Chungnam",
    "icheon chungju 2 pearl Gyeonggi",
    "suwon seosan 2 open",
    "gangneung samcheok 2 azure Gangwon",
    "icheon cheonan 3 open",
    "icheon cheonan 3 pearl Gyeonggi",
    "gangneung jecheon 6 copper Chungbuk",
    "wonju jecheon 1 copper Chungbuk",
    "wonju chungju 1 azure Gangwon",
    "chungju daejeon 3 amber Chungnam",
    "chungju daejeon 3 copper Chungbuk",
    "cheonan daejeon 2 open",
    "cheonan daejeon 2 amber Chungnam",
    "cheonan boryeong 3 amber Chungnam",
    "seosan boryeong 2 amber Chungnam",
    "boryeong gunsan 1 amber Chungnam",
    "daejeon jeonju 1 jet Jeonbuk",
    "samcheok andong 4 azure Gangwon",
    "jecheon andong 4 copper Chungbuk",
    "samcheok uljin 1 azure Gangwon",
    "gunsan gwangju 1 jet Jeonbuk",
    "chungju gimcheon 2 copper Chungbuk",
    "chungju gimcheon 2 plum Gyeongbuk",
    "jeonju gwangju 2 kelp Jeonnam",
    "gunsan mokpo 3 kelp Jeonnam",
    "samcheok ulleung 6 azure Gangwon",
    "jeonju suncheon 2 jet Jeonbuk",
    "daejeon gimcheon 3 amber Chungnam",
    "gwangju mokpo 3 kelp Jeonnam",
    "gwangju suncheon 3 kelp Jeonnam",
    "suncheon yeosu 1 kelp Jeonnam",
    "andong uljin 4 plum Gyeongbuk",
    "andong daegu 3 plum Gyeongbuk",
    "andong daegu 3 open",
    "gimcheon daegu 4 open",
    "suncheon jinju 4 kelp Jeonnam",
    "uljin pohang 2 plum Gyeongbuk",
    "yeosu jinju 4 open",
    "gimcheon jinju 3 open",
    "gimcheon jinju 3 coral Gyeongnam",
    "daegu gyeongju 4 plum Gyeongbuk",
    "yeosu tongyeong 4 kelp Jeonnam",
    "mokpo jeju 4 open",
    "pohang gyeongju 2 open",
    "pohang ulleung 6 plum Gyeongbuk",
    "daegu jinju 3 coral Gyeongnam",
    "daegu jinju 3 open",
    "yeosu jeju 5 open",
    "daegu changwon 2 plum Gyeongbuk",
    "gyeongju changwon 4 coral Gyeongnam",
    "pohang ulsan 2 coral Gyeongnam",
    "gyeongju busan 3 open",
    "jinju changwon 3 coral Gyeongnam",
    "gyeongju ulsan 2 plum Gyeongbuk",
    "jinju tongyeong 2 coral Gyeongnam",
    "changwon tongyeong 2 open",
    "changwon tongyeong 2 coral Gyeongnam",
    "changwon busan 3 coral Gyeongnam",
    "busan ulsan 2 coral Gyeongnam",
    "daejeon namwon 1 amber Chungnam",
    "jeonju namwon 1 jet Jeonbuk",
    "namwon suncheon 1 kelp Jeonnam",
    "namwon jinju 3 jet Jeonbuk",
    "namwon gimcheon 2 jet Jeonbuk",
    "gunsan jeonju 3 jet Jeonbuk",
    "chungju andong 6 copper Chungbuk",
    "daejeon gunsan 5 jet Jeonbuk",
    "cheonan seosan 3 amber Chungnam",
    "namwon jinju 3 jet Jeonbuk",
    "gunsan jeonju 3 open",
  ],
  trips: [
    "seoul chungju",
    "daejeon boryeong",
    "seoul wonju",
    "suwon gunsan",
    "paju jeonju",
    "suncheon jeju",
    "suwon gimcheon",
    "chungju tongyeong",
    "uljin ulleung",
    "andong ulsan",
    "cheonan jinju",
    "icheon gwangju",
    "seosan yeosu",
    "chuncheon suncheon",
    "chungju mokpo",
    "gangneung daegu",
    "icheon yeosu",
    "incheon jecheon",
    "jecheon pohang",
    "uljin jinju",
    "cheonan andong",
    "gunsan daegu",
    "samcheok gimcheon",
    "wonju gyeongju",
    "daejeon busan",
    "paju tongyeong",
    "seoul changwon",
    "sokcho changwon",
    "sokcho suncheon",
    "suwon gyeongju",
    "boryeong busan",
    "chuncheon jeju",
    "incheon gangneung",
    "samcheok gwangju",
    "gunsan pohang",
    "seosan ulsan",
    "mokpo uljin",
    "jeonju ulleung",
    "seoul namwon",
    "gangneung jeonju",
    "daejeon ulsan",
    "gunsan busan",
    "andong mokpo",
    "incheon daegu",
  ],
});

/** Every tag on a route is the name of its province. */
export const PROVINCES = [...new Set(chart.islands.flatMap((i) => i.tags ?? []))].filter((name) => chart.lanes.some((l) => l.tags?.includes(name)));
const cargoOf = (province: string) => chart.lanes.find((l) => l.tags?.includes(province))!.cargo!;
export const provinceOf = (lane: Lane) => lane.tags?.find((tag) => PROVINCES.includes(tag));
/** Where the map shows who leads in a province: its city with the most routes of that province. */
const badgeAt = Object.fromEntries(PROVINCES.map((name) => {
  const lanes = (id: string) => chart.lanes.filter((l) => provinceOf(l) === name && (l.from === id || l.to === id)).length;
  return [name, chart.islands.filter((i) => i.tags?.includes(name)).map((i) => i.id).reduce((a, b) => (lanes(b) > lanes(a) ? b : a))];
}));
/** Dealt to each player in the draft, and how many of those they keep, as published. */
const PACKET = 6;
const KEEP = 4;
/** Tickets drawn on a turn before an express card adds to them. */
const EXTRA_TICKETS = 3;
/** Slots on each province's line, as published. */
const SLOTS = 8;
/** Everyone's express cards, as published. */
export const EXPRESS = [1, 2, 3];
/** Points in each province from the first place down; one place fewer scores than there are players. As published. */
const PLACES = [10, 6, 4, 2];

export interface Data {
  draft: Drafting | null;
  express: Record<PlayerId, number[]>;
  /** Province -> who has a train on slot 1, 2 and so on. */
  board: Record<string, (PlayerId | null)[]>;
  /** The current player has used an express card to draw train cards this turn. The tickets wait here meanwhile, out of reach. */
  drawing: string[] | null;
  /**
   * A player who has claimed a route and may put a train on the province chart. cards: how many they paid.
   * province: null for a grey route. express: the card they add to a grey route, or null before they say.
   */
  claim: { player: PlayerId; cards: number; province: string | null; express: number | null } | null;
}

interface Standing { player: PlayerId; total: number; best: number }
/** Everyone with a train on the line, the leader first. */
export function standings(board: readonly (PlayerId | null)[]): Standing[] {
  const by = new Map<PlayerId, Standing>();
  board.forEach((player, i) => {
    if (player === null) return;
    by.set(player, { player, total: (by.get(player)?.total ?? 0) + i + 1, best: i + 1 });
  });
  return [...by.values()].sort((a, b) => b.total - a.total || b.best - a.best);
}

export function boardPoints(board: readonly (PlayerId | null)[], player: PlayerId, players: number): number {
  const place = standings(board).findIndex((s) => s.player === player);
  return place >= 0 && place < players - 1 ? PLACES[place] ?? 0 : 0;
}

/** The slot a train would land on: the one aimed for, or the next free one below. 0 if there is none. */
function landing(board: readonly (PlayerId | null)[], aim: number): number {
  for (let slot = Math.min(aim, SLOTS); slot > 0; slot--) if (board[slot - 1] === null) return slot;
  return 0;
}

/** Rough worth of putting a train there: points now, and a little for the lead it keeps, less the train. */
function slotWorth(t: Table<Data>, province: string, p: PlayerState, slot: number): number {
  const board = t.data.board[province]!;
  const after = board.map((who, i) => (i === slot - 1 ? p.id : who));
  return 0.6 * (boardPoints(after, p.id, t.players.length) - boardPoints(board, p.id, t.players.length)) + 0.15 * slot - 1.5;
}

const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const withExpress = (value: number) => (value > 0 ? ` with express +${value}` : "");

/** Puts a train on the province chart and uses up the express card. */
function place(t: Table<Data>, p: PlayerState, province: string, cards: number, value: number): void {
  const board = t.data.board[province]!;
  const slot = landing(board, cards + value);
  if (slot === 0 || p.lanterns < 1) return;
  spendExpress(t, p, value);
  board[slot - 1] = p.id;
  p.lanterns--;
  t.note(p.id, `put a train on slot ${slot} of ${province}${withExpress(value)}`);
}
const spendExpress = (t: Table<Data>, p: PlayerState, value: number) => { t.data.express[p.id] = t.data.express[p.id]!.filter((v) => v !== value); };
/** An express card is worth saving for a race, less so as the game runs out. */
const price = (p: PlayerState, value: number) => (p.lanterns > 10 ? 0.7 : 0.1) * value;

/** After a claim: whether to put a train on the province chart and with which express card; for a grey route, then on which line. */
function claimChoices(t: Table<Data>, p: PlayerState, { cards, province, express }: NonNullable<Data["claim"]>): Choice[] {
  const lines = (value: number) => (province ? [province] : PROVINCES).flatMap((name) => {
    const slot = landing(t.data.board[name]!, cards + value);
    return slot > 0 ? [{ name, slot, worth: slotWorth(t, name, p, slot) - price(p, value) }] : [];
  });
  if (express !== null) {
    return lines(express).map(({ name, slot, worth }) => ({
      id: `line-${name}`, label: `Slot ${slot} of ${name}`, group: "Choose a province", at: badgeAt[name]!, endsTurn: false, worth,
    }));
  }
  const group = province ? `Province chart: ${province}` : "Province chart: a grey route counts for any";
  let reached = 0;
  return [
    { id: "none", label: "Put no train on it", group, endsTurn: false, worth: 0 },
    ...[0, ...t.data.express[p.id]!].flatMap((value) => {
      const options = lines(value), slot = Math.max(...options.map((o) => o.slot));
      if (options.length === 0 || slot <= reached) return []; // the express card would change nothing
      reached = slot;
      return [{
        id: `aim-${value}`, label: `${province ? "Put a train on" : "Aim for"} slot ${province ? slot : Math.min(SLOTS, cards + value)}${withExpress(value)}`,
        ...(!province && { detail: "Then choose the province." }), group, endsTurn: false, worth: Math.max(...options.map((o) => o.worth)),
      }];
    }),
  ];
}

/** Paying more cards than the route needs aims for a higher slot. */
function overpaid(t: Table<Data>, p: PlayerState, lane: Lane, o: PaymentOption): PaymentOption[] {
  const paid = o.cargoCount + o.moonCount, province = provinceOf(lane);
  const lines = province ? [province] : PROVINCES;
  const best = (cards: number) => Math.max(...lines.map((name) => landing(t.data.board[name]!, cards)));
  const worth = (cards: number) => Math.max(0, ...lines.flatMap((name) => {
    const slot = landing(t.data.board[name]!, cards);
    return slot > 0 ? [slotWorth(t, name, p, slot)] : [];
  }));
  const ways: PaymentOption[] = [];
  for (let extra = 1; paid + extra <= SLOTS; extra++) {
    const colour = o.cargo === "moon" ? 0 : Math.min(extra, p.hand[o.cargo] - o.cargoCount);
    if (o.moonCount + extra - colour > p.hand.moon) break;
    if (best(paid + extra) <= best(paid + extra - 1)) continue;
    ways.push({
      ...o, cargoCount: o.cargoCount + colour, moonCount: o.moonCount + extra - colour,
      with: [o.with, `extra-${extra}`].filter(Boolean).join("+"),
      label: [o.label, `${extra} more than needed, to reach slot ${best(paid + extra)}`].filter(Boolean).join(", "),
      worth: (o.worth ?? 0) + worth(paid + extra) - worth(paid) - 0.5 * extra,
    });
  }
  return ways;
}

export const southKorea: Expansion = {
  id: "south-korea",
  name: "The Inlaid Night",
  inspiredBy: "Map Collection 8: South Korea",
  blurb: "Every province has a colour of its own. Win its line on the province chart, and pick the moment for your three express cards.",
  rules: [
    `Every coloured route belongs to a province, and a province has one colour: ${PROVINCES.map((name) => `${name} ${CARD_NAMES[cargoOf(name)]}`).join(", ")}. Grey routes count for any.`,
    `The province chart has a line of ${SLOTS} slots for each province. When you claim a route, you may also put one train from your supply on its province's line, on the slot equal to the number of cards you paid. For a grey route you choose the province. If that slot is taken, the train goes on the next free one below. It stays there for the rest of the game.`,
    "You may pay more cards than a route needs to reach a higher slot. The extra cards must be of the same colour, or locomotives.",
    `Everyone starts with express cards ${list(EXPRESS.map((n) => `+${n}`))}. Each works once, and you may use one in a turn. It moves the train you put on the province chart that many slots higher, gives you that many cards from the deck before you draw cards as usual, or adds that many to the three destination tickets you draw.`,
    `Destination tickets are drafted at the start. Everyone is dealt ${PACKET}, picks one in secret and passes the rest to the left, until all are picked. Then you return two and keep exactly ${KEEP}.`,
    `At the end, add up the numbers of your slots in each province. First place scores ${PLACES[0]}, second ${PLACES[1]}, third ${PLACES[2]} and fourth ${PLACES[3]}, but always one place fewer than there are players: with 2 players only the first scores. If totals are equal, whoever has the highest slot is ahead.`,
    "The badge in each province shows the leader's total.",
    "There are no points for the longest continuous path.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { setupOffer: 0, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup: (t) => ({
      draft: startDraft(t, t.pile, PACKET, KEEP, true),
      express: Object.fromEntries(t.players.map((p) => [p.id, [...EXPRESS]])),
      board: Object.fromEntries(PROVINCES.map((name) => [name, Array<null>(SLOTS).fill(null)])),
      drawing: null, claim: null,
    }),
    waiting: ({ data: { draft, claim }, phase, current }) =>
      // Tickets drawn with an express card are a turn like any other, over once some are kept.
      (draft ? draftWaiting(draft) : claim ? [claim.player] : phase === "playing" && current.offer ? [current.id] : []),
    blocked: (t, p) => (t.data.drawing && t.current.id === p.id ? { why: "You used an express card to draw cards this turn." } : null),
    payments: (t, p, lane, options) => (p.lanterns > lane.length ? options.flatMap((o) => [o, ...overpaid(t, p, lane, o)]) : options),
    lit(t, p, lane, payment) {
      const province = provinceOf(lane) ?? null, cards = payment.cargoCount + payment.moonCount;
      if (p.lanterns > 0 && (province ? [province] : PROVINCES).some((name) => landing(t.data.board[name]!, cards + Math.max(0, ...t.data.express[p.id]!)) > 0)) {
        t.data.claim = { player: p.id, cards, province, express: null };
      }
    },
    choices(t, p) {
      const { draft, claim, drawing, express } = t.data;
      if (draft) return draftChoices(t, p, draft);
      if (claim) return claim.player === p.id ? claimChoices(t, p, claim) : [];
      if (t.phase !== "playing" || t.current.id !== p.id || drawing) return [];
      const held = Object.values(p.hand).reduce((a, b) => a + b, 0);
      return [
        ...express[p.id]!.map((value) => ({
          id: `draw-${value}`, label: `Use express +${value} to draw ${value} more ${value === 1 ? "card" : "cards"}`,
          detail: "You must then draw cards as usual.",
          group: "Express cards", endsTurn: false, worth: value === 1 && held <= 2 ? 0.5 : -1,
        })),
        ...(t.pile.length > t.tuning.playOffer ? express[p.id]! : []).map((value) => ({
          id: `tickets-${value}`, label: `Use express +${value} to draw ${Math.min(t.pile.length, EXTRA_TICKETS + value)} tickets`,
          detail: "Keep at least one.", group: "Express cards", endsTurn: true, worth: -1,
        })),
      ];
    },
    choose(t, p, id) {
      const { draft, claim } = t.data;
      if (draft) {
        if (!draftChoose(t, p, draft, id, t.pile)) return;
        t.data.draft = null;
        t.pile.push(...t.shuffle(t.pile.splice(0)));
        return;
      }
      const value = Number(id.slice(id.indexOf("-") + 1));
      if (claim) {
        if (id.startsWith("aim-") && !claim.province) { claim.express = value; return; }
        t.data.claim = null;
        if (id.startsWith("aim-")) place(t, p, claim.province!, claim.cards, value);
        else if (id !== "none") place(t, p, id.slice("line-".length), claim.cards, claim.express!);
        return;
      }
      spendExpress(t, p, value);
      if (id.startsWith("tickets-")) {
        p.offer = t.pile.splice(0, EXTRA_TICKETS + value);
        t.note(p.id, `drew ${p.offer.length} tickets${withExpress(value)}`);
        return;
      }
      t.data.drawing = t.pile.splice(0);
      for (let i = 0; i < value; i++) {
        const card = t.draw();
        if (card) t.gain(p, card);
      }
      t.note(p.id, `drew ${value} more ${value === 1 ? "card" : "cards"}${withExpress(value)}`);
    },
    turnEnd(t) {
      t.pile.push(...t.data.drawing ?? []);
      t.data.drawing = null;
    },
    final: ({ data, players }) => players.map((p) => ({
      player: p.id, label: "Provinces", points: PROVINCES.reduce((sum, name) => sum + boardPoints(data.board[name]!, p.id, players.length), 0),
    })),
    view(t, you) {
      const { data: { board, express, draft }, players } = t;
      const placed = (place: number) => PROVINCES.filter((name) => standings(board[name]!)[place]?.player === you);
      const parts = [placed(0), placed(1)].flatMap((where, i) => (where.length > 0 ? [`${i === 0 ? "lead" : "are second"} in ${list(where)}`] : []));
      const nameOf = (id: PlayerId) => players.find((p) => p.id === id)!.name;
      return {
        status: draft ? draftStatus(t, draft, you) : parts.length > 0 ? `You ${parts.join(" and ")}.` : null,
        tallies: players.flatMap((p) => [
          { player: p.id, label: "Express", value: express[p.id]!.map((n) => `+${n}`).join(" ") || "none" },
          { player: p.id, label: "Province points", value: PROVINCES.reduce((sum, name) => sum + boardPoints(board[name]!, p.id, players.length), 0) },
        ]),
        marks: PROVINCES.flatMap((name) => {
          const all = standings(board[name]!);
          if (all.length === 0) return [];
          return [{
            at: badgeAt[name]!, text: String(all[0]!.total), owner: all[0]!.player,
            title: `${name}: ${all.map((s) => `${nameOf(s.player)} ${s.total}`).join(", ")}`,
          }];
        }),
      };
    },
  }),
};
