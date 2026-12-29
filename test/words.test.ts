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
    expect(describePayment({ cargo: "coral", cargoCount: 2, moonCount: 1 })).toBe("2 coral and 1 moonlight");
    expect(describePayment({ cargo: "moon", cargoCount: 0, moonCount: 3 })).toBe("3 moonlight");
  });

  it("says whose turn it is", () => {
    expect(turnText(base)).toBe("Choose your commissions");
    expect(turnText(view({}))).toBe("Your turn");
    expect(turnText(view({ current: "b" }))).toBe("Bo to play");
    expect(turnText(view({ phase: "over", current: null }))).toBe("The oil has run out");
  });

  it("has a sentence for every kind of log entry", () => {
    const entries: [LogEntry, string][] = [
      [{ kind: "swept", player: "a", card: "kelp", count: 1, extra: 1 }, "You swept 1 kelp and drew 1 more."],
      [{ kind: "blind", player: "b", count: 1 }, "Bo drew 1 card from the deck."],
      [{ kind: "lit", player: "b", lane: "wrenhaven-cinder", points: 3 }, "Bo lit Wrenhaven to Cinder Key for 3 points."],
      [{ kind: "beacon", player: "b", island: "wrenhaven" }, "Bo lit the beacon at Wrenhaven."],
      [{ kind: "kept", player: "a", count: 2 }, "You kept 2 commissions."],
      [{ kind: "passed", player: "b" }, "Bo passed."],
      [{ kind: "tide", tide: "low" }, "The tide is now low."],
      [{ kind: "lastTurns", player: "a" }, "You are nearly out of lanterns. Everyone else gets one last turn."],
    ];
    for (const [entry, sentence] of entries) expect(logSentence(base, entry)).toBe(sentence);
  });

  it("leaves no blank rows for a game saved before beacons were removed", () => {
    const saved = createGame([{ id: "a", name: "Ada" }, { id: "b", name: "Bo" }], 1);
    saved.log = log({ kind: "beacon", player: "b", island: "wrenhaven" }, { kind: "passed", player: "a" });
    const html = renderToStaticMarkup(createElement(Log, { game: viewFor(JSON.parse(JSON.stringify(saved)), "a") }));
    expect(html).toContain("Bo lit the beacon at Wrenhaven.");
    expect(html).not.toContain("></li>");
  });

  it("marks only what rivals lit since your last move", () => {
    const lit = (player: string, lane: string): LogEntry => ({ kind: "lit", player, lane, points: 3 });
    const v = view({ log: log(lit("b", "old"), lit("a", "mine"), { kind: "tide", tide: "low" }, lit("b", "new"), { kind: "beacon", player: "b", island: "wrenhaven" }) });
    expect(freshLanes(v)).toEqual(["new"]);
    expect(freshLanes(view({ log: log(lit("b", "one"), lit("a", "mine")) }))).toEqual([]);
  });

  it("keeps the last real move in view, past beacons and tides", () => {
    expect(latestMove(view({ log: log({ kind: "passed", player: "b" }, { kind: "tide", tide: "high" }) }))).toBe("Bo passed.");
    expect(latestMove(view({ log: [] }))).toBe("");
  });
});
