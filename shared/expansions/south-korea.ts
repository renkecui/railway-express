/** South Korea: each province has one cargo and a board of steps to occupy, and express cards give a push. */
import { chartFrom } from "../charting.ts";
import type { Lane } from "../chart.ts";
import { defineTwist, type Expansion, type Table } from "../expansion.ts";
import type { PlayerState } from "../state.ts";
import type { Choice, PlayerId } from "../types.ts";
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
    jecheon: "Jecheon @ 505,235 Chungcheong",
    chungju: "Chungju @ 400,265 Chungcheong",
    cheonan: "Cheonan @ 240,315 Chungcheong",
    seosan: "Seosan @ 100,290 Chungcheong",
    daejeon: "Daejeon @ 330,370 port Chungcheong",
    boryeong: "Boryeong @ 135,380 Chungcheong",
    gunsan: "Gunsan @ 165,455 Jeolla",
    jeonju: "Jeonju @ 285,445 Jeolla",
    gwangju: "Gwangju @ 220,518 Jeolla",
    mokpo: "Mokpo @ 95,555 port Jeolla",
    suncheon: "Suncheon @ 350,520 Jeolla",
    yeosu: "Yeosu @ 385,595 Jeolla",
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
    "incheon paju 3 pearl shoal Gyeonggi",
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
    "sokcho gangneung 2 azure shoal Gangwon",
    "incheon seosan 3 pearl shoal Gyeonggi",
    "sokcho wonju 6 open",
    "suwon cheonan 1 pearl Gyeonggi",
    "icheon chungju 2 open",
    "suwon seosan 2 open",
    "gangneung samcheok 2 azure shoal Gangwon",
    "icheon cheonan 3 open",
    "icheon cheonan 3 amber Chungcheong",
    "gangneung jecheon 6 open",
    "wonju jecheon 1 open",
    "wonju chungju 1 azure Gangwon",
    "chungju daejeon 3 amber Chungcheong",
    "chungju daejeon 3 open",
    "cheonan daejeon 2 open",
    "cheonan daejeon 2 amber Chungcheong",
    "cheonan boryeong 3 amber Chungcheong",
    "seosan boryeong 2 amber shoal Chungcheong",
    "boryeong gunsan 1 kelp shoal Jeolla",
    "daejeon jeonju 1 amber Chungcheong",
    "samcheok andong 4 azure Gangwon",
    "jecheon andong 4 open",
    "samcheok uljin 1 azure shoal Gangwon",
    "gunsan gwangju 1 kelp Jeolla",
    "chungju gimcheon 2 open",
    "chungju gimcheon 2 amber Chungcheong",
    "jeonju gwangju 2 kelp Jeolla",
    "gunsan mokpo 3 kelp shoal Jeolla",
    "samcheok ulleung 6 azure Gangwon",
    "jeonju suncheon 2 kelp Jeolla",
    "daejeon gimcheon 3 amber Chungcheong",
    "gwangju mokpo 3 kelp Jeolla",
    "gwangju suncheon 3 kelp Jeolla",
    "suncheon yeosu 1 kelp Jeolla",
    "andong uljin 4 plum Gyeongbuk",
    "andong daegu 3 plum Gyeongbuk",
    "andong daegu 3 open",
    "gimcheon daegu 4 open",
    "suncheon jinju 4 kelp Jeolla",
    "uljin pohang 2 plum shoal Gyeongbuk",
    "yeosu jinju 4 open",
    "gimcheon jinju 3 open",
    "gimcheon jinju 3 coral Gyeongnam",
    "daegu gyeongju 4 plum Gyeongbuk",
    "yeosu tongyeong 4 kelp shoal Jeolla",
    "mokpo jeju 4 open shoal",
    "pohang gyeongju 2 open",
    "pohang ulleung 6 plum Gyeongbuk",
    "daegu jinju 3 plum Gyeongbuk",
    "daegu jinju 3 open",
    "yeosu jeju 5 open shoal",
    "daegu changwon 2 plum Gyeongbuk",
    "gyeongju changwon 4 coral Gyeongnam",
    "pohang ulsan 2 coral shoal Gyeongnam",
    "gyeongju busan 3 open",
    "jinju changwon 3 coral Gyeongnam",
    "gyeongju ulsan 2 coral shoal Gyeongnam",
    "jinju tongyeong 2 coral Gyeongnam",
    "changwon tongyeong 2 open",
    "changwon tongyeong 2 coral Gyeongnam",
    "changwon busan 3 coral Gyeongnam",
    "busan ulsan 2 coral shoal Gyeongnam",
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
  ],
});

