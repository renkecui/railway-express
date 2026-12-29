import { defineConfig } from "vitest/config";

// Many tests play several whole games, which takes a while on a busy machine.
export default defineConfig({ test: { include: ["test/**/*.test.{ts,tsx}"], testTimeout: 30_000 } });
