import { useState } from "react";
import { PROVIDER_NAMES, type Account } from "../shared/types.ts";
import "./account.css";
import { signInHref, standIn } from "./account.ts";
import { ProfilePicture } from "./pictures.tsx";

/** Plain links to the providers, which bring the player back to then; and the stand-in, where it is on. */
export function SignInChoices({ account, then, onError }: { account: Account; then: string; onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  if (!account.providers.length && !account.standIn) {
    return <p className="hint">Signing in is not available yet.</p>;
  }

  async function signInAsTester() {
    setBusy(true);
    try {
      await standIn();
    } catch (e) {
      onError(e instanceof Error ? e.message : "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="button-row">
      {account.providers.map((provider) => (
        <a key={provider} className="btn btn-link" href={signInHref(provider, then)}>Sign in with {PROVIDER_NAMES[provider]}</a>
      ))}
      {account.standIn && (
        <button type="button" className="btn" disabled={busy} onClick={signInAsTester}>Sign in as a test player</button>
      )}
    </div>
  );
}

/** The signed-in player, as a small line: picture, name and the way to their profile. */
export function SignedIn({ username, picture, onProfile }: { username: string | null; picture: Parameters<typeof ProfilePicture>[0]["picture"]; onProfile: () => void }) {
  return (
    <div className="signed-in">
      <ProfilePicture picture={picture} size={36} />
      <span className="signed-in-name">{username ?? "No username yet"}</span>
      <button type="button" className="btn btn-quiet" onClick={onProfile}>Your profile</button>
    </div>
  );
}
