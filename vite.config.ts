import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Browser tests run two servers at once, which must not share one local database. Their bots do not dawdle.
const testing = { persistState: false, config: { vars: { BOT_DELAY_MS: 100 } } };

export default defineConfig({ plugins: [react(), cloudflare(process.env.E2E ? testing : {})] });
