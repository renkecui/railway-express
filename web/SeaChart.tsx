import { useEffect, useRef, type KeyboardEvent } from "react";
import type { GameView } from "../shared/types.ts";
import { DRAWN_ISLANDS, DRAWN_LANES, type DrawnLane, type Space } from "./geometry.ts";
import { cargoColour, inkOn, playerColour, playerInk, ShapeAt } from "./symbols.tsx";
import { describeLane } from "./words.ts";
import { WORLD_MAP } from "./WorldMap.tsx";

export interface Route { from: string; to: string }

type ChartState = Pick<GameView, "lit"> & { players: { id: string; name: string }[] };

interface Props {
  state: ChartState;
  /** Routes the player may claim now. */
  open: string[];
  /** Tickets to point out: both cities get a ring. */
  routes: Route[];
  onPick: (lane: string) => void;
  /** Reports the lane under the pointer or focus, legal or not. */
  onLook: (lane: string | null) => void;
}

const islandAt = new Map(DRAWN_ISLANDS.map((i) => [i.id, i]));

// Fixed elements: React skips them on every later render.
const SHORES = DRAWN_ISLANDS.map((i) => <path key={i.id} className="shore" d={i.shore} />);
const NAMES = DRAWN_ISLANDS.map((i) => (
  <text key={i.id} className="island-name" x={i.label.x} y={i.label.y} textAnchor="middle">{i.name}</text>
));

/** Wider than the 1000-unit chart, so that names at the edges fit. */
const VIEW = { left: -20, width: 1050 };

export function SeaChart({ state, open, routes, onPick, onLook }: Props) {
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
      <svg viewBox={`${VIEW.left} 0 ${VIEW.width} 650`} role="group" aria-label="Map of North America">
        <defs>
          <filter id="train-shadow" x="-30%" y="-60%" width="160%" height="240%">
            <feDropShadow dx="0" dy="1.6" stdDeviation="1" floodColor="#06161c" floodOpacity=".75" />
          </filter>
        </defs>
        {WORLD_MAP}
        {DRAWN_LANES.map((lane) => {
          const owner = state.lit[lane.id];
          return owner === undefined
            ? <DarkLane key={lane.id} lane={lane} open={openLanes.has(lane.id)} muted={open.length > 0 && !openLanes.has(lane.id)} />
            : <LitLane key={lane.id} lane={lane} seat={seatOf(owner)} />;
        })}
        {SHORES}
        {routes.map((r) => <RouteMark key={`${r.from}>${r.to}`} route={r} />)}
        {NAMES}
        {DRAWN_LANES.map((lane) => {
          const isOpen = openLanes.has(lane.id);
          const ownerName = state.players[seatOf(state.lit[lane.id])]?.name;
          const pick = isOpen ? {
            role: "button", tabIndex: 0,
            "aria-label": `Claim ${describeLane(lane)}`,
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
            "aria-label": `${describeLane(lane)} ${ownerName ? `Claimed by ${ownerName}.` : "Open."}`,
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

const place = ({ x, y, angle }: Space) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`;

/** Empty spaces in the colour of the cards they cost. */
function DarkLane({ lane, open, muted }: { lane: DrawnLane; open: boolean; muted: boolean }) {
  return (
    <g className={`lane${open ? " is-open" : ""}${muted ? " is-muted" : ""}`} style={{ color: cargoColour(lane.cargo) }}>
      {lane.spaces.map((space, i) => (
        <g key={i} transform={place(space)}>
          <rect className="space" x={-lane.size / 2} y={-5.6} width={lane.size} height={11.2} rx={2} />
          {lane.cargo && <g style={{ color: inkOn(lane.cargo) }}><ShapeAt card={lane.cargo} x={0} y={0} size={8} /></g>}
        </g>
      ))}
    </g>
  );
}

/** A plastic train on every space, in its owner's colour. */
function LitLane({ lane, seat }: { lane: DrawnLane; seat: number }) {
  const w = lane.size + 1.5;
  return (
    <g className="lit" style={{ color: playerColour(seat) }} filter="url(#train-shadow)">
      {lane.spaces.map((space, i) => (
        <g key={i} transform={place(space)}>
          <rect className="train" x={-w / 2} y={-8} width={w} height={16} rx={3.5} />
          <path className="train-roof" d={`M${-w / 2 + 4} -5H${w / 2 - 4}`} />
          <g style={{ color: playerInk(seat) }}><ShapeAt seat={seat} x={0} y={1.2} size={10.5} /></g>
        </g>
      ))}
    </g>
  );
}

function RouteMark({ route }: { route: Route }) {
  const a = islandAt.get(route.from), b = islandAt.get(route.to);
  if (!a || !b) return null;
  return (
    <g className="route-mark">
      <path className="route-line" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />
      {[a, b].map((i) => <circle key={i.id} className="route-ring" cx={i.x} cy={i.y} r="20" />)}
    </g>
  );
}
