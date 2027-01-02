# To do

## Wanted by the owner

- [ ] make the Deck card larger, minimize gap, padding, margin.
- [ ] Remove the yellow text color for the deck count.  
- [ ] In hand cards should be full size, same size as the 5 cards in the open draw set.
- [ ] Add a train icon for the website, when the game gets saved in the bookmarks, it should have a train icon
- [ ] Change Game over text to "Game Over" + emoji of Bomb for everyone or confetti for the winner.
- [ ] Rule book train cards section should have a colored block for each train color like the rainbow locomotive
- [ ] in the Players section, when hovering over other player's row on browser and toggle clicking on mobile, highlight that player's routes placed
- [ ] Make all the route blocks 10% smaller. Make the block borders thinner by 50%. 
- [ ] The Log and Players list should be a static list and not change size.  
- [ ] Ticket selection should be done with a pop-up over the player list and decks section.
- [ ] User profile pictures should be reflected on the game's player list and placed train symbols. Allow signed in users to choose a keyboard emoji for the train/profile symbols
- [ ] If a user has signed in with google or github, replace the text with "connected" and green
- [ ] The text that shows up when hovering over a route should not be changing the map size. The map should not get affected by the text in the bottom left of the map.
- [ ] Change "Start the game" to "Start Game"
- [ ] Change "Add a Both" to "Add Bot"  
- [ ] Change the "Copy" game url button to a clipboard symbol, invisible button
- [ ] Allow game creators to quit and end a game if its only bots left in the game. If its a player who has quit and a bot has taken over, the game can be ended after the bot has played 5 turns.
- [ ] lower the opacity the background maps by 20%
- [ ] Avoid page scrolling on desktop when the layout fits; allow vertical scrolling on mobile when needed and prevent horizontal scrolling.
- [ ] Room map preview on mobile: adapt the selected-map board preview in the lobby to narrow screens. Desktop shows the selected full board on the right; mobile layout is not implemented yet.
- [ ] Make switching between map previews faster.
- [ ] Room map preview tests: cover the default map, switching between selected maps, and the desktop/mobile preview behavior.
- [x] Sound effects for the actions in a game, such as drawing cards, claiming a route, drawing tickets and the start of your turn, with a way to turn them off. Only sounds that are free to use. They are made in code, in `web/sound.ts`, and the switch is in the game's header bar. The emojis' sounds should play through `play` there, which obeys the same switch.
  The owner also chose sounds for those actions and for emojis only, with no background sound. Assumed: sound is on at first, one button turns off everything including emojis, and the browser remembers it.
- [ ] Map zoom: + and - buttons at the bottom right of the map, and the mouse wheel; no pinch zoom. Zoom stops at a reasonable limit both ways. Today a wide screen always shows the whole map and cannot move it; on small screens the map scrolls, and the "Whole map" button is already at the bottom right. Assumed: dragging moves the map, and zoom goes out until the whole map fits and in to about three times that size on wide screens, further on phones.
- [ ] Train cards: make sure the total is right and that a game can go on when players keep drawing and do not play. Today there are 110 cards, spent cards are shuffled back into an empty deck, and a player who can do nothing else may pass. Still to do: test a whole game in which everyone hoards cards, and say on screen why nobody can draw.
- [x] Show the draw deck's available card count, including cards that will be reshuffled from the discards. Only show 0 when neither the deck nor the discards have cards.
- [x] Map: remove symbols from ordinary unclaimed routes and make those routes lighter and more faded. Keep route symbols that explain a map rule, such as ferry locomotive signs, Legendary Asia pass peaks, tunnels and express lines. These signs appear on unclaimed routes too; normal routes have no symbols. Check every map, since each has its own colours.
- [ ] City landmarks: draw each city as a small picture of its own landmark, such as the Space Needle for Seattle. First show the owner a few test pictures, and draw the rest only once those are approved. Today the 36 cities of the home map have no pictures; the other maps have simple ones for their main places only. On 2026-12-29 the owner saw four test pictures (Seattle, San Francisco, Saint Louis and New York), approved their style for all the other cities, and chose every map. Assumed: the pictures keep the test pictures' size, the home map comes first, and the item comes after the points above, since the owner gave it no place in the order. ONLY do this for the default map. 

