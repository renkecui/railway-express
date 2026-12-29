import { defineConfig, devices } from "@playwright/test";

/** Real games run against the production build; the mock screens only exist on the dev server. */
const PORT = Number(process.env.E2E_PORT ?? 5300);
const GAME = `http://localhost:${PORT}`;
export const MOCKS = `http://localhost:${PORT + 1}`;
// Never reuse a running server: it may belong to another checkout and serve other code.

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: 80_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { baseURL: GAME, actionTimeout: 10_000, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 720 } } },
    { name: "iphone", use: { ...devices["iPhone 13"], viewport: { width: 375, height: 812 } } },
  ],
  webServer: [
    { command: `npx vite build && npx vite preview --port ${PORT} --strictPort`, url: GAME, env: { E2E: "1" }, reuseExistingServer: false, timeout: 60_000 },
    { command: `npx vite --port ${PORT + 1} --strictPort --bypass-lock`, url: MOCKS, env: { E2E: "1" }, reuseExistingServer: false, timeout: 60_000 },
  ],
});
