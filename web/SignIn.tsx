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
    <div className="button-row sign-in-choices">
      {account.providers.map((provider) => (
        <a key={provider} className="btn provider-sign-in" href={signInHref(provider, then)} aria-label={`Sign in with ${PROVIDER_NAMES[provider]}`}>
          {provider === "google" ? (
            <svg className="provider-mark google-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 3.5a8.5 8.5 0 0 1 6 2.5" fill="none" stroke="#ea4335" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M18 6a8.5 8.5 0 0 1 2.5 6" fill="none" stroke="#4285f4" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M20.5 12a8.5 8.5 0 0 1-13.9 6.5" fill="none" stroke="#34a853" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M6.6 18.5A8.5 8.5 0 0 1 5 5.9" fill="none" stroke="#fbbc05" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M5 5.9a8.5 8.5 0 0 1 7-2.4" fill="none" stroke="#ea4335" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M12 12h8.5" fill="none" stroke="#4285f4" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          ) : (
            <svg className="provider-mark github-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path fill="currentColor" d="M12 1.2a10.8 10.8 0 0 0-3.4 21.1c.5.1.7-.2.7-.5v-2c-2.9.6-3.5-1.2-3.5-1.2-.5-1.2-1.2-1.5-1.2-1.5-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.6 1.2 3.2.9.1-.7.4-1.2.7-1.5-2.3-.3-4.7-1.1-4.7-5.1 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 4-2.4 4.8-4.7 5.1.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A10.8 10.8 0 0 0 12 1.2Z" />
            </svg>
          )}
        </a>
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
