import type { Tide } from "../shared/types.ts";
import { TIDE_WORDS } from "./words.ts";

const ORDER: Tide[] = ["high", "falling", "low", "rising"];
const swellAt = (x: number) => 18 - 10 * Math.cos(((x - 14) / 96) * 2 * Math.PI);
const SWELL = "M" + Array.from({ length: 25 }, (_, i) => 2 + i * 4).map((x) => `${x} ${swellAt(x).toFixed(1)}`).join("L");
const xOf = (i: number) => 14 + i * 24;

/** One swell of the sea, with a lantern riding at the current tide and a ring at the next. */
export function TideGauge({ tide }: { tide: Tide }) {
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
        <strong>{TIDE_WORDS[tide].name} tide</strong>, then {TIDE_WORDS[next].name.toLowerCase()}
        <span className="tide-shoals">{TIDE_WORDS[tide].shoals}</span>
      </p>
    </div>
  );
}