## Accounts, public games and emojis
Wanted by the owner, added on 2026-12-29, in build order. The owner chose sign-in first, then the emojis, then active games and viewers; the order of the rest is assumed. "Assumed" marks a default the owner has not confirmed.

| | Guest | Signed in |
|---|---|---|
| See the list of active games, watch a public game | yes | yes |
| Join or watch any game with its code | yes | yes |
| Join a public game from the list | no | yes |
| Create a game | no | yes |
| See profiles, stats and past games | no | yes |
| Have a profile, send emojis, choose a train symbol | no | yes |

- [x] Sign-in and profiles: sign in with Google or GitHub, which creates a saved profile with a custom username and a picture from a built-in set (no uploads, no account photos). Accounts are optional for creating and joining a game. Assumed: usernames are unique, at most 20 characters and can be changed, and one profile can use both Google and GitHub. Built; on the site it works once the owner has registered the two apps and set their secrets. A seat's name is still typed in, not taken from the username.
  Not tested yet: a real Google or GitHub sign-in, GitHub's token-withdrawal call against the real API, and sign-in on the live site. Test them once the owner has set it up.
- [ ] Sound-effect emojis: a signed-in player can send one emoji per turn, only on their own turn. It appears huge in the middle of the players' screens, without the sender's name, and plays its sound. Viewers cannot send any. Each user picks which emojis they have ready. The server must enforce the limit, and reduced motion must be respected. Assumed: viewers see and hear it too; it fades after about 2 seconds and does not block clicks; there are about 20 emojis with a fixed sound each, and a user keeps 6 ready.
- [ ] Active games: a list of every game, both those waiting for players and those under way, public and private. The creator chooses which. A public game can be watched by anyone from the list, and joined from it by signed-in users. A private game is listed and marked private, but joining and watching both need its code. Today the start page lists only the games this browser has a seat in, and the server has no list of rooms. The list must not reveal codes, or guests could use them to join. Assumed: new games are private, and the host can change that until the start.
- [ ] Viewers: whoever arrives when a game is full or has started joins as a viewer; today they are turned away. Viewers see public information only, never hands or tickets. `viewFor` needs a seated player, so viewers need their own view. A room allows 50 connections, so keep some for its players.
- [ ] Past games: keep the players, final map and full scores of every finished game, without a replay. Only signed-in users can see them. Today "Play again" drops the finished game, and a room is deleted after 14 days without activity. Assumed: they are kept for good, private games too, but unfinished games are not kept.
- [ ] Stats and records on each profile. A game counts, public or private, if at least two real people played; bots may fill other seats. Assumed: guests count as people but get no stats; a game finished by a bot still counts for the player who left; and a profile shows games, wins, win rate, average and best score, longest path and completed tickets.
- [ ] Train symbols: a signed-in user can choose the symbol on their trains ("locomotive emojis"), instead of the fixed fish, boat, anchor, bell or bird of the seat. Assumed: from a built-in set, with colours still set by the seat. If two players in a game chose the same symbol, the one who joined later gets another.
- [ ] Delete a profile: a signed-in user can delete their profile and what is kept for it. Sign-in (PR 21) does not do this yet.
- [ ] Taking a seat when signed in fills in the username instead of asking for a name. Sign-in (PR 21) does not do this yet; it needs `web/Room.tsx`.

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

