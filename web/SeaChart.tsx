import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { Cargo } from "../shared/chart.ts";
import { listing } from "../shared/catalogue.ts";
import type { Extras, GameView, Voyage } from "../shared/types.ts";
import { chartOf, themeOf } from "./expansions.ts";
import { drawingOf, type Drawing, type DrawnLane, type Space } from "./geometry.ts";
import { cargoColour, playerColour, playerInk, ShapeAt } from "./symbols.tsx";
import type { Theme } from "./themes/theme.ts";
import { describeLane } from "./words.ts";

export interface Route { from: string; to: string }

type ChartState = Pick<GameView, "lit"> & Partial<Pick<GameView, "voyage" | "extras" | "cargo">> & { players: { id: string; name: string }[] };

interface Props {
  state: ChartState;
  /** Routes the player may claim now. */
  open: string[];
  /** Routes claimed since the player last moved. */
  fresh: string[];
  /** Tickets to point out: both cities get a ring. */
  routes: Route[];
  highlightedPlayer?: string | null;
  onPick: (lane: string) => void;
  /** Reports the lane under the pointer or focus, legal or not. */
  onLook: (lane: string | null) => void;
  /** A picture only: no scrolling and no controls. */
  still?: boolean;
}

/** The parts that never change during a game: React skips them on every later render. */
interface Scenery { drawing: Drawing; theme: Theme; ground: ReactNode; places: ReactNode; names: ReactNode }
const sceneries = new Map<string, Scenery>();

function sceneryOf(voyage: Voyage): Scenery {
  let scenery = sceneries.get(voyage.chart);
  if (!scenery) {
    const theme = themeOf(voyage.chart), drawing = drawingOf(chartOf(voyage));
    const { Ground, Place, Landmark, Defs } = theme, { islands } = drawing;
    scenery = {
      drawing, theme,
      ground: <>{Defs && <defs><Defs /></defs>}{Ground && <g className="ground"><Ground /></g>}</>,
      places: islands.map((i) => (
        <g key={i.id}>{Place ? <Place island={i} /> : <path className="shore" d={i.shore} />}{i.port && Landmark && <Landmark island={i} />}</g>
      )),
      names: islands.map((i) => <text key={i.id} className="island-name" x={i.label.x} y={i.label.y} textAnchor="middle">{i.name}</text>),
    };
    sceneries.set(voyage.chart, scenery);
  }
  return scenery;
}

const AT_HOME: Voyage = { chart: "", addons: [] };

/** Wider than the 1000-unit chart, so that names at the edges fit. */
const VIEW = { left: -20, width: 1050 };

