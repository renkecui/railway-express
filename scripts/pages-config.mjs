// The Vite build leaves .wrangler/deploy/config.json, which sends Wrangler to the Worker's built config.
// Wrangler looks for that file in parent folders too, and stops when it finds one meant for another config.
// Giving pages/ its own keeps Pages commands on pages/wrangler.jsonc.
import { mkdirSync, writeFileSync } from "node:fs";

const folder = new URL("../pages/.wrangler/deploy/", import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL("config.json", folder), JSON.stringify({ configPath: "../../wrangler.jsonc" }));
