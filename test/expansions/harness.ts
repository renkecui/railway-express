/** Checks that every expansion must pass. Used by each expansion's own test and by the charts and addons tests. */
import { expect } from "vitest";
import { chooseAction } from "../../shared/bot.ts";
import { CARGOES, type Chart } from "../../shared/chart.ts";
import { wayLength } from "../../shared/charting.ts";
import { applyAction, createGame, viewFor, waitingOn, type GameState } from "../../shared/game.ts";
import type { Action, GameView, Voyage } from "../../shared/types.ts";

export function legalActions({ legal }: GameView): Action[] {
  return [
    ...legal.take.map((card): Action => ({ type: "take", card })),
    ...(legal.blind ? [{ type: "blind" } as const] : []),
    ...(legal.commissions ? [{ type: "commissions" } as const] : []),
    ...(legal.pass ? [{ type: "pass" } as const] : []),
    ...legal.choices.map(({ id }): Action => ({ type: "choose", id })),
    ...Object.entries(legal.light).flatMap(([lane, ways]) =>
      ways.map(({ cargo, with: variant }): Action => ({ type: "light", lane, cargo, ...(variant !== undefined && { with: variant }) }))),
  ];
}

export function freeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

export const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Bot ${i}` }));

/** Nobody but those the game waits for may choose anything, even with a hand-written message that names a real choice. */
function refusesOutOfTurn(s: GameState): void {
  const waiting = waitingOn(s);
  const ids = s.players.flatMap((p) => viewFor(s, p.id).legal.choices.map((c) => c.id));
  const known = [...ids, ...Object.keys(s.twists).flatMap((id) => ["deck", "scout", "roll", "place", "gulper 1", "savanna", "draw-1", "tickets-1"].map((c) => `${id}/${c}`))];
  for (const p of s.players) {
    if (waiting.includes(p.id)) continue;
    expect(viewFor(s, p.id).legal.choices).toEqual([]);
    for (const id of known) expect(applyAction(s, p.id, { type: "choose", id }).ok, `${p.id} choosing ${id} out of turn`).toBe(false);
  }
}

/** Plays a whole game. wild: legal moves at random, with the bot's answer checked at every step. */
export function play(voyage: Voyage, n: number, seed: number, wild = false, watch?: (s: GameState) => void): GameState {
  let s = freeze(createGame(seats(n), seed, voyage)); // frozen: any change made in place throws
  let roll = seed + 1;
  const random = (max: number) => (roll = (roll * 48271) % 2147483647) % max;
  for (let moves = 0; waitingOn(s).length > 0; moves++) {
    if (moves > 3000) throw new Error(`Game never ends: ${JSON.stringify(voyage)}, ${n} players, seed ${seed}`);
    const player = waitingOn(s)[0]!;
    if (moves % 5 === 0) refusesOutOfTurn(s);
    const view = freeze(viewFor(s, player));
    const options = legalActions(view);
    if (options.length === 0 && !view.offer) throw new Error(`Nothing to do for ${player}`);
    const action = chooseAction(view);
    const bot = applyAction(s, player, action);
    if (!bot.ok) throw new Error(`${bot.error} ${JSON.stringify(action)}`);
    let next = bot;
    if (moves % 11 === seed % 11) for (const option of options) expect(applyAction(s, player, option), JSON.stringify(option)).toMatchObject({ ok: true });
    if (wild && !view.offer) {
      const pick = applyAction(s, player, options[random(options.length)]!);
      if (!pick.ok) throw new Error(pick.error);
      next = pick;
    }
    s = freeze(next.state);
    for (const p of s.players) expect(Math.min(p.lanterns, ...Object.values(p.hand)), "nobody goes below zero").toBeGreaterThanOrEqual(0);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    watch?.(s);
  }
  const { final } = viewFor(s, "p0");
  expect(final!.some((f) => f.winner)).toBe(true);
  for (const f of final!) expect(Number.isFinite(f.total)).toBe(true);
  return s;
}

/** Can the chart be read, drawn and played? Returns everything wrong with it. */
export function chartFaults({ islands, lanes, commissions }: Chart): string[] {
  const faults: string[] = [];
  const at = new Map(islands.map((i) => [i.id, i]));
  const gap = (a: string, b: string) => Math.hypot(at.get(a)!.x - at.get(b)!.x, at.get(a)!.y - at.get(b)!.y);
  if (islands.length < 24 || islands.length > 36) faults.push(`${islands.length} places; want 24 to 36`);
  if (lanes.length < 60 || lanes.length > 110) faults.push(`${lanes.length} lanes; want 60 to 110`);
  if (commissions.length < 30 || commissions.length > 60) faults.push(`${commissions.length} commissions; want 30 to 60`);
  const ports = islands.filter((i) => i.port).length;
  if (ports < 3 || ports > 6) faults.push(`${ports} landmarks; want 3 to 6`);
  for (const i of islands) {
    if (i.x < 40 || i.x > 960 || i.y < 45 || i.y > 605) faults.push(`${i.id} is too near the edge`);
    for (const j of islands) if (i.id < j.id && gap(i.id, j.id) < 78) faults.push(`${i.id} and ${j.id} are ${gap(i.id, j.id).toFixed(0)} apart; want 78`);
    const ends = lanes.filter((l) => l.from === i.id || l.to === i.id).length;
    if (ends < (i.deadEnd ? 1 : 2)) faults.push(`${i.id} has only ${ends} lane`);
    if (!Number.isFinite(wayLength(lanes, islands[0]!.id, i.id))) faults.push(`${i.id} cannot be reached`);
  }
  if (new Set(lanes.map((l) => l.id)).size !== lanes.length) faults.push("lane ids repeat");
  if (new Set(commissions.map((c) => c.id)).size !== commissions.length) faults.push("commission ids repeat");
  for (const l of lanes) {
    const room = (gap(l.from, l.to) - 54) / l.length;
    if (room < 19) faults.push(`${l.id} is too short on the map for ${l.length} lanterns (${room.toFixed(1)} each; want 19)`);
    const a = at.get(l.from)!, b = at.get(l.to)!;
    for (const i of islands) {
      if (i === a || i === b) continue;
      const t = Math.max(0, Math.min(1, ((i.x - a.x) * (b.x - a.x) + (i.y - a.y) * (b.y - a.y)) / gap(l.from, l.to) ** 2));
      const off = Math.hypot(a.x + t * (b.x - a.x) - i.x, a.y + t * (b.y - a.y) - i.y);
      if (off < 34) faults.push(`${l.id} passes ${off.toFixed(0)} from ${i.id}; want 34`);
    }
  }
  const side = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  for (const [n, l] of lanes.entries()) {
    for (const m of lanes.slice(n + 1)) {
      if (new Set([l.from, l.to, m.from, m.to]).size < 4) continue;
      const [a, b, c, d] = [l.from, l.to, m.from, m.to].map((id) => at.get(id)!) as [typeof islands[number], typeof islands[number], typeof islands[number], typeof islands[number]];
      if (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) faults.push(`${l.id} crosses ${m.id}`);
    }
  }
  const perCargo = CARGOES.map((c) => lanes.filter((l) => l.cargo === c).reduce((sum, l) => sum + l.length, 0));
  if (Math.min(...perCargo) < 0.55 * Math.max(...perCargo)) faults.push(`cargoes are uneven: ${CARGOES.map((c, i) => `${c} ${perCargo[i]}`).join(", ")}`);
  for (const c of commissions) if (c.value < 3 || c.value > 26) faults.push(`${c.id} is worth ${c.value}`);
  return faults;
}