/** Every tag on a lane is the name of its province. */
export const PROVINCES = [...new Set(chart.lanes.flatMap((l) => l.tags ?? []))];
const cargoOf = (province: string) => chart.lanes.find((l) => l.tags?.includes(province))!.cargo!;
export const provinceOf = (lane: Lane) => lane.tags?.find((tag) => PROVINCES.includes(tag));
/** Where the chart shows who leads in a province: its place with the most lanes of that province. */
const badgeAt = Object.fromEntries(PROVINCES.map((name) => {
  const lanes = (id: string) => chart.lanes.filter((l) => provinceOf(l) === name && (l.from === id || l.to === id)).length;
  return [name, chart.islands.filter((i) => i.tags?.includes(name)).map((i) => i.id).reduce((a, b) => (lanes(b) > lanes(a) ? b : a))];
}));
/** Dealt to each player in the draft, and how many of those they keep, as published. */
const PACKET = 6;
const KEEP = 4;
/** Commissions drawn on a turn before an express card adds to them. */
const EXTRA_COMMISSIONS = 3;
/** Steps on each province's board. */
const STEPS = 8;
/** Everyone's express cards, as published. */
export const EXPRESS = [1, 2, 3];
/** Points in each province from the first place down; one place fewer scores than there are players. As published. */
const PLACES = [10, 6, 4, 2];

export interface Data {
  draft: Drafting | null;
  express: Record<PlayerId, number[]>;
  /** Province -> who has a lantern on step 1, 2 and so on. */
  board: Record<string, (PlayerId | null)[]>;
  /** The current player has used an express card to draw this turn. */
  drawing: boolean;
  /** A player who has lit an open lane and may put a lantern on any board. express: the card they add, or null before they say. */
  open: { player: PlayerId; length: number; express: number | null } | null;
}

interface Standing { player: PlayerId; total: number; best: number }
/** Everyone with a lantern on the board, the leader first. */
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

/** The step a lantern would land on: the one aimed for, or the next free one below. 0 if there is none. */
function landing(board: readonly (PlayerId | null)[], aim: number): number {
  for (let step = Math.min(aim, STEPS); step > 0; step--) if (board[step - 1] === null) return step;
  return 0;
}

/** Rough worth of putting a lantern there: points now, and a little for the lead it keeps, less the lantern. */
function stepWorth(t: Table<Data>, province: string, p: PlayerState, step: number): number {
  const board = t.data.board[province]!;
  const after = board.map((who, i) => (i === step - 1 ? p.id : who));
  return 0.6 * (boardPoints(after, p.id, t.players.length) - boardPoints(board, p.id, t.players.length)) + 0.15 * step - 1.5;
}

const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const variant = /(?:^|\+)step(?:-express-(\d))?$/;

const say = (value: number) => (value > 0 ? ` with express ${value}` : "");

