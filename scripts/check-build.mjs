// Stops a deploy whose build carries test settings, such as the fast bots of the browser tests.
// The game has no settings of its own, so any variable in the built config is a mistake.
import { readFileSync } from "node:fs";

const read = (url) => JSON.parse(readFileSync(url, "utf8"));
const pointer = new URL("../.wrangler/deploy/config.json", import.meta.url);
const vars = Object.keys(read(new URL(read(pointer).configPath, pointer)).vars ?? {});
if (vars.length) {
  console.error(`Not deploying: the build has test settings (${vars.join(", ")}). Unset E2E and build again.`);
  process.exit(1);
}
