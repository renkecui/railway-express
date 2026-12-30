import { useState, type FormEvent } from "react";
import { CODE_PATTERN } from "../shared/types.ts";
import { refreshAccount, useAccount, useNotice } from "./account.ts";
import { Backdrop } from "./Backdrop.tsx";
import { activeGames } from "./memory.ts";
import { navigate } from "./router.ts";
import { RulesButton } from "./Rules.tsx";
import { SignedIn, SignInChoices } from "./SignIn.tsx";
import { joinWords } from "./words.ts";

async function createRoom(): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/rooms", { method: "POST" });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  if (response.status === 401 || response.status === 403) {
    void refreshAccount();
    throw new Error(response.status === 401 ? "Sign in to create a table." : "Choose a username to create a table.");
  }
  if (response.status === 429) throw new Error("Too many new tables. Wait a minute and try again.");
  if (!response.ok) throw new Error("The server could not set up a table. Try again.");
  return ((await response.json()) as { code: string }).code;
}

export function Home() {
  const [games] = useState(activeGames);
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useNotice();
  const account = useAccount();
  const profile = account.status === "ready" ? account.account.profile : null;

  async function create() {
    setCreating(true);
    setError(null);
    try {
      navigate(`/${await createRoom()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setCreating(false);
    }
  }

  function join(event: FormEvent) {
    event.preventDefault();
    if (CODE_PATTERN.test(code)) navigate(`/${code}`);
    else setError("A table code is six letters and numbers, without I, O, 0 or 1.");
  }

  return (
    <Backdrop>
      {profile && <SignedIn username={profile.username} picture={profile.picture} onProfile={() => navigate("/profile")} />}
      <h1 className="title">Railway Express</h1>
      <p className="lede">Claim railway routes across North America and connect your cities before your rivals do.</p>
      {games.length > 0 && (
        <section>
          <h2>{games.length === 1 ? "Your active game" : "Your active games"}</h2>
          <ul className="active-games">
            {games.map(({ code, others }) => (
              <li key={code} className="seat">
                <div className="active-game">
                  <span className="seat-name">Table {code}</span>
                  <span className="seat-note">With {joinWords(others)}</span>
                </div>
                <button type="button" className="btn" aria-label={`Return to table ${code}`} onClick={() => navigate(`/${code}`)}>Return</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {account.status === "ready" && !profile ? (
        <section className="sign-in-first" aria-labelledby="sign-in-first">
          <h2 id="sign-in-first">Sign in to create a table</h2>
          <p className="hint">Anyone can join a table with its code, without signing in.</p>
          <SignInChoices account={account.account} then="/" onError={setError} />
        </section>
      ) : profile && profile.username === null ? (
        <section className="sign-in-first" aria-labelledby="sign-in-first">
          <h2 id="sign-in-first">Choose a username to create a table</h2>
          <button type="button" className="btn btn-primary" onClick={() => navigate("/profile")}>Choose a username</button>
        </section>
      ) : (
        <button type="button" className="btn btn-primary btn-large" disabled={creating || account.status === "loading"} onClick={create}>
          {creating ? "Setting up a table" : "Create a table"}
        </button>
      )}
      <form className="join" onSubmit={join}>
        <label htmlFor="code">Have a code?</label>
        <div className="field-row">
          <input id="code" value={code} maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false}
            onChange={(e) => setCode(e.target.value.toUpperCase().trim())} />
          <button type="submit" className="btn">Join</button>
        </div>
      </form>
      <p className="form-error" role="alert">{error}</p>
      <footer className="panel-foot"><span>For 2 to 5 players</span><RulesButton /></footer>
    </Backdrop>
  );
}
