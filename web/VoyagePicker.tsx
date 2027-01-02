import { ADDON_LISTINGS, HOME, listing, seatsFor, type Listing } from "../shared/catalogue.ts";
import type { Voyage } from "../shared/types.ts";
import { clash, OFFERED_ADDONS, OFFERED_MAPS } from "../shared/withheld.ts";
import { download } from "./expansions.ts";
import "./voyagePicker.css";

const seatsText = ({ min, max }: { min: number; max: number }) => (min === max ? `${min} players` : `${min} to ${max} players`);
let warmingPreviews: Promise<void> | null = null;

function warmMapPreviews() {
  warmingPreviews ??= Promise.all(OFFERED_MAPS.map(({ id }) => download([id], id))).then(() => undefined).catch(() => undefined);
}

/** The host picks a map and add-ons; everyone else sees what was picked. */
export function VoyagePicker({ voyage, hosting, live, onChange }: {
  voyage: Voyage; hosting: boolean; live: boolean; onChange: (voyage: Voyage) => void;
}) {
  const own = voyage.chart === HOME ? null : listing(voyage.chart);
  const addons = ADDON_LISTINGS.filter((a) => voyage.addons.includes(a.id));
  // Controls that cannot be used for a moment stay focusable, so that the keyboard keeps its place while a change is answered.
  const change = (next: Voyage) => { if (live) onChange(next); };
  const toggle = (addon: Listing) => change({
    ...voyage, addons: voyage.addons.includes(addon.id) ? voyage.addons.filter((id) => id !== addon.id) : [...voyage.addons, addon.id],
  });
  /** Add-ons that do not work on the new map are dropped. */
  const pick = (chart: string) => change({ chart, addons: voyage.addons.filter((id) => !clash(chart, id)) });
  return (
    <section className="voyage" aria-labelledby="voyage-title">
      <h2 id="voyage-title">Map</h2>
      {hosting
        ? (
          <select aria-labelledby="voyage-title" value={voyage.chart} aria-disabled={!live}
            onFocus={warmMapPreviews} onPointerEnter={warmMapPreviews} onChange={(e) => pick(e.target.value)}>
            <option value={HOME}>North America: the original map</option>
            {OFFERED_MAPS.map((c) => <option key={c.id} value={c.id}>{c.inspiredBy} ({seatsText(c.players)})</option>)}
          </select>
        )
        : <p><strong>{own?.inspiredBy ?? "North America: the original map"}</strong></p>}
      <p className="hint">{own ? `${own.name}. ${own.blurb}` : "The original game, with no extra rules."} For {seatsText(seatsFor(voyage))}.</p>
      {hosting
        ? (
          <details>
            <summary>Add-ons{addons.length > 0 && `: ${addons.map((a) => a.inspiredBy).join(", ")}`}</summary>
            {OFFERED_ADDONS.filter((a) => !clash(voyage.chart, a.id)).map((a) => (
              <label key={a.id} className="addon">
                <input type="checkbox" checked={voyage.addons.includes(a.id)} aria-disabled={!live} onChange={() => toggle(a)} />
                <span><strong>{a.inspiredBy}</strong> <span className="hint">{a.blurb}</span></span>
              </label>
            ))}
          </details>
        )
        : addons.length > 0 && <p className="hint">With {addons.map((a) => a.inspiredBy).join(", ")}.</p>}
    </section>
  );
}