/** Puts a lantern on the board and uses up the express card. */
function place(t: Table<Data>, p: PlayerState, province: string, length: number, value: number): void {
  const board = t.data.board[province]!;
  const step = landing(board, length + value);
  if (step === 0 || p.lanterns < 1) return;
  spendExpress(t, p, value);
  board[step - 1] = p.id;
  p.lanterns--;
  t.note(p.id, `put a lantern on step ${step} of ${province}${say(value)}`);
}
const spendExpress = (t: Table<Data>, p: PlayerState, value: number) => { t.data.express[p.id] = t.data.express[p.id]!.filter((v) => v !== value); };
/** An express card is worth saving for a race, less so as the game runs out. */
const price = (p: PlayerState, value: number) => (p.lanterns > 10 ? 0.7 : 0.1) * value;

/** After an open lane: first whether to put a lantern on a board and with which express card, then on which. */
function openChoices(t: Table<Data>, p: PlayerState, { length, express }: NonNullable<Data["open"]>): Choice[] {
  const boards = (value: number) => PROVINCES.flatMap((name) => {
    const step = landing(t.data.board[name]!, length + value);
    return step > 0 ? [{ name, step, worth: stepWorth(t, name, p, step) - price(p, value) }] : [];
  });
  if (express !== null) {
    return boards(express).map(({ name, step, worth }) => ({
      id: `board-${name}`, label: `Step ${step} of ${name}`, group: "Put a lantern on a board", at: badgeAt[name]!, endsTurn: false, worth,
    }));
  }
  const group = "An open lane counts for any province";
  return [
    { id: "none", label: "Put no lantern on a board", group, endsTurn: false, worth: 0 },
    ...[0, ...t.data.express[p.id]!].map((value) => ({
      id: `aim-${value}`, label: `Aim for step ${Math.min(STEPS, length + value)}${say(value)}`, detail: "Then choose the province.",
      group, endsTurn: false, worth: Math.max(...boards(value).map((b) => b.worth)),
    })),
  ];
}

