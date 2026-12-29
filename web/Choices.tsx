import type { Choice, GameView } from "../shared/types.ts";
import type { Route } from "./SeaChart.tsx";

/** Whatever the expansions let you do now. Pointing at a choice shows its place on the chart. */
export function Choices({ game, live, onChoose, onMark }: {
  game: GameView; live: boolean; onChoose: (id: string) => void; onMark: (routes: Route[]) => void;
}) {
  const { choices, must } = game.legal;
  if (choices.length === 0) return null;
  const groups = [...new Set(choices.map((c) => c.group ?? ""))].map((name) => [name, choices.filter((c) => (c.group ?? "") === name)] as const);
  const mark = (at?: string) => onMark(at ? [{ from: at, to: at }] : []);
  const button = (c: Choice) => (
    <li key={c.id}>
      <button type="button" className="btn choice" disabled={!live}
        onPointerEnter={() => mark(c.at)} onPointerLeave={() => mark()} onFocus={() => mark(c.at)} onBlur={() => mark()}
        onClick={() => { mark(); onChoose(c.id); }}>
        <span>{c.label}</span>
        {c.detail && <small>{c.detail}</small>}
        {!must && !c.endsTurn && <small>Does not use your turn</small>}
      </button>
    </li>
  );
  return (
    <section className={must ? "choices is-must" : "choices"} aria-labelledby="choices-title">
      <h2 id="choices-title">{must ? "Make a choice" : "You may also"}</h2>
      {groups.map(([name, list]) => (list.length > 5 && !must
        ? <details key={name}><summary>{name || "More choices"} ({list.length})</summary><ul>{list.map(button)}</ul></details>
        : <div key={name}>{name && <h3>{name}</h3>}<ul>{list.map(button)}</ul></div>))}
    </section>
  );
}
