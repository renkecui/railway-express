import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Browser tests run two servers at once, which must not share one local database.
export default defineConfig({ plugins: [react(), cloudflare({ persistState: !process.env.E2E })] });
