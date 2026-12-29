# To do

Drafts of the points marked so are on the local branch `expansions-review-fixes`, with tests. They have not been fully tested. The numbers are those of the [review of PR 11](https://github.com/renkecui/lantern-tide/pull/11#issuecomment-8188943069).

## Withheld from players
Players cannot choose these until they are fixed. Then delete the line in `shared/withheld.ts`.
- [ ] Map Collection 5: Pennsylvania. The log and the offered choices give away face-down shares. (4, drafted)
- [ ] Map Collection 5: United Kingdom. Both routes of a double can be had through Right of Way, Right of Way routes do not count for the Equalising Beam, and Risky Contracts costs points when nobody completed a ticket. (drafted)
- [ ] Map Collection 2: Switzerland. The last tickets turned down come back, though they should leave the game. With the Dice Expansion or the Scout, tickets nobody saw leave the game. (3, drafted)
- [ ] Mystery Train. Passengers are gained or missed with USA 1910, the Dice Expansion, South Korea and Iberia (2), and the Auditor ignores a ticket's changed value. (drafted)
- [ ] Alvin & Dexter. Routes at a monster's place can still be claimed on Stay at Home and the United Kingdom (7). On Iberia, moving a monster hides festival cards, and monsters are placed before the first tickets are settled. (drafted)
- [ ] Dice Expansion. Four tokens can be used although three is the limit, and tunnel claims in Switzerland can fail or take locomotives without warning. (drafted)

These pairs are withheld, but each works without the other:
- [ ] Heart of Africa with Europa 1912: terrain cards fill storehouses. (drafted)
- [ ] Iberia or South Korea with Europa 1912: depots are placed before the first tickets are settled. (drafted)
- [ ] Stay at Home with Europa 1912: placing trains on a family route never offers the storehouse of a depot there.
- [ ] Stay at Home with USA 1910: first tickets that nobody kept come back, though they should leave the game. (drafted)

## Smaller points
- [x] Nine light maps: the offline message and the "+1" were dark on dark. (5)
- [ ] Final scores: working out a tangled longest path is slow, and is repeated for every player. (drafted)
- [ ] Keyboard: focus is lost after a choice, and after changing the map or add-ons in the lobby. (drafted)
- [ ] The last-move note hides a city on Team Asia, France, Japan, Iberia, South Korea and Italy at 1280x800.
- [ ] Three route spaces select a neighbouring route: Hoorn to Lelystad, Olsztyn to Warszawa and Roma to Napoli.
- [ ] Browser test for "Play again" on a different map after a finished game.
- [ ] The limit on new tables hardly works on the live site: 62 requests from one visitor in about half a minute all got a table, although the limit is 10 a minute. The old site did the same. Cloudflare's rate limit is only approximate, so a strict limit needs its own count, for example in a Durable Object. Nothing can be charged, but someone could use up the free daily allowance.
- [ ] A lobby saved with a map that was withheld later starts on the home map, but can show it in the withheld map's colours: `savedVoyage` returns the old choice once a game has started.

## Later
- [ ] Triple routes, a sixth player, tie-breaks of single expansions, and better bot planning on Poland.

## After launch
https://railway-express.pages.dev went live on 2026-12-29 and was checked with full games. Next, in this order:
- [ ] Delete the old site, the Worker `lantern-tide`. This erases the games saved there for good. The owner has decided this.
- [ ] Rename the GitHub repository to `railway-express`, and update the links to it here.
- [ ] Rename the local folder, once no session or worktree uses it.
