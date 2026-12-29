import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { Cargo } from "../shared/chart.ts";
import { chartOf } from "../shared/expansions/index.ts";
import type { Extras, GameView, Voyage } from "../shared/types.ts";
import { drawingOf, type DrawnIsland, type DrawnLane, type Drawing } from "./geometry.ts";
import { cargoColour, playerColour, ShapeAt } from "./symbols.tsx";
import { themeOf } from "./themes/index.ts";
import type { Theme } from "./themes/theme.ts";
import { describeLane } from "./words.ts";

export interface Route { from: string; to: string }

type ChartState = Pick<GameView, "lit" | "tide"> & Partial<Pick<GameView, "voyage" | "extras" | "cargo">> & { players: { id: string; name: string }[] };

interface Props {
  state: ChartState;
  /** Lanes the player may light now. */
  open: string[];
  /** Commissions to point out: both islands get a ring. */
  routes: Route[];
  onPick: (lane: string) => void;
  /** Reports the lane under the pointer or focus, legal or not. */
  onLook: (lane: string | null) => void;
}

/** The parts that never change during a game: React skips them on every later render. */
interface Scenery { drawing: Drawing; theme: Theme; ground: ReactNode; places: ReactNode; names: ReactNode }
const sceneries = new Map<string, Scenery>();

function sceneryOf(voyage: Voyage): Scenery {
  let scenery = sceneries.get(voyage.chart);
  if (!scenery) {
    const theme = themeOf(voyage.chart);
    const { Ground, Place, Defs } = theme;
    const drawing = drawingOf(chartOf(voyage));
    const { islands } = drawing;
    scenery = {
      drawing, theme,
      ground: <>
        {Defs && <defs><Defs /></defs>}
        {Ground ? <g className="ground"><Ground /></g> : [0, 1, 2, 3].map((level) => (
          <g key={level} className={`depth depth-${level}`}>
            {islands.map((i) => <path key={i.id} className="depth-line" d={i.depths[level]} />)}
            {islands.map((i) => <path key={i.id} className="depth-fill" d={i.depths[level]} />)}
          </g>
        ))}
      </>,
      places: islands.map((i) => (Place ? <Place key={i.id} island={i} /> : <path key={i.id} className="shore" d={i.shore} />)),
      names: islands.map((i) => <text key={i.id} className="island-name" x={i.label.x} y={i.label.y} textAnchor="middle">{i.name}</text>),
    };
    sceneries.set(voyage.chart, scenery);
  }
  return scenery;
}

const AT_HOME: Voyage = { chart: "", addons: [] };

/** Wider than the 1000-unit chart, so that names at the edges fit. */
const VIEW = { left: -20, width: 1050 };

