import type { Tide, Voyage } from "../shared/types.ts";
import { termsOf, tideWords } from "./words.ts";

const ORDER: Tide[] = ["high", "falling", "low", "rising"];
const swellAt = (x: number) => 18 - 10 * Math.cos(((x - 14) / 96) * 2 * Math.PI);
const SWELL = "M" + Array.from({ length: 25 }, (_, i) => 2 + i * 4).map((x) => `${x} ${swellAt(x).toFixed(1)}`).join("L");
const xOf = (i: number) => 14 + i * 24;

/** One swell of the sea, with a lantern riding at the current tide and a ring at the next. */
export function TideGauge({ tide, voyage }: { tide: Tide; voyage: Voyage }) {
  const now = ORDER.indexOf(tide);
  const next = ORDER[(now + 1) % 4]!;
  return (
    <div className="tide">
      <svg viewBox="0 0 100 36" width="100" height="36" aria-hidden="true">
        <path className="tide-water" d={`${SWELL}V36H2Z`} />
        <path className="tide-line" d={SWELL} />
        {ORDER.map((t, i) => (
          <circle key={t} className={t === tide ? "tide-now" : t === next ? "tide-next" : "tide-stop"} cx={xOf(i)} cy={swellAt(xOf(i))} r={t === tide ? 6.5 : t === next ? 4.5 : 2} />
        ))}
      </svg>
      <p>
        <strong>{tideWords(tide, voyage).name} {termsOf(voyage).tide}</strong>, then {tideWords(next, voyage).name.toLowerCase()}
        <span className="tide-shoals">{tideWords(tide, voyage).shoals}</span>
      </p>
    </div>
  );
}
