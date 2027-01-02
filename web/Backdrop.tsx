import { useEffect, useState, type ReactNode } from "react";
import type { Voyage } from "../shared/types.ts";
import { SeaChart } from "./SeaChart.tsx";

const EVENING = {
  players: [0, 1, 2, 3, 4].map((i) => ({ id: String(i), name: "" })),
  lit: {
    "seattle-helena": "0", "helena-duluth": "0", "duluth-toronto": "0", "toronto-montreal": "0", "montreal-boston": "0",
    "losangeles-elpaso": "1", "elpaso-houston": "1", "houston-neworleans": "1", "neworleans-miami": "1",
    "denver-kansascity": "2", "kansascity-saintlouis": "2", "saintlouis-pittsburgh": "2", "newyork-pittsburgh": "2",
    "sanfrancisco-saltlake": "3", "saltlake-denver": "3", "denver-oklahoma": "3",
    "raleigh-nashville": "4", "littlerock-nashville": "4", "dallas-littlerock": "4",
  },
};
const EMPTY = { players: [], lit: {} };
const nothing = () => {};

/** Everything before the game: a panel moored beside the chart. */
export function Backdrop({ children, voyage, previewReady = true }: { children: ReactNode; voyage?: Voyage; previewReady?: boolean }) {
  const [readyPreview, setReadyPreview] = useState({ voyage, ready: previewReady });
  useEffect(() => {
    if (previewReady) setReadyPreview({ voyage, ready: true });
  }, [previewReady, voyage]);
  const shownVoyage = previewReady ? voyage : readyPreview.voyage;
  const shownReady = previewReady || readyPreview.ready;
  return (
    <div className="shore-page">
      <div className="shore-chart" aria-hidden="true" inert>
        <div className={voyage ? "shore-map-preview is-selected" : "shore-map-preview"}>
          {shownReady
            ? <SeaChart still state={shownVoyage ? { ...EMPTY, voyage: shownVoyage } : EVENING} fresh={[]} open={[]} routes={[]} onPick={nothing} onLook={nothing} />
            : <p className="shore-preview-loading">Loading map preview…</p>}
          {!previewReady && shownReady && <p className="shore-preview-updating" role="status">Updating map preview…</p>}
        </div>
      </div>
      <main className="shore-panel">{children}</main>
    </div>
  );
}
