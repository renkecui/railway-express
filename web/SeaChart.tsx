import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { GameView } from "../shared/types.ts";
import { DRAWN_ISLANDS, DRAWN_LANES, type DrawnIsland, type DrawnLane } from "./geometry.ts";
import { cargoColour, playerColour, ShapeAt } from "./symbols.tsx";
import { describeLane } from "./words.ts";

export interface Route { from: string; to: string }

type ChartState = Pick<GameView, "lit" | "beacons" | "tide"> & { players: { id: string; name: string }[] };

interface Props {
  state: ChartState;
  /** Lanes the player may light now. */
  open: string[];
  /** Lanes lit since the player last moved. */
  fresh: string[];
  /** Commissions to point out: both islands get a ring. */
  routes: Route[];
  onPick: (lane: string) => void;
  /** Reports the lane under the pointer or focus, legal or not. */
  onLook: (lane: string | null) => void;
  /** A picture only: no scrolling and no controls. */
  still?: boolean;
}

const islandAt = new Map(DRAWN_ISLANDS.map((i) => [i.id, i]));

// Fixed elements: React skips them on every later render.
const DEPTHS = [0, 1, 2, 3].map((level) => (
  <g key={level} className={`depth depth-${level}`}>
    {DRAWN_ISLANDS.map((i) => <path key={i.id} className="depth-line" d={i.depths[level]} />)}
    {DRAWN_ISLANDS.map((i) => <path key={i.id} className="depth-fill" d={i.depths[level]} />)}
  </g>
));
const SHORES = DRAWN_ISLANDS.map((i) => <path key={i.id} className="shore" d={i.shore} />);
const NAMES = DRAWN_ISLANDS.map((i) => (
  <text key={i.id} className="island-name" x={i.label.x} y={i.label.y} textAnchor="middle">{i.name}</text>
));

/** Wider than the 1000-unit chart, so that names at the edges fit. */
const VIEW = { left: -20, width: 1050 };

