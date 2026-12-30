// Runs before every deploy (npm run deploy), on the build about to be deployed.
// 1. Stops a build that carries test settings, such as the fast bots of the browser tests. The game has no settings
//    of its own, so any variable in the built config is a mistake; DEV_SIGN_IN would be the stand-in sign-in.
// 2. Starts the built Worker on this machine as if DEV_SIGN_IN=allow had reached the live Worker anyway, and asks it
//    for a stand-in sign-in at the public address. It must refuse. On this machine it must accept, which shows that the
//    check reached the real code.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const read = (url) => JSON.parse(readFileSync(url, "utf8"));
const pointer = new URL("../.wrangler/deploy/config.json", import.meta.url);
const configUrl = new URL(read(pointer).configPath, pointer);
const config = read(configUrl);
const stop = (why) => {
  console.error(`Not deploying: ${why}`);
  process.exit(1);
};

const vars = Object.keys(config.vars ?? {});
if (vars.length) stop(`the build has test settings (${vars.join(", ")}). Unset E2E and build again.`);
if (config.secrets?.required?.includes("DEV_SIGN_IN")) stop("the build asks for DEV_SIGN_IN, the stand-in sign-in of local development.");

// Miniflare comes with Wrangler, which runs the local servers with it.
const { Miniflare, convertV4MiniflareOptions } = createRequire(new URL("../node_modules/wrangler/package.json", import.meta.url))("miniflare");
const worker = new Miniflare(convertV4MiniflareOptions({
  modules: [{ type: "ESModule", path: fileURLToPath(new URL(config.main, configUrl)) }],
  compatibilityDate: config.compatibility_date,
  compatibilityFlags: config.compatibility_flags,
  durableObjects: Object.fromEntries(config.durable_objects.bindings.map((b) => [b.name, { className: b.class_name, useSQLite: true }])),
  bindings: { DEV_SIGN_IN: "allow" },
}));
let problem = null;
try {
  const ask = async (origin) => (await worker.dispatchFetch(`${origin}/api/auth/stand-in`, { method: "POST" })).status;
  for (const origin of ["https://railway-express.pages.dev", "https://main.railway-express.pages.dev"]) {
    const status = await ask(origin);
    if (status !== 404) problem ??= `the built Worker signs in with the stand-in at ${origin} (status ${status}).`;
  }
  const local = await ask("http://localhost:5199");
  if (local !== 200) problem ??= `the stand-in sign-in could not be checked: on this machine it answered ${local}, not 200.`;
} finally {
  await worker.dispose();
}
if (problem) stop(problem);
