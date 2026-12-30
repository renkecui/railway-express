# Architecture

- `shared/chart.ts`: map data. `shared/types.ts`: the contract.
- `shared/game.ts`: the rules, a deep pure module. Its whole interface:
  - `createGame(players: {id,name}[], seed: number, voyage?: Voyage): GameState` (opaque, JSON-serialisable, holds its own RNG)
  - `applyAction(state, player, action): { ok: true; state } | { ok: false; error: string }` (never mutates; treats action as untrusted)
  - `viewFor(state, player): GameView`
  - `waitingOn(state): PlayerId[]` (who must act now)
- `shared/expansion.ts`: what an expansion may change (`Expansion`, `Twist` hooks, the `Table` they act on). `game.ts` calls the hooks and knows no expansion by name.
- `shared/expansions/`: one file per chart or add-on, and `index.ts`, the registry. A `Voyage` is one chart plus any add-ons. `shared/charting.ts` reads the short chart notation.
- `shared/bot.ts`: `chooseAction(view: GameView): Action`. Bots see only what a player sees.
- `worker/`: one Durable Object per room. Owns seats, tokens, persistence and bot pacing; knows no rules. Another one per visitor (`tableLimit.ts`) allows ten new tables a minute.
- `pages/`: the public site, https://railway-express.pages.dev, on Cloudflare Pages. It serves the built client and passes `/api/*` on to the Worker, which has no address of its own. A table is at `/<code>`.
- `web/`: React client. Renders `RoomView`, sends `ClientMessage`, never decides legality.
- `web/themes/`: one look per chart (`theme.ts` is the contract). During a game the page root carries `data-theme`.
- `web/expansions.ts`: downloads an expansion when a game on it starts, or when its rules are opened. The first load has only the home map and `shared/catalogue.ts`; nothing else in `web/` may import from `shared/expansions/` or `web/themes/` (types aside), or every visitor downloads it. `web/version.ts` reloads the page when a deploy has replaced the files.
- `scripts/maps/`: one file per chart background; run it to redraw the map (`web/homeMap.ts`) after moving or renaming a city.

## Accounts
Creating and joining a table do not need an account. Sign-in and profiles are optional.
- `worker/api.ts` answers all of `/api` and alone reads cookies and talks to Google and GitHub: the OAuth code flow with PKCE, asking for no email, name or photo. It keeps only the provider and the id it gives the player. The session is a random token in an HttpOnly, SameSite=Lax cookie on `/api`; the server stores only its hash. Every POST checks the Origin.
- `worker/accounts.ts`: one SQLite Durable Object, named "accounts", holds every profile, sign-in and session, so that a username is unique the moment it is taken. `worker/accountBook.ts` is its SQL, which the tests run on Node's own SQLite; add a migration there for a new column.
- Usernames: `worker/username.ts`. Pictures: ids in `shared/types.ts`, drawn by `web/pictures.tsx`.
- The secrets GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET come from `wrangler secret put`, or locally from a gitignored `.dev.vars`. A provider without them is not offered.
- Locally, `DEV_SIGN_IN=allow` in `.dev.vars` turns on a stand-in sign-in ("Sign in as a test player"), which the browser tests use through `signIn` in `e2e/table.ts`. It also needs a request to localhost, so it cannot work on the site, and `scripts/check-build.mjs` runs the built Worker before every deploy to prove it.

Planned next, in the same object unless it grows too big: a seat in a room learns its profile when the Worker passes the profile id on with the WebSocket (emojis, train symbols); the emojis a player keeps ready and their train symbol are columns or tables keyed by profile id. Past games and stats are per profile and larger, so they suit an object per profile (`getByName(profileId)`); the list of active games suits one object of its own that rooms report to. On the Free plan an object holds 1 GB, and the whole account 5 GB and 100,000 rows written a day.

## Expansions
`shared/withheld.ts` lists the maps, add-ons and pairs that players cannot choose yet. The lobby and the server both go by it.

To add an expansion: add its name and seats to `shared/catalogue.ts`, write its file, and list it in `shared/expansions/index.ts` and `web/expansions.ts`. The tests in `test/expansions` then check its chart and play whole games on it.

## Names in the code
The code keeps the names of the first version of the game: an island is a city, a lane is a route, a lantern is a train, cargo is a train card colour (`copper` is orange, `jet` is black), moon is a locomotive and a commission is a destination ticket. Players only ever see the second set.

## Saved games
`RULES_VERSION` in `shared/state.ts` is stored with every game. Raise it when a saved game could not go on under new rules: the room then returns to its lobby.
