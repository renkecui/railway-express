/** Pages cannot host Durable Objects, so the game Worker answers everything under /api, WebSockets included. */
export const onRequest: PagesFunction<{ GAME: Fetcher }> = ({ request, env }) => env.GAME.fetch(request);
