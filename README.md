# Railway Express

An original online route-building game for 2-5 friends. Play at https://railway-express.pages.dev. See [rules](docs/RULES.md) and [architecture](docs/ARCHITECTURE.md).

    npm install
    npm run dev      # http://localhost:5199
    npm test             # rules, bots, map, wording, connection
    npm run test:e2e     # real browsers, desktop and iPhone; first run: npx playwright install chromium webkit
    npm run test:rooms   # room server, against a running npm run dev
    npm run preview:pages   # the site as Cloudflare serves it, on http://localhost:5400
    npm run deploy   # Cloudflare Pages and Workers
