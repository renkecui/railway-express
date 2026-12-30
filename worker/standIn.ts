/**
 * The stand-in sign-in: local development and the browser tests sign in without Google or GitHub.
 *
 * It needs both of two things, so neither alone can turn it on:
 * - the setting DEV_SIGN_IN=allow, which only a gitignored .dev.vars or the test setup gives;
 * - a request to this machine (localhost, 127.0.0.1 or [::1]). On Cloudflare a request's host is the site's
 *   own, railway-express.pages.dev, so even a stray setting there would not turn it on.
 * scripts/check-build.mjs runs this against the built config before every deploy.
 */
import { isLoopback } from "./session.ts";

export const STAND_IN_SETTING = "DEV_SIGN_IN";
export const STAND_IN_VALUE = "allow";

export function standInAllowed(env: { [STAND_IN_SETTING]?: unknown }, url: URL): boolean {
  return env[STAND_IN_SETTING] === STAND_IN_VALUE && isLoopback(url);
}