export function SeaChart({ state, open, fresh, routes, onPick, onLook, still = false }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const seatOf = (player: string | undefined) => state.players.findIndex((p) => p.id === player);
  const openLanes = new Set(open);
  const freshLanes = new Set(fresh);

  // The chart is one tab stop; arrow keys move between the lanes that can be lit.
  const [focused, setFocused] = useState<string | null>(null);
  const ordered = DRAWN_LANES.filter((l) => openLanes.has(l.id)).map((l) => l.id);
  const tabStop = focused && openLanes.has(focused) ? focused : ordered[0];
  const steps: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  function step(from: string, by: number) {
    const next = ordered[(ordered.indexOf(from) + by + ordered.length) % ordered.length];
    scroller.current?.querySelector<SVGGElement>(`[data-lane="${next}"]`)?.focus();
  }

  // On small screens the chart is larger than its window. It starts in the middle and follows a marked
  // commission; if both islands do not fit, the whole chart is shown while the mark lasts.
  const [whole, setWhole] = useState(false);
  const [tooFar, setTooFar] = useState(false);
  const restAt = useRef({ x: 500, y: 325 });
  const target = routes.length === 1 ? `${routes[0]!.from} ${routes[0]!.to}` : "";
  const shrunk = whole || tooFar;
  const wasShrunk = useRef(true);
  useLayoutEffect(() => {
    const box = scroller.current;
    const mark = markOf(target);
    setTooFar(!still && box !== null && mark !== null && window.matchMedia(SMALL).matches && !fitsIn(box, mark));
  }, [target, still]);
  useLayoutEffect(() => {
    const box = scroller.current;
    const returning = wasShrunk.current;
    wasShrunk.current = shrunk;
    if (still || shrunk || !box || box.scrollWidth <= box.clientWidth + 1) return;
    const mark = markOf(target);
    if (mark && fitsIn(box, mark)) centre(box, mark.x, mark.y, !returning);
    else if (returning) centre(box, restAt.current.x, restAt.current.y, false);
  }, [shrunk, target, still]);

  function rememberPlace() {
    const box = scroller.current;
    if (!box || box.scrollWidth <= box.clientWidth + 1) return;
    restAt.current = { x: (box.scrollLeft + box.clientWidth / 2) / CHART_SCALE + VIEW.left, y: (box.scrollTop + box.clientHeight / 2) / CHART_SCALE };
  }

  return (
    <>
    <div className={shrunk ? "chart is-whole" : "chart"} ref={scroller} onScroll={rememberPlace}
      // With no lane to focus, the scrolling area itself has to be reachable by keyboard.
      role="group" aria-label="Map view" tabIndex={ordered.length > 0 ? undefined : 0}>
      <svg viewBox={`${VIEW.left} 0 ${VIEW.width} 650`} className={`tide-${state.tide}`} role="group" aria-label={ordered.length > 0 ? "Sea chart. Arrow keys move between lanes you can light" : "Sea chart"}>
        <defs>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#ffd27a" stopOpacity=".62" />
            <stop offset=".5" stopColor="#ffb347" stopOpacity=".2" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
          <pattern id="sand" width="9" height="9" patternUnits="userSpaceOnUse">
            <path className="grains" d="M1.5 2h0M6 1h0M4 5.5h0M8 7h0M1 8h0" />
          </pattern>
        </defs>
        {DEPTHS}
        {DRAWN_LANES.map((lane) => {
          const owner = state.lit[lane.id];
          return owner === undefined
            ? <DarkLane key={lane.id} lane={lane} open={openLanes.has(lane.id)} muted={open.length > 0 && !openLanes.has(lane.id)} />
            : <LitLane key={lane.id} lane={lane} seat={seatOf(owner)} fresh={freshLanes.has(lane.id)} />;
        })}
        {SHORES}
        {DRAWN_ISLANDS.filter((i) => i.port).map((i) => (
          <Beacon key={i.id} island={i} seat={seatOf(state.beacons[i.id])} />
        ))}
        {routes.map((r) => <RouteMark key={`${r.from}>${r.to}`} route={r} />)}
        {NAMES}
        {DRAWN_LANES.map((lane) => {
          const isOpen = openLanes.has(lane.id);
          const ownerName = state.players[seatOf(state.lit[lane.id])]?.name;
          const pick = isOpen ? {
            role: "button", tabIndex: lane.id === tabStop ? 0 : -1,
            "aria-label": `Light ${describeLane(lane, state.tide)}`,
            onClick: () => onPick(lane.id),
            onFocus: () => { setFocused(lane.id); onLook(lane.id); },
            onBlur: () => onLook(null),
            onKeyDown: (e: KeyboardEvent) => {
              const by = steps[e.key];
              if (by) {
                e.preventDefault();
                step(lane.id, by);
              }
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              onPick(lane.id);
            },
          } : {
            role: "img",
            "aria-label": `${describeLane(lane, state.tide)} ${ownerName ? `Lit by ${ownerName}.` : "Dark."}`,
            onClick: () => onLook(lane.id),
          };
          return (
            <g key={lane.id} data-lane={lane.id} className={isOpen ? "lane-hit is-open" : "lane-hit"} {...pick}
              onPointerEnter={() => onLook(lane.id)} onPointerLeave={(e) => e.pointerType === "mouse" && onLook(null)}>
              <path className="lane-ring" d={lane.hit} />
              <path className={lane.side ? "lane-target is-twin" : "lane-target"} d={lane.hit} />
            </g>
          );
        })}
      </svg>
    </div>
    {!still && <button type="button" className="btn btn-small map-size" aria-pressed={whole} onClick={() => setWhole(!whole)}>Whole map</button>}
    </>
  );
}

/** Small screens draw the chart at its own size and scroll it; must match styles.css. */
const SMALL = "(max-width: 959px)";
const CHART_SCALE = 1;

/** The middle and extent of a marked commission, given as "from to". */
function markOf(target: string) {
  const [from, to] = target.split(" ").map((id) => islandAt.get(id));
  if (!from || !to) return null;
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, width: Math.abs(from.x - to.x), height: Math.abs(from.y - to.y) };
}