export function SeaChart({ state, open, routes, onPick, onLook }: Props) {
  const { voyage = AT_HOME, extras, cargo = {} } = state;
  const { drawing: { islands, lanes: drawnLanes, islandAt }, theme, ground, places, names } = sceneryOf(voyage);
  const lanes = drawnLanes.map((l) => (l.id in cargo ? { ...l, cargo: cargo[l.id] as Cargo | null } : l));
  const scroller = useRef<HTMLDivElement>(null);
  const seatOf = (player: string | undefined) => state.players.findIndex((p) => p.id === player);
  const openLanes = new Set(open);

  // On small screens the chart is larger than its window: start in the middle, then follow the marked route.
  const target = routes.length === 1 ? `${routes[0]!.from} ${routes[0]!.to}` : "";
  useEffect(() => {
    const box = scroller.current;
    if (!box || box.scrollWidth <= box.clientWidth + 1) return;
    const scale = box.scrollWidth / VIEW.width;
    const [from, to] = target.split(" ").map((id) => islandAt.get(id));
    let x = 500, y = 325;
    if (from && to) {
      // Show both islands if they fit, otherwise the first.
      const fits = Math.abs(from.x - to.x) * scale < box.clientWidth - 70 && Math.abs(from.y - to.y) * scale < box.clientHeight - 70;
      ({ x, y } = fits ? { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 } : from);
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({
      left: (x - VIEW.left) * scale - box.clientWidth / 2, top: y * scale - box.clientHeight / 2,
      behavior: calm || !target ? "auto" : "smooth",
    });
  }, [target]);

  return (
    <div className="chart" ref={scroller}>
      <svg viewBox={`${VIEW.left} 0 ${VIEW.width} 650`} className={`tide-${state.tide}`} role="group" aria-label="Sea chart">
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
        {ground}
        {lanes.map((lane) => {
          const owner = state.lit[lane.id];
          return owner === undefined
            ? <DarkLane key={lane.id} theme={theme} lane={lane} open={openLanes.has(lane.id)} muted={open.length > 0 && !openLanes.has(lane.id)} />
            : <LitLane key={lane.id} theme={theme} lane={lane} seat={seatOf(owner)} />;
        })}
        {places}
        {islands.filter((i) => i.port).map((i) => (
          <Lighthouse key={i.id} theme={theme} island={i} />
        ))}
        {routes.map((r) => <RouteMark key={`${r.from}>${r.to}`} route={r} drawing={drawingOf(chartOf(voyage))} />)}
        {names}
        {extras?.marks.map((m, i, all) => <Mark nth={all.slice(0, i).filter((o) => o.at === m.at).length} key={`${m.at} ${m.text} ${m.title}`} mark={m} seat={seatOf(m.owner)} drawing={drawingOf(chartOf(voyage))} />)}
        {lanes.map((lane) => {
          const isOpen = openLanes.has(lane.id);
          const ownerName = state.players[seatOf(state.lit[lane.id])]?.name;
          const pick = isOpen ? {
            role: "button", tabIndex: 0,
            "aria-label": `Light ${describeLane(lane, state.tide, voyage)}`,
            onClick: () => onPick(lane.id),
            onFocus: () => onLook(lane.id),
            onBlur: () => onLook(null),
            onKeyDown: (e: KeyboardEvent) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              onPick(lane.id);
            },
          } : {
            role: "img",
            "aria-label": `${describeLane(lane, state.tide, voyage)} ${ownerName ? `Lit by ${ownerName}.` : "Dark."}`,
            onClick: () => onLook(lane.id),
          };
          return (
            <g key={lane.id} className={isOpen ? "lane-hit is-open" : "lane-hit"} {...pick}
              onPointerEnter={() => onLook(lane.id)} onPointerLeave={(e) => e.pointerType === "mouse" && onLook(null)}>
              <path className="lane-ring" d={lane.hit} />
              <path className={lane.side ? "lane-target is-twin" : "lane-target"} d={lane.hit} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function DarkLane({ theme: { Way, Space }, lane, open, muted }: { theme: Theme; lane: DrawnLane; open: boolean; muted: boolean }) {
  return (
    <g className={`lane${open ? " is-open" : ""}${muted ? " is-muted" : ""}${lane.shoal ? " is-shoal" : ""}${tagClasses(lane)}`} style={{ color: cargoColour(lane.cargo) }}>
      {lane.shoal && <path className="sandbar" d={lane.hit} />}
      {lane.shoal && <path className="sandbar-grain" d={lane.hit} />}
      {Way ? <Way lane={lane} lit={false} /> : <path className="rope" d={lane.rope} />}
      {lane.floats.map((p, i) => (
        <g key={i}>
          {Space ? <g className="space" transform={`translate(${p.x} ${p.y})`}><Space lane={lane} /></g> : <circle className="float" cx={p.x} cy={p.y} r="9.6" />}
          {lane.cargo && <ShapeAt card={lane.cargo} x={p.x} y={p.y} size={11} />}
        </g>
      ))}
    </g>
  );
}

function LitLane({ theme: { Way, Lantern }, lane, seat }: { theme: Theme; lane: DrawnLane; seat: number }) {
  return (
    <g className="lit" style={{ color: playerColour(seat) }}>
      {Way ? <Way lane={lane} lit /> : <path className="lit-rope" d={lane.rope} />}
      {lane.floats.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="25" fill="url(#glow)" />)}
      {lane.floats.map((p, i) => (
        <g key={i}>
          {Lantern ? <g transform={`translate(${p.x} ${p.y})`}><Lantern /></g> : <>
            <path className="lantern" d={`M${p.x - 5} ${p.y - 10.5}h10l5.5 7.5v6l-5.5 7.5h-10l-5.5-7.5v-6Z`} />
            <circle className="flame" cx={p.x} cy={p.y} r="7.4" />
          </>}
          <g className="flame-mark"><ShapeAt seat={seat} x={p.x} y={p.y} size={10.5} /></g>
        </g>
      ))}
    </g>
  );
}

/** Marks a port. It is only a landmark. */
function Lighthouse({ theme: { Landmark }, island }: { theme: Theme; island: DrawnIsland }) {
  const { x, y } = island;
  if (Landmark) return <Landmark island={island} />;
  return (
    <g>
      <path className="beams" d={`M${x - 9} ${y - 9}l-10-4.5v9ZM${x + 9} ${y - 9}l10-4.5v9Z`} />
      <path className="tower" d={`M${x - 4.5} ${y - 4}h9l3 18h-15Z`} />
      <path className="lamp" d={`M${x - 5} ${y - 13}h10v9h-10ZM${x - 6.5} ${y - 13}L${x} ${y - 19}L${x + 6.5} ${y - 13}Z`} />
    </g>
  );
}

function RouteMark({ route, drawing: { islandAt, lanes } }: { route: Route; drawing: Drawing }) {
  const a = islandAt.get(route.from), b = islandAt.get(route.to);
  const lane = lanes.find((l) => l.id === route.from);
  if (lane) return <g className="route-mark"><path className="route-lane" d={lane.hit} /></g>;
  if (!a || !b) return null;
  return (
    <g className="route-mark">
      <path className="route-line" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />
      {[...new Set([a, b])].map((i) => <circle key={i.id} className="route-ring" cx={i.x} cy={i.y} r="30" />)}
    </g>
  );
}

/** A tag "ferry" becomes the class tag-lane-ferry, for themes to style. */
const tagClasses = (lane: DrawnLane) => (lane.tags ?? []).map((t) => ` tag-lane-${t}`).join("");

/** A badge that an expansion puts beside an island or on a lane. */
function Mark({ mark, nth, seat, drawing: { islandAt, lanes } }: { mark: Extras["marks"][number]; /** How many others the place already has. */ nth: number; seat: number; drawing: Drawing }) {
  const island = islandAt.get(mark.at);
  const at = island ? { x: island.x - 15, y: island.y - 13 } : lanes.find((l) => l.id === mark.at)?.middle;
  if (!at) return null;
  const half = 5 + mark.text.length * 4;
  const y = at.y - nth * 17;
  return (
    <g className="mark" style={seat >= 0 ? { color: playerColour(seat) } : undefined}>
      <title>{mark.title}</title>
      <rect x={at.x - half} y={y - 9} width={half * 2} height="18" rx="9" />
      <text x={at.x} y={y + 4} textAnchor="middle">{mark.text}</text>
    </g>
  );
}
