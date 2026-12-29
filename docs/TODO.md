# To do

Drafts of the points marked so are on the local branch `expansions-review-fixes`, with tests. They have not been fully tested. The numbers are those of the [review of PR 11](https://github.com/renkecui/railway-express/pull/11#issuecomment-8188943069).

## Wanted by the owner
Added on 2026-12-29.
- [ ] Sound effects for the actions in a game, such as drawing cards, claiming a route, drawing tickets and the start of your turn, with a way to turn them off. Only sounds that are free to use.
- [ ] Train cards: make sure the total is right and that a game can go on when players keep drawing and do not play. Today there are 110 cards, spent cards are shuffled back into an empty deck, and a player who can do nothing else may pass. Still to do: test a whole game in which everyone hoards cards, and say on screen why nobody can draw. The deck button also says "0 cards" when the spent cards are about to be shuffled in.
- [ ] Map: remove the symbols from routes that have no trains, and make those routes lighter and more faded. The symbols also tell the colours apart for colour-blind players; pointing at a route already names its colour in words, so check that this is enough, also on a phone. Keep the locomotive signs on ferries, which are a rule, and check every map, since each has its own colours.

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
- [ ] A lobby saved with a map that was withheld later starts on the home map, but can show it in the withheld map's colours: `savedVoyage` returns the old choice once a game has started.

## Later
- [ ] Triple routes, a sixth player, tie-breaks of single expansions, and better bot planning on Poland.

## After launch
https://railway-express.pages.dev went live on 2026-12-29 and was checked with full games. Next, in this order:
- [x] Delete the old site, the Worker `lantern-tide`. Done on 2026-12-29.
- [x] Rename the GitHub repository to `railway-express`. Done on 2026-12-29; GitHub forwards the old name.
- [ ] Rename the local folder, once no session or worktree uses it.
