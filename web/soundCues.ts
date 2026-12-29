/** Which sounds a change in the game makes, worked out from the views the client already gets. */
import { useEffect, useRef } from "react";
import type { GameView, LogEntry } from "../shared/types.ts";
import { playInTurn, prepareSound, type SoundName } from "./sound.ts";

/** One move adds a few log entries at most. More at once is the view catching up, as after a reconnect. */
const CATCHING_UP = 5;

/** The move's sound comes first, if any; then what the move led to. Nothing on the first view. */
export function cuesFor(before: GameView | null, after: GameView): SoundName[] {
  if (!before || before.you !== after.you) return [];
  const seen = before.log.at(-1)?.n ?? 0;
  if ((after.log.at(-1)?.n ?? 0) < seen) return [];
  const fresh = after.log.filter((e) => e.n > seen);
  if (fresh.length >= CATCHING_UP) return [];

  const cues: SoundName[] = [];
  const move = moveSound(before, after, fresh);
  if (move) cues.push(move);
  if (fresh.some((e) => e.kind === "lastTurns")) cues.push("lastTurns");
  if (after.phase === "over") {
    if (before.phase !== "over") cues.push("end");
  } else if (yourTurn(after) && !yourTurn(before)) cues.push("yourTurn");
  return cues;
}

const yourTurn = (game: GameView) => game.phase === "playing" && game.current === game.you;

/** Yours before others', and a route before tickets before cards. */
const RANK: SoundName[] = ["claim", "tickets", "take", "draw", "othersClaim", "othersTickets", "othersDraw"];

function moveSound(before: GameView, after: GameView, fresh: LogEntry[]): SoundName | undefined {
  const heard = fresh.flatMap((e): SoundName[] => {
    const mine = "player" in e && e.player === after.you;
    switch (e.kind) {
      case "took": return [mine ? "take" : "othersDraw"];
      case "blind": return [mine ? "draw" : "othersDraw"];
      case "lit": return [mine ? "claim" : "othersClaim"];
      // Yours sound when you draw them; everyone's first choice is not a move.
      case "kept": return mine || before.phase === "setup" ? [] : ["othersTickets"];
      default: return [];
    }
  });
  if (!before.offer && after.offer && after.phase !== "setup") heard.push("tickets");
  return RANK.find((sound) => heard.includes(sound));
}

/** Plays what each new view brings. The first view is only remembered, so arriving is silent. */
export function useGameSounds(game: GameView) {
  const seen = useRef<GameView | null>(null);
  useEffect(() => {
    prepareSound();
  }, []);
  useEffect(() => {
    const cues = cuesFor(seen.current, game);
    seen.current = game;
    playInTurn(cues);
  }, [game]);
}
