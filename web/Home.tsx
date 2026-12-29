import { useState, type FormEvent } from "react";
import { CODE_PATTERN } from "../shared/types.ts";
import { Backdrop } from "./Backdrop.tsx";
import { navigate } from "./router.ts";
import { RulesButton } from "./Rules.tsx";

async function createRoom(): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/rooms", { method: "POST" });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  if (response.status === 429) throw new Error("Too many new tables. Wait a minute and try again.");
  if (!response.ok) throw new Error("The server could not set up a table. Try again.");
  return ((await response.json()) as { code: string }).code;
}

export function Home() {
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setCreating(true);
    setError(null);
    try {
      navigate(`/r/${await createRoom()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setCreating(false);
    }
  }

  function join(event: FormEvent) {
    event.preventDefault();
    if (CODE_PATTERN.test(code)) navigate(`/r/${code}`);
    else setError("A table code is six letters and numbers, without I, O, 0 or 1.");
  }

  return (
    <Backdrop>
      <h1 className="title">Lantern Tide</h1>
      <p className="lede">The archipelago has gone dark. String lanterns along its sea lanes before your rivals do.</p>
      <button type="button" className="btn btn-primary btn-large" disabled={creating} onClick={create}>
        {creating ? "Setting up a table" : "Create a table"}
      </button>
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