export const southKorea: Expansion = {
  id: "south-korea",
  name: "The Inlaid Night",
  inspiredBy: "Map Collection 8: South Korea",
  blurb: "Every province has a cargo of its own. Win its board, and pick the moment for your three express cards.",
  rules: [
    `Every lane with a cargo belongs to a province, and a province has one cargo: ${PROVINCES.map((name) => `${name} ${cargoOf(name)}`).join(", ")}. Open lanes count for any.`,
    `Each province has a board of ${STEPS} steps. When you light one of its lanes, you may also put one lantern from your supply on the board, on the step equal to the lane's length. For an open lane you choose the province. If that step is taken, it goes on the next free one below. The lanterns stay there and light nothing.`,
    `Everyone starts with express cards ${list(EXPRESS.map(String))}. Each works once, and you may use one in a turn. It can move the lantern you put on a board that many steps higher, give you that many cards from the deck before you take cards as usual, or let you draw that many more commissions. After drawing cards with it you cannot light a lane that turn.`,
    `Commissions are drafted at the start. Everyone is dealt ${PACKET}, picks one in secret and passes the rest to the left, until all are picked. Then you return two and keep exactly ${KEEP}.`,
    `At the end, add up the numbers of your steps in each province. First place scores ${PLACES[0]}, second ${PLACES[1]}, third ${PLACES[2]} and fourth ${PLACES[3]}, but always one place fewer than there are players: with 2 players only the first scores. If totals are equal, whoever has the highest step is ahead.`,
    "The badge in each province shows the leader's total.",
    "There are no points for the longest path.",
  ],
  players: { min: 2, max: 5 },
  chart,
  tuning: { setupOffer: 0, pathPoints: 0 },
  twist: defineTwist<Data>({
    setup: (t) => ({
      draft: startDraft(t, t.pile, PACKET, KEEP, true),
      express: Object.fromEntries(t.players.map((p) => [p.id, [...EXPRESS]])),
      board: Object.fromEntries(PROVINCES.map((name) => [name, Array<null>(STEPS).fill(null)])),
      drawing: false, open: null,
    }),
    waiting: ({ data: { draft, open } }) => (draft ? draftWaiting(draft) : open ? [open.player] : []),
    blocked: (t, p) => (t.data.drawing && t.current.id === p.id ? { why: "You used an express card to draw this turn." } : null),
    payments(t, p, lane, options) {
      const province = provinceOf(lane);
      if (!province || p.lanterns <= lane.length) return options;
      const board = t.data.board[province]!;
      const plain = landing(board, lane.length);
      const variants = [
        ...(plain > 0 ? [{ with: "step", label: `and a lantern on step ${plain} of ${province}`, worth: stepWorth(t, province, p, plain) }] : []),
        ...t.data.express[p.id]!.flatMap((value) => {
          const step = landing(board, lane.length + value);
          return step <= plain ? [] : [{
            with: `step-express-${value}`, label: `and express ${value} for step ${step} of ${province}`,
            worth: stepWorth(t, province, p, step) - price(p, value),
          }];
        }),
      ];
      return options.flatMap((o) => [o, ...variants.map((v) => ({
        ...o, with: [o.with, v.with].filter(Boolean).join("+"), label: [o.label, v.label].filter(Boolean).join(", "), worth: (o.worth ?? 0) + v.worth,
      }))]);
    },
    lit(t, p, lane, payment) {
      const province = provinceOf(lane);
      if (!province) {
        if (p.lanterns > 0 && PROVINCES.some((name) => landing(t.data.board[name]!, lane.length) > 0)) t.data.open = { player: p.id, length: lane.length, express: null };
        return;
      }
      const chosen = variant.exec(payment.with ?? "");
      if (chosen) place(t, p, province, lane.length, Number(chosen[1] ?? 0));
    },
    choices(t, p) {
      const { draft, open, drawing, express } = t.data;
      if (draft) return draftChoices(t, p, draft);
      if (open) return open.player === p.id ? openChoices(t, p, open) : [];
      if (t.phase !== "playing" || t.current.id !== p.id || drawing) return [];
      const held = Object.values(p.hand).reduce((a, b) => a + b, 0);
      return [
        ...express[p.id]!.map((value) => ({
          id: `draw-${value}`, label: `Use express ${value} to draw ${value} more ${value === 1 ? "card" : "cards"}`,
          detail: "Then take cards as usual. You cannot light a lane this turn.",
          group: "Express cards", endsTurn: false, worth: value === 1 && held <= 2 ? 0.5 : -1,
        })),
        ...(t.pile.length > t.tuning.playOffer ? express[p.id]! : []).map((value) => ({
          id: `commissions-${value}`, label: `Use express ${value} to draw ${Math.min(t.pile.length, EXTRA_COMMISSIONS + value)} commissions`,
          detail: "Keep at least one. This is your turn.", group: "Express cards", endsTurn: false, worth: -1,
        })),
      ];
    },
    choose(t, p, id) {
      const { draft, open } = t.data;
      if (draft) {
        if (!draftChoose(t, p, draft, id, t.pile)) return;
        t.data.draft = null;
        t.pile.push(...t.shuffle(t.pile.splice(0)));
        return;
      }
      const value = Number(id.slice(id.indexOf("-") + 1));
      if (open) {
        if (id.startsWith("aim-")) { open.express = value; return; }
        t.data.open = null;
        if (id !== "none") place(t, p, id.slice("board-".length), open.length, open.express!);
        return;
      }
      spendExpress(t, p, value);
      if (id.startsWith("commissions-")) {
        p.offer = t.pile.splice(0, EXTRA_COMMISSIONS + value);
        t.note(p.id, `drew ${p.offer.length} commissions with express ${value}`);
        return;
      }
      t.data.drawing = true;
      for (let i = 0; i < value; i++) {
        const card = t.draw();
        if (card) t.gain(p, card);
      }
      t.note(p.id, `drew ${value} more ${value === 1 ? "card" : "cards"}${say(value)}`);
    },
    turnEnd(t) { t.data.drawing = false; },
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
          { player: p.id, label: "Express", value: express[p.id]!.join(" ") || "none" },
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
