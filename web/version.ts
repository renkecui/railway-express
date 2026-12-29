/** A download can fail because the connection is gone, or because a new version of the game has replaced the file. */

const RELOADED = "railway-express:reloaded-for";
const scriptOf = (page: Document) => page.querySelector('script[type="module"][src]')?.getAttribute("src") ?? null;

/** The script of the version now on the server. Null without a connection. */
async function latestScript(): Promise<string | null> {
  try {
    const response = await fetch("/", { cache: "no-store" });
    return response.ok ? scriptOf(new DOMParser().parseFromString(await response.text(), "text/html")) : null;
  } catch {
    return null;
  }
}

/** Reloads if the server has another version, but only once for each version. True if the page is going away. */
export async function reloadForNewVersion(): Promise<boolean> {
  const latest = await latestScript();
  if (!latest || latest === scriptOf(document)) return false;
  try {
    if (sessionStorage.getItem(RELOADED) === latest) return false;
    sessionStorage.setItem(RELOADED, latest);
  } catch {
    return false; // without memory, reloading might never stop
  }
  window.location.reload();
  return true;
}

/** Every file of the game this page has asked for. Safari leaves failed scripts out of the first list, but they have a link. */
function filesAskedFor(): Set<string> {
  const loaded = performance.getEntriesByType("resource").map((entry) => entry.name);
  const linked = [...document.querySelectorAll("link")].map((link) => link.href);
  return new Set([...loaded, ...linked].filter((url) => url.startsWith(`${location.origin}/assets/`)));
}

/**
 * For a player who tries again. A browser may keep a failed answer, and some servers answer for a missing file with the
 * start page, to be kept for a year. So this asks for the files afresh, then reloads. False without a connection.
 */
export async function retryByReloading(): Promise<boolean> {
  if (!(await latestScript())) return false;
  await Promise.allSettled([...filesAskedFor()].map((url) => fetch(url, { cache: "reload" })));
  window.location.reload();
  return true;
}