- [x] Hover over a player name to highlight that player's trains on the map. Keyboard focus on a player does this too.
- [ ] Final scores: working out a tangled longest path is slow, and is repeated for every player. (drafted)
- [x] Keyboard: focus is lost after a choice, and after changing the map or add-ons in the lobby.
- [x] The last-move note no longer overlays the map; it has its own strip below the chart.
- [ ] Three route spaces select a neighbouring route: Hoorn to Lelystad, Olsztyn to Warszawa and Roma to Napoli.
- [ ] Browser test for "Play again" on a different map after a finished game.
- [x] Keyboard: "Add a bot" in the lobby uses `aria-disabled` while the table answers, so it keeps focus and does not send an action until the table is ready (`web/Lobby.tsx`). The keyboard fixes are tested on Chromium only, not on Safari, Firefox or real screen readers.
- [ ] Browser tests: `downloads.spec.ts` on the iPhone project once timed out after "Create a table", while workerd logged `SQLITE_FULL` from a Durable Object (CI run 52596925260). It has not happened since; look into it if it comes back.
- [x] A started game loads its theme from the game's saved map, while the lobby continues to use the current room map.

## Requested gameplay and interface work

- [x] Make highlighted ticket routes clearer and higher contrast on the map.
- [ ] Add a numbered score track around the board, usually from 1 to 100, with each player's marker jumping forward when they score. Adapt it for expansions with different scoring or board layouts.
- [ ] When a player completes a ticket route, animate a train traveling across that player's screen.
- [ ] Play a train horn when a player completes a ticket route.
- [x] Remove hover tooltip text throughout the interface, including card tooltips such as “Take this green card.”
- [x] Show “Draw from the deck” and “Draw tickets” as card stacks, with stack height reflecting how many cards remain.
- [x] Label the draw stacks “Deck XX” and “Tickets XX,” using each pile's remaining card count instead of “Draw from the deck” and “Draw tickets.”
- [x] When the draw deck empties, shuffle available discarded cards back into it. Show 0 only when no cards remain available to draw.
- [x] Play action sounds for card draws, route claims, and ticket choices for every player, including quieter sounds for other players.
- [ ] Show confetti for the winning player.
- [ ] Add card trading as a custom rule the room creator can toggle during room creation.
- [x] Remove the “Your cards,” “Your tickets,” “Players,” and “Train cards” section titles.
- [x] Give the game log a beige background.
- [x] While a player is choosing tickets, the log shows that status; after they finish, the existing kept-ticket entry replaces it with the count.
- [x] Let signed-in players update their username and profile picture.
- [ ] Add a setting to show all tickets on hover, defaulting to on.
- [x] Simplify the usual rules with shorter explanations and clear summaries.
- [x] Show a `+1` above each train-card colour picked up on the previous turn. Show `+2` when two cards of that colour were picked up.
- [x] Keep the train-card section a stable height and reserve space for instruction text so it does not shift when the text appears.
- [x] Make white and orange routes brighter and easier to distinguish from gray routes.
- [x] Give the locomotive train card a rainbow colour.
- [ ] Let the host set a turn timer during room creation.
- [ ] Add a timer to ticket selection; when it expires, default to keeping the top two tickets.
- [ ] Show the player's tickets as a deck of cards with a scroll animation. Remove the “Your tickets” text.
- [x] Replace the completion text on finished tickets with a green checkmark stamp.
- [ ] Let signed-in users turn off map-specific backgrounds and use a simple plain background with cities shown as circles.
- [ ] Add chat to the game.
- [ ] Replace the game log panel with a button that opens the log.
- [ ] In logs, show a colored train emoji to indicate the train tickets picked up.
- [ ] Allow verified users to create maps by uploading a map image. Hold this until verified-account sign-in is implemented.

## Later

- [ ] Al
<!-- - [ ] DO NOT DO Add ads to the web browser. Ads will be shown as a short pop-up before the game starts, up to 30 sec long. During the gameweb ads will show up on the bottom bar of the browser. On mobile, the ads will be after a game is played. If a game has mobile players, do not start the ticket selection clock until the players with ad -->

## 

## For the owner

- [ ] Before sign-in (PR 21) is deployed, set it up. Deploying it first means nobody can create a table. The pull request has the details.
  - Google: create an OAuth client of type "Web application" with the redirect URI `https://railway-express.pages.dev/api/auth/google/callback`, the scope `openid` only, and the publishing status "In production".
  - GitHub: create an OAuth App with the callback `https://railway-express.pages.dev/api/auth/github/callback`.
  - Run `npx wrangler secret put` for `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, then deploy.
- Google and Github OAuth done. 
