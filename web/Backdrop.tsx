import type { ReactNode } from "react";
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
const nothing = () => {};

/** Everything before the game: a panel moored beside the chart. */
export function Backdrop({ voyage, children }: { voyage?: Voyage; children: ReactNode }) {
  return (
    <div className="shore-page">
      <div className="shore-chart" aria-hidden="true" inert>
        <SeaChart still state={voyage?.chart ? { ...EVENING, voyage, lit: {} } : EVENING} fresh={[]} open={[]} routes={[]} onPick={nothing} onLook={nothing} />
      </div>
      <main className="shore-panel">{children}</main>
    </div>
  );
}
