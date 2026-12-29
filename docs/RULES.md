# Lantern Tide: rules

The archipelago has gone dark. 2-5 rival lamplighters string lanterns along its sea lanes.
Most points when the oil runs out wins.

## Setup
- Each player: 30 lanterns and 4 secret commissions, of which they keep at least 2. Everyone chooses at once.
- Deck: 14 each of six cargoes plus 12 moonlight (wild) = 96. Five cards lie face up in the market.
- Tide starts High. Turn order is seat order; the first player is random.
- The first player starts with 4 cargo cards, the second with 5, the third with 6, and so on, to make up for going later.

## On your turn, do exactly one thing
1. **Sweep the market**: take every face-up card of one cargo. If that is only one card, also draw one from the deck. Moonlight is different: take exactly one moonlight and nothing else.
2. **Draw blind**: two cards from the deck.
3. **Light a lane**: pay cards of the lane's cargo equal to its cost and place that many lanterns as its length. Open-water lanes take any single cargo. Moonlight substitutes for anything; your real cargo cards are spent first.
4. **Take commissions**: draw three, keep at least one. Rejected ones go to the bottom of the pile.

If none of these is possible, you pass. An empty deck reshuffles the discards.

## Lanes
- One owner per lane. Twin lanes run side by side: one player may never own both, and with 2-3 players only one of the pair can be lit.
- You need at least as many lanterns as the lane's length.

## The tide
Turns after each full round: High, Falling, Low, Rising, High...
Only shoal lanes care. At High they cost one card fewer (you still place full lanterns). At Low they cannot be lit.

## Scoring
- Lane length 1/2/3/4/5 scores 1/2/4/7/10 at once. (A length of 6 would score 15.)
- End: each commission joined by your own lanes scores its value; each one not joined loses it.
- End: the longest continuous path scores 10. Count its lanterns; it may loop and pass an island again, but uses each lane once. Side branches do not count. Ties all score.
- Tie-break: more completed commissions, then the longest path, then shared victory.

## End
When a turn ends with a player on 2 or fewer lanterns, every other player gets one last turn.
The game also ends if every player passes in a row.

## Expansions
The host can pick another chart and any add-ons in the lobby. Each one's rules are in its file in `shared/expansions` (`rules`) and are shown under Rules during the game. They add to the rules above and win where the two differ.
