import { defineConfig } from "vitest/config";
import path from "node:path";

// Same "@/" alias as tsconfig, so route handlers can be tested directly.
export default defineConfig({ resolve: { alias: { "@": path.resolve(__dirname, "src") } } });
