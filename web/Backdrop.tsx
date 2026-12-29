import type { ReactNode } from "react";
import type { Voyage } from "../shared/types.ts";
import { SeaChart } from "./SeaChart.tsx";

const EVENING = {
  tide: "falling" as const,
  players: [0, 1, 2, 3, 4].map((i) => ({ id: String(i), name: "" })),
  lit: {
    "wrenhaven-cinder": "0", "cinder-midwater": "0", "midwater-gannet": "0", "gannet-osprey": "0", "ashby-osprey": "0",
    "hollowell-nettle": "1", "nettle-varr": "1", "varr-coldharbour": "1", "coldharbour-skerrin": "1", "skerrin-last": "1",
    "oldtooth-ombry": "2", "ombry-quillon": "2", "thistlay-quillon": "2",
    "bellwether-ivory": "3", "ivory-rushlight": "3",
  },
};
const nothing = () => {};

/** Everything before the game: a panel moored beside the chart. */
export function Backdrop({ voyage, children }: { voyage?: Voyage; children: ReactNode }) {
  return (
    <div className="shore-page">
      <div className="shore-chart" aria-hidden="true" inert>
        <SeaChart state={voyage?.chart ? { ...EVENING, voyage, lit: {} } : EVENING} open={[]} routes={[]} onPick={nothing} onLook={nothing} />
      </div>
      <main className="shore-panel">{children}</main>
    </div>
  );
}