const fitsIn = (box: HTMLElement, mark: { width: number; height: number }) =>
  mark.width * CHART_SCALE < box.clientWidth - 70 && mark.height * CHART_SCALE < box.clientHeight - 70;

function centre(box: HTMLElement, x: number, y: number, glide: boolean) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.scrollTo({
    left: (x - VIEW.left) * CHART_SCALE - box.clientWidth / 2, top: y * CHART_SCALE - box.clientHeight / 2,
    behavior: glide && !calm ? "smooth" : "auto",
  });
}

function DarkLane({ lane, open, muted }: { lane: DrawnLane; open: boolean; muted: boolean }) {
  return (
    <g className={`lane${open ? " is-open" : ""}${muted ? " is-muted" : ""}${lane.shoal ? " is-shoal" : ""}`} style={{ color: cargoColour(lane.cargo) }}>
      {lane.shoal && <path className="sandbar" d={lane.hit} />}
      {lane.shoal && <path className="sandbar-grain" d={lane.hit} />}
      <path className="rope" d={lane.rope} />
      {lane.floats.map((p, i) => (
        <g key={i}>
          <circle className="float" cx={p.x} cy={p.y} r="9.6" />
          {lane.cargo && <ShapeAt card={lane.cargo} x={p.x} y={p.y} size={11} />}
        </g>
      ))}
    </g>
  );
}

function LitLane({ lane, seat, fresh }: { lane: DrawnLane; seat: number; fresh: boolean }) {
  return (
    <g className="lit" style={{ color: playerColour(seat) }}>
      {fresh && <path className="fresh" d={lane.hit} />}
      <path className="lit-rope" d={lane.rope} />
      {lane.floats.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="25" fill="url(#glow)" />)}
      {lane.floats.map((p, i) => (
        <g key={i}>
          <path className="lantern" d={`M${p.x - 5} ${p.y - 10.5}h10l5.5 7.5v6l-5.5 7.5h-10l-5.5-7.5v-6Z`} />
          <circle className="flame" cx={p.x} cy={p.y} r="7.4" />
          <g className="flame-mark"><ShapeAt seat={seat} x={p.x} y={p.y} size={10.5} /></g>
        </g>
      ))}
    </g>
  );
}

/** A lighthouse on every beacon port: dark with "3" until someone claims it. */
function Beacon({ island: { x, y }, seat }: { island: DrawnIsland; seat: number }) {
  const claimed = seat >= 0;
  return (
    <g className={claimed ? "beacon is-claimed" : "beacon"} style={claimed ? { color: playerColour(seat) } : undefined}>
      {claimed && <circle cx={x} cy={y - 8} r="34" fill="url(#glow)" />}
      <path className="beams" d={`M${x - 9} ${y - 9}l-10-4.5v9ZM${x + 9} ${y - 9}l10-4.5v9Z`} />
      <path className="tower" d={`M${x - 4.5} ${y - 4}h9l3 18h-15Z`} />
      <path className="lamp" d={`M${x - 5} ${y - 13}h10v9h-10ZM${x - 6.5} ${y - 13}L${x} ${y - 19}L${x + 6.5} ${y - 13}Z`} />
      <circle className="beacon-badge" cx={x + 13} cy={y + 10} r="8.5" />
      {claimed
        ? <g className="beacon-mark"><ShapeAt seat={seat} x={x + 13} y={y + 10} size={11} /></g>
        : <text className="beacon-value" x={x + 13} y={y + 14} textAnchor="middle">3</text>}
    </g>
  );
}

function RouteMark({ route }: { route: Route }) {
  const a = islandAt.get(route.from), b = islandAt.get(route.to);
  if (!a || !b) return null;
  return (
    <g className="route-mark">
      <path className="route-line" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />
      {[a, b].map((i) => <circle key={i.id} className="route-ring" cx={i.x} cy={i.y} r="30" />)}
    </g>
  );
}
