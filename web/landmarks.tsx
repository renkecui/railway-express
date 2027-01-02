/** Draws a map's landmarks. Any theme can use it: give `placeWith` that map's drawings, and use the result as its Place. */
import type { ReactNode } from "react";
import type { DrawnIsland } from "./geometry.ts";
import type { Art, Landmark } from "./landmarkKit.ts";

/** A landmark at its city. Decoration only: the city's name, drawn by the chart, is what a screen reader reads. */
export function Picture({ landmark: { parts, at = [0, 0] }, x, y }: { landmark: Landmark; x: number; y: number }) {
  const [dx, dy, scale = 1] = at;
  return (
    <g className="landmark" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round"
      transform={`translate(${x + dx} ${y + dy})${scale === 1 ? "" : ` scale(${scale})`}`}>
      {parts.map((p, i) => <path key={i} d={p.d} style={{ fill: p.fill ?? "none", stroke: p.stroke ?? "none", strokeWidth: p.width }} />)}
    </g>
  );
}

/** A plain city, as the chart draws one without a theme. */
const Shore = ({ island }: { island: DrawnIsland }) => <path className="shore" d={island.shore} />;

/** A Place for a theme: each city with a drawing in `art` is drawn as its landmark, any other as `Otherwise` draws it. */
export function placeWith(art: Art, Otherwise: (props: { island: DrawnIsland }) => ReactNode = Shore) {
  return function Place({ island }: { island: DrawnIsland }) {
    const landmark = art[island.id];
    return landmark ? <Picture landmark={landmark} x={island.x} y={island.y} /> : <Otherwise island={island} />;
  };
}