export function SeaChart({ state, open, fresh, routes, highlightedPlayer = null, onPick, onLook, still = false }: Props) {
  const { voyage = AT_HOME, extras, cargo = {} } = state;
  const { drawing, theme, ground, places, names } = sceneryOf(voyage);
  const { islandAt } = drawing;
  const lanes = drawing.lanes.map((l) => (l.id in cargo ? { ...l, cargo: cargo[l.id] as Cargo | null } : l));
  const scroller = useRef<HTMLDivElement>(null);
  const seatOf = (player: string | undefined) => state.players.findIndex((p) => p.id === player);
  const openLanes = new Set(open);
  const freshLanes = new Set(fresh);

  // The chart is one tab stop; arrow keys move between the lanes that can be lit.
  const [focused, setFocused] = useState<string | null>(null);
  const ordered = lanes.filter((l) => openLanes.has(l.id)).map((l) => l.id);
  const tabStop = focused && openLanes.has(focused) ? focused : ordered[0];
  const steps: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  function step(from: string, by: number) {
    const next = ordered[(ordered.indexOf(from) + by + ordered.length) % ordered.length];
    scroller.current?.querySelector<SVGGElement>(`[data-lane="${next}"]`)?.focus();
  }

  // On phones, scale starts at the chart's drawn size. The whole-map scale is the smallest one that fits.
  const [zoom, setZoom] = useState(1);
  const [fitZoom, setFitZoom] = useState(0.4);
  const small = window.matchMedia(SMALL).matches;
  const minZoom = small ? fitZoom : 1;
  const maxZoom = small ? Math.max(3, fitZoom * 7) : 3;
  const whole = zoom <= minZoom + 0.01;
  const [tooFar, setTooFar] = useState(false);
  const restAt = useRef({ x: 500, y: 325 });
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const target = routes.length === 1 ? `${routes[0]!.from} ${routes[0]!.to}` : "";
  const shrunk = whole || tooFar;
  const wasShrunk = useRef(true);
  useLayoutEffect(() => {
    if (still) return;
    const box = scroller.current;
    if (!box) return;
    const resize = () => {
      if (!window.matchMedia(SMALL).matches) { setFitZoom(1); setZoom((current) => Math.max(1, current)); return; }
      const fit = Math.min(box.clientWidth / VIEW.width, box.clientHeight / 650);
      setFitZoom(fit);
      setZoom((current) => Math.max(fit, current));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    return () => observer.disconnect();
  }, [still]);
  useLayoutEffect(() => {
    const box = scroller.current;
    const mark = markOf(target, islandAt);
    setTooFar(!still && box !== null && mark !== null && window.matchMedia(SMALL).matches && !fitsIn(box, mark));
  }, [target, still, islandAt]);
  useLayoutEffect(() => {
    const box = scroller.current;
    const returning = wasShrunk.current;
    wasShrunk.current = shrunk;
    if (still || shrunk || !box || box.scrollWidth <= box.clientWidth + 1) return;
    const mark = markOf(target, islandAt);
    if (mark && fitsIn(box, mark)) centre(box, mark.x, mark.y, !returning, scaleOf(box));
    else if (returning) centre(box, restAt.current.x, restAt.current.y, false);
  }, [shrunk, target, still, islandAt, zoom]);

  function rememberPlace() {
    const box = scroller.current;
    if (!box || box.scrollWidth <= box.clientWidth + 1) return;
    const scale = scaleOf(box);
    restAt.current = { x: (box.scrollLeft + box.clientWidth / 2) / scale + VIEW.left, y: (box.scrollTop + box.clientHeight / 2) / scale };
  }

  function changeZoom(factor: number) {
    setZoom((current) => Math.max(minZoom, Math.min(maxZoom, current * factor)));
  }

  function dragStart(event: PointerEvent<HTMLDivElement>) {
    if (still || event.pointerType !== "mouse" || event.button !== 0 || (event.target as Element).closest(".lane-hit")) return;
    const box = scroller.current;
    if (!box) return;
    drag.current = { x: event.clientX, y: event.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };
    box.setPointerCapture(event.pointerId);
  }

  function dragMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current, box = scroller.current;
    if (!start || !box) return;
    if (Math.abs(event.clientX - start.x) + Math.abs(event.clientY - start.y) > 4) start.moved = true;
    box.scrollLeft = start.left + start.x - event.clientX;
    box.scrollTop = start.top + start.y - event.clientY;
  }

  function dragEnd(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.moved) {
      event.preventDefault();
      event.stopPropagation();
    }
    drag.current = null;
  }

  const zoomStyle = still || shrunk ? undefined : small
    ? { width: `${VIEW.width * zoom}px`, height: `${650 * zoom}px` }
    : { width: `${zoom * 100}%`, height: `${zoom * 100}%` };

  return (
    <>
    <div className={shrunk ? "chart is-whole" : "chart"} ref={scroller} onScroll={rememberPlace}
      onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}
      onWheel={(event) => { if (!still) { event.preventDefault(); changeZoom(event.deltaY < 0 ? 1.12 : 1 / 1.12); } }}
      // With no lane to focus, the scrolling area itself has to be reachable by keyboard.
      role="group" aria-label="Map view" tabIndex={ordered.length > 0 ? undefined : 0}>
      <svg style={zoomStyle} viewBox={`${VIEW.left} 0 ${VIEW.width} 650`} role="group" aria-label={`Map of ${voyage.chart ? listing(voyage.chart).name : "North America"}${ordered.length > 0 ? ". Arrow keys move between routes you can claim" : ""}`}>
        {ground}
        {lanes.map((lane) => {
          const owner = state.lit[lane.id];
          return owner === undefined
            ? <DarkLane key={lane.id} theme={theme} lane={lane} open={openLanes.has(lane.id)} muted={open.length > 0 && !openLanes.has(lane.id)} />
            : <LitLane key={lane.id} theme={theme} lane={lane} seat={seatOf(owner)} fresh={freshLanes.has(lane.id)} highlighted={owner === highlightedPlayer} />;
        })}
        {places}
        {routes.map((r) => <RouteMark key={`${r.from}>${r.to}`} route={r} drawing={drawing} />)}
        {names}
        {extras?.marks.map((m, i, all) => <Mark nth={all.slice(0, i).filter((o) => o.at === m.at).length} key={`${m.at} ${m.text} ${m.title}`} mark={m} seat={seatOf(m.owner)} drawing={drawing} />)}
        {lanes.map((lane) => {
          const isOpen = openLanes.has(lane.id);
          const ownerName = state.players[seatOf(state.lit[lane.id])]?.name;
          const pick = isOpen ? {
            role: "button", tabIndex: lane.id === tabStop ? 0 : -1,
            "aria-label": `Claim ${describeLane(lane, voyage)}`,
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
            "aria-label": `${describeLane(lane, voyage)} ${ownerName ? `Claimed by ${ownerName}.` : "Open."}`,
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
    {!still && <div className="map-controls" role="group" aria-label="Map zoom controls">
      <button type="button" className="btn btn-small" aria-label="Zoom out" disabled={zoom <= minZoom + 0.01} onClick={() => changeZoom(1 / 1.2)}>−</button>
      <button type="button" className="btn btn-small" aria-label="Zoom in" disabled={zoom >= maxZoom - 0.01} onClick={() => changeZoom(1.2)}>+</button>
      <button type="button" className="btn btn-small map-size" aria-pressed={whole} onClick={() => setZoom(minZoom)}>Whole map</button>
    </div>}
    </>
  );
}

/** Small screens draw the chart at its own size and scroll it; must match styles.css. */
const SMALL = "(max-width: 959px)";
const scaleOf = (box: HTMLElement) => (box.querySelector("svg")?.getBoundingClientRect().width ?? VIEW.width) / VIEW.width;

/** The middle and extent of a marked commission, given as "from to". */
function markOf(target: string, islandAt: Drawing["islandAt"]) {
  const [from, to] = target.split(" ").map((id) => islandAt.get(id));
  if (!from || !to) return null;
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, width: Math.abs(from.x - to.x), height: Math.abs(from.y - to.y) };
}

const fitsIn = (box: HTMLElement, mark: { width: number; height: number }) =>
  mark.width < box.clientWidth - 70 && mark.height < box.clientHeight - 70;

function centre(box: HTMLElement, x: number, y: number, glide: boolean, scale = 1) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.scrollTo({
    left: (x - VIEW.left) * scale - box.clientWidth / 2, top: y * scale - box.clientHeight / 2,
    behavior: glide && !calm ? "smooth" : "auto",
  });
}

