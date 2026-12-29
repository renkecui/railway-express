import { ADDON_LISTINGS, HOME, listing, MAP_LISTINGS, seatsFor, type Listing } from "../shared/catalogue.ts";
import type { Voyage } from "../shared/types.ts";

const seatsText = ({ min, max }: { min: number; max: number }) => (min === max ? `${min} players` : `${min} to ${max} players`);

/** The host picks a map and add-ons; everyone else sees what was picked. */
export function VoyagePicker({ voyage, hosting, live, onChange }: {
  voyage: Voyage; hosting: boolean; live: boolean; onChange: (voyage: Voyage) => void;
}) {
  const own = voyage.chart === HOME ? null : listing(voyage.chart);
  const addons = ADDON_LISTINGS.filter((a) => voyage.addons.includes(a.id));
  const toggle = (addon: Listing) => onChange({
    ...voyage, addons: voyage.addons.includes(addon.id) ? voyage.addons.filter((id) => id !== addon.id) : [...voyage.addons, addon.id],
  });
  return (
    <section className="voyage" aria-labelledby="voyage-title">
      <h2 id="voyage-title">Map</h2>
      {hosting
        ? (
          <select aria-labelledby="voyage-title" value={voyage.chart} disabled={!live} onChange={(e) => onChange({ ...voyage, chart: e.target.value })}>
            <option value={HOME}>North America: the original map</option>
            {MAP_LISTINGS.map((c) => <option key={c.id} value={c.id}>{c.inspiredBy} ({seatsText(c.players)})</option>)}
          </select>
        )
        : <p><strong>{own?.inspiredBy ?? "North America: the original map"}</strong></p>}
      <p className="hint">{own ? `${own.name}. ${own.blurb}` : "The original game, with no extra rules."} For {seatsText(seatsFor(voyage))}.</p>
      {hosting
        ? (
          <details>
            <summary>Add-ons{addons.length > 0 && `: ${addons.map((a) => a.inspiredBy).join(", ")}`}</summary>
            {ADDON_LISTINGS.map((a) => (
              <label key={a.id} className="addon">
                <input type="checkbox" checked={voyage.addons.includes(a.id)} disabled={!live} onChange={() => toggle(a)} />
                <span><strong>{a.inspiredBy}</strong> <span className="hint">{a.blurb}</span></span>
              </label>
            ))}
          </details>
        )
        : addons.length > 0 && <p className="hint">With {addons.map((a) => a.inspiredBy).join(", ")}.</p>}
    </section>
  );
}
