import { useState, type FormEvent } from "react";
import { MAX_USERNAME, PICTURES, PROVIDER_NAMES, PROVIDERS, type Account, type Picture, type Profile } from "../shared/types.ts";
import "./account.css";
import { saveProfile, signInHref, signOut, unlink, useAccount, useNotice } from "./account.ts";
import { Backdrop } from "./Backdrop.tsx";
import { pictureName, ProfilePicture } from "./pictures.tsx";
import { navigate } from "./router.ts";
import { SignInChoices } from "./SignIn.tsx";

/** At /profile: the username, the picture and the ways to sign in. */
export function ProfilePage() {
  const account = useAccount();
  const [notice, setNotice] = useNotice();

  if (account.status !== "ready") {
    return (
      <Backdrop>
        <h1>Your profile</h1>
        <p role="status">{account.status === "loading" ? "Loading your profile" : "Could not reach the server. Check your connection and try again."}</p>
        <BackToStart />
      </Backdrop>
    );
  }
  const { profile } = account.account;
  if (!profile) {
    return (
      <Backdrop>
        <h1>Your profile</h1>
        <p className="lede">Sign in to have a profile. Creating a table needs one; joining a table does not.</p>
        <SignInChoices account={account.account} then="/profile" onError={setNotice} />
        <p className="form-error" role="alert">{notice}</p>
        <BackToStart />
      </Backdrop>
    );
  }
  return <ProfileForm account={account.account} profile={profile} notice={notice} />;
}

function ProfileForm({ account, profile, notice }: { account: Account; profile: Profile; notice: string | null }) {
  const firstTime = profile.username === null;
  const [username, setUsername] = useState(profile.username ?? "");
  const [picture, setPicture] = useState<Picture>(profile.picture);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(notice);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await saveProfile({ username, picture });
      if (firstTime) navigate("/");
      else setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(provider: (typeof PROVIDERS)[number]) {
    setError(null);
    try {
      await unlink(provider);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    }
  }

  const ways = PROVIDERS.filter((p) => profile.logins.includes(p) || account.providers.includes(p));
  return (
    <Backdrop>
      <h1>{firstTime ? "Choose a username" : "Your profile"}</h1>
      {firstTime && <p className="lede">You need one to create a table. You can change it later.</p>}
      <form className="profile-form" onSubmit={save} noValidate>
        <div className="join">
          <label htmlFor="username">Username</label>
          <input id="username" value={username} maxLength={MAX_USERNAME * 2} autoComplete="nickname" spellCheck={false}
            aria-describedby="username-rules" onChange={(e) => { setUsername(e.target.value); setSaved(false); }} />
          <p id="username-rules" className="hint">Up to {MAX_USERNAME} letters and numbers. A space, dot, dash or underscore may go between words.</p>
        </div>
        <fieldset className="picture-choices">
          <legend>Picture</legend>
          <div className="picture-grid">
            {PICTURES.map((p) => (
              <label key={p} className="picture-choice" title={pictureName(p)}>
                <input type="radio" name="picture" value={p} className="sr" checked={picture === p}
                  onChange={() => { setPicture(p); setSaved(false); }} />
                <ProfilePicture picture={p} size={44} />
                <span className="sr">{pictureName(p)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="button-row">
          <button type="submit" className="btn btn-primary" disabled={saving}>{firstTime ? "Save and go on" : "Save"}</button>
          <p role="status" className="hint">{saved ? "Saved." : ""}</p>
        </div>
        <p className="form-error" role="alert">{error}</p>
      </form>
      {ways.length > 0 && (
        <section aria-labelledby="ways-in">
          <h2 id="ways-in">Sign in with</h2>
          <ul className="ways-in">
            {ways.map((provider) => (
              <li key={provider} className="seat">
                <span className="seat-name">{PROVIDER_NAMES[provider]}</span>
                {profile.logins.includes(provider) ? (
                  profile.logins.length > 1
                    ? <button type="button" className="btn" aria-label={`Stop signing in with ${PROVIDER_NAMES[provider]}`} onClick={() => remove(provider)}>Remove</button>
                    : <span className="seat-note">How you signed in</span>
                ) : (
                  <a className="btn btn-link" href={signInHref(provider, "/profile", true)} aria-label={`Also sign in with ${PROVIDER_NAMES[provider]}`}>Add</a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <footer className="panel-foot">
        <BackToStart />
        <button type="button" className="btn btn-quiet" onClick={async () => { await signOut(); navigate("/"); }}>Sign out</button>
      </footer>
    </Backdrop>
  );
}

const BackToStart = () => <button type="button" className="btn btn-quiet" onClick={() => navigate("/")}>Back to the start</button>;
