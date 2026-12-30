import { useEffect, useRef } from "react";
import type { Choice, GameView } from "../shared/types.ts";
import type { Route } from "./SeaChart.tsx";

/**
 * The choice last pressed, until the answer comes: the button, its place among the controls, and the panel around them.
 * Kept outside the component, because the game puts choices that must be made elsewhere on the page, so the answer can
 * remount it.
 */
let pressed: { button: HTMLElement; at: number; around: Element | null } | null = null;
const controls = (within: Element | null | undefined) => [...within?.querySelectorAll<HTMLElement>("button, summary") ?? []];

/** Whatever the expansions let you do now. Pointing at a choice shows its place on the chart. */
export function Choices({ game, live, onChoose, onMark }: {
  game: GameView; live: boolean; onChoose: (id: string) => void; onMark: (routes: Route[]) => void;
}) {
  const { choices, must } = game.legal;
  const section = useRef<HTMLElement>(null);
  // The pressed button is often gone once the answer comes. The keyboard then goes on at the choice now in its place, or
  // the last one, or at the top of the panel when no choice is left. Other news may come first, with the button still there.
  useEffect(() => {
    const was = pressed;
    if (!was || (was.button.isConnected && !live)) return;
    pressed = null;
    if (was.button.isConnected || !was.around?.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    const here = controls(section.current), at = Math.min(was.at, here.length - 1);
    // Buttons in a closed list cannot take focus, so each is tried in turn.
    for (const control of [...here.slice(at), ...here.slice(0, at).reverse(), ...controls(was.around)]) {
      control.focus();
      if (document.activeElement === control) return;
    }
  }, [choices, live]);
  if (choices.length === 0) return null;
  const groups = [...new Set(choices.map((c) => c.group ?? ""))].map((name) => [name, choices.filter((c) => (c.group ?? "") === name)] as const);
  const mark = (at?: string) => onMark(at ? [{ from: at, to: at }] : []);
  const button = (c: Choice) => (
    <li key={c.id}>
      {/* Unavailable buttons stay focusable, so that the keyboard keeps its place while a choice is answered. */}
      <button type="button" className="btn choice" aria-disabled={!live}
        onPointerEnter={() => mark(c.at)} onPointerLeave={() => mark()} onFocus={() => mark(c.at)} onBlur={() => mark()}
        onClick={(e) => {
          if (!live) return;
          pressed = { button: e.currentTarget, at: controls(section.current).indexOf(e.currentTarget), around: section.current?.parentElement ?? null };
          mark();
          onChoose(c.id);
        }}>
        <span>{c.label}</span>
        {c.detail && <small>{c.detail}</small>}
        {!must && !c.endsTurn && <small>Does not use your turn</small>}
      </button>
    </li>
  );
  return (
    <section ref={section} className={must ? "choices is-must" : "choices"} aria-labelledby="choices-title">
      <h2 id="choices-title">{must ? "Make a choice" : "You may also"}</h2>
      {groups.map(([name, list]) => (list.length > 5 && !must
        ? <details key={name}><summary>{name || "More choices"} ({list.length})</summary><ul>{list.map(button)}</ul></details>
        : <div key={name}>{name && <h3>{name}</h3>}<ul>{list.map(button)}</ul></div>))}
    </section>
  );
}
