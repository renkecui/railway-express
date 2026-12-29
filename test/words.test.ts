import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createGame, viewFor } from "../shared/game.ts";
import type { GameView, LogEntry } from "../shared/types.ts";
import { describePayment, freshLanes, joinWords, latestMove, logSentence, turnText } from "../web/words.ts";
import { Log } from "../web/Log.tsx";

const base = viewFor(createGame([{ id: "a", name: "Ada" }, { id: "b", name: "Bo" }], 1), "a");
const view = (changes: Partial<GameView>): GameView => ({ ...base, phase: "playing", offer: null, current: "a", ...changes });
const log = (...entries: LogEntry[]) => entries.map((e, i) => ({ ...e, n: i + 1 }));

describe("wording", () => {
  it("joins lists and payments", () => {
    expect([joinWords([]), joinWords(["a"]), joinWords(["a", "b"]), joinWords(["a", "b", "c"])]).toEqual(["", "a", "a and b", "a, b and c"]);
    expect(describePayment({ cargo: "coral", cargoCount: 2, moonCount: 1 })).toBe("2 red and 1 locomotive");
    expect(describePayment({ cargo: "moon", cargoCount: 0, moonCount: 3 })).toBe("3 locomotives");
  });

  it("says whose turn it is", () => {
    expect(turnText(base)).toBe("Choose your tickets");
    expect(turnText(view({}))).toBe("Your turn");
    expect(turnText(view({ drawn: true }))).toBe("Your turn: draw a second card");
    expect(turnText(view({ current: "b" }))).toBe("Bo to play");
    expect(turnText(view({ phase: "over", current: null }))).toBe("The game is over");
  });

  it("has a sentence for every kind of log entry", () => {
    const entries: [LogEntry, string][] = [
      [{ kind: "took", player: "a", card: "kelp" }, "You took a green card."],
      [{ kind: "took", player: "b", card: "copper" }, "Bo took an orange card."],
      [{ kind: "took", player: "b", card: "moon" }, "Bo took a face-up locomotive."],
      [{ kind: "blind", player: "b" }, "Bo drew from the deck."],
      [{ kind: "lit", player: "b", lane: "toronto-montreal", points: 4 }, "Bo claimed Toronto to Montréal for 4 points."],
      [{ kind: "kept", player: "a", count: 2 }, "You kept 2 tickets."],
      [{ kind: "passed", player: "b" }, "Bo passed."],
      [{ kind: "swept" }, "Three locomotives were face up, so all five cards were replaced."],
      [{ kind: "lastTurns", player: "a" }, "You are nearly out of trains. Everyone gets one last turn."],
    ];
    for (const [entry, sentence] of entries) expect(logSentence(base, entry)).toBe(sentence);
  });

  it("renders every log entry", () => {
    const html = renderToStaticMarkup(createElement(Log, { game: view({ log: log({ kind: "swept" }, { kind: "took", player: "b", card: "jet" }) }) }));
    expect(html).toContain("Bo took a black card.");
    expect(html).not.toContain("></li>");
  });

  it("marks only what rivals claimed since your last move", () => {
    const lit = (player: string, lane: string): LogEntry => ({ kind: "lit", player, lane, points: 3 });
    const v = view({ log: log(lit("b", "old"), lit("a", "mine"), { kind: "swept" }, lit("b", "new")) });
    expect(freshLanes(v)).toEqual(["new"]);
    expect(freshLanes(view({ log: log(lit("b", "one"), lit("a", "mine")) }))).toEqual([]);
  });

  it("keeps the last real move in view, past replaced cards", () => {
    expect(latestMove(view({ log: log({ kind: "passed", player: "b" }, { kind: "swept" }) }))).toBe("Bo passed.");
    expect(latestMove(view({ log: [] }))).toBe("");
  });
});
