# Railway Express: rules

The base game follows Ticket to Ride (the US map), checked against the publisher's rulebook.
2-5 players claim railway routes across North America to connect the cities on their secret destination tickets.
Most points at the end wins.

## Setup
- Each player: 45 trains, 4 train cards and 3 destination tickets, of which they keep at least 2. Everyone chooses at once; the rest go to the bottom of the pile.
- Train cards: 12 each of eight colours (pink, white, blue, yellow, orange, black, red, green) plus 14 wild locomotives = 110. Five lie face up.
- Destination tickets: 30.
- Turn order is seat order; the first player is random.

## On your turn, do exactly one thing
1. **Draw train cards**: two, each either face up or from the deck. A face-up card is replaced at once, so its replacement can be the second card.
   - A face-up locomotive is the whole turn, and can never be the second card. One drawn from the deck counts as a normal card.
   - Whenever three of the five face-up cards are locomotives, all five are discarded and replaced.
   - An empty deck reshuffles the discards. If no second card can be drawn, the turn ends.
2. **Claim a route**: pay as many cards as the route has spaces, and place that many trains. Colored routes take matching cards; gray routes take any one color. Locomotives are wild, and you choose how many to use.
3. **Draw destination tickets**: three (or as many as are left), keep at least one. The rest go to the bottom of the pile.

If none of these is possible, you pass.

## Routes
- 78 connections, 22 of them double: 100 routes, 1 to 6 spaces long.
- One owner per route. One player may never own both routes of a double, and with 2-3 players only one of the two can be claimed.
- You need at least as many trains as the route has spaces.

## Scoring
- Route length 1/2/3/4/5/6 scores 1/2/4/7/10/15 at once.
- End: each ticket whose cities are connected by your own routes scores its value; each other one loses it.
- End: the longest continuous path scores 10. Count its trains; it may loop and pass a city again, but uses each train once. Ties all score.
- Tie-break: more completed tickets, then the longest path, then shared victory.

## End
When a turn ends with a player on 2 or fewer trains, every player gets one last turn, including that player.
The game also ends if every player passes in a row.

## Expansions
The host can pick another map and add-ons in the lobby. Some are withheld until they follow their own rules: `shared/withheld.ts` lists them. Each one's rules are in its file in `shared/expansions` (`rules`) and are shown under Rules during the game. They add to the rules above and win where the two differ.