const place = ({ x, y, angle }: Space) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`;

/** Empty spaces in the colour of the cards they cost. */
function DarkLane({ theme: { Way, Sign }, lane, open, muted }: { theme: Theme; lane: DrawnLane; open: boolean; muted: boolean }) {
  return (
    <g className={`lane${open ? " is-open" : ""}${muted ? " is-muted" : ""}${tagClasses(lane)}`} style={{ color: cargoColour(lane.cargo) }}>
      {Way && <Way lane={lane} lit={false} />}
      {lane.spaces.map((space, i) => (
        <g key={i} transform={place(space)}>
          <rect className="space" x={-lane.size / 2} y={-5.6} width={lane.size} height={11.2} rx={2} />
          {Sign && <Sign lane={lane} index={i} lit={false} />}
        </g>
      ))}
    </g>
  );
}

/** A plastic train on every space, in its owner's colour. */
function LitLane({ theme: { Way, Sign }, lane, seat, fresh, highlighted }: { theme: Theme; lane: DrawnLane; seat: number; fresh: boolean; highlighted: boolean }) {
  const w = lane.size + 1.5;
  return (
    <g className={`lit${highlighted ? " is-highlighted" : ""}${tagClasses(lane)}`} style={{ color: playerColour(seat) }}>
      {Way && <Way lane={lane} lit />}
      {fresh && <path className="fresh" d={lane.hit} />}
      {lane.spaces.map((space, i) => (
        <g key={i} transform={place(space)}>
          <rect className="train-shadow" x={-w / 2 - 1.2} y={-8} width={w + 2.4} height={18.6} rx={4.5} />
          <rect className="train" x={-w / 2} y={-8} width={w} height={16} rx={3.5} />
          <path className="train-roof" d={`M${-w / 2 + 4} -5H${w / 2 - 4}`} />
          <g style={{ color: playerInk(seat) }}><ShapeAt seat={seat} x={0} y={1.2} size={10.5} /></g>
          {Sign && <Sign lane={lane} index={i} lit />}
        </g>
      ))}
    </g>
  );
}

function RouteMark({ route, drawing: { islandAt, lanes } }: { route: Route; drawing: Drawing }) {
  const lane = lanes.find((l) => l.id === route.from);
  if (lane) return <g className="route-mark"><path className="route-lane" d={lane.hit} /></g>;
  const a = islandAt.get(route.from), b = islandAt.get(route.to);
  if (!a || !b) return null;
  return (
    <g className="route-mark">
      <path className="route-line" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />
      {[...new Set([a, b])].map((i) => <circle key={i.id} className="route-ring" cx={i.x} cy={i.y} r={i.port ? 30 : 24} />)}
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
