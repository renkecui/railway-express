import { useState } from "react";
import type { Download } from "./expansions.ts";
import { retryByReloading } from "./version.ts";

/** Stands in for something that is still being downloaded, or could not be. */
export function Downloading({ state, what }: { state: Exclude<Download, "ready">; what: string }) {
  const [attempt, setAttempt] = useState<"none" | "trying" | "offline">("none");

  async function retry() {
    setAttempt("trying");
    if (!(await retryByReloading())) setAttempt("offline");
  }

  if (state === "loading") return <p role="status">Getting {what}.</p>;
  return (
    <>
      <p role="alert">{attempt === "offline" ? "There is still no connection." : `Could not download ${what}.`} Your seat is safe.</p>
      <button type="button" className="btn btn-primary" disabled={attempt === "trying"} onClick={retry}>Try again</button>
    </>
  );
}
