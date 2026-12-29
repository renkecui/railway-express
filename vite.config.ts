import { cloudflare, type PluginConfig } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Browser tests run two servers at once, which must not share one local database. Their bots do not dawdle,
// and they open more tables a minute than one person may.
const testing: PluginConfig = {
  persistState: false,
  config: (config) => {
    config.vars = { ...config.vars, BOT_DELAY_MS: 100 };
    for (const limit of config.ratelimits ?? []) limit.simple.limit = 100;
  },
};

export default defineConfig({ plugins: [react(), cloudflare(process.env.E2E ? testing : {})] });
