/**
 * Vite Configuration
 * ------------------
 * - Uses `@vitejs/plugin-react` for React JSX fast refresh.
 * - Maps `@/` to `./src/` so all imports work cleanly.
 * - Proxies `/api/*` requests to the Express backend on port 4174 during development.
 */
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "src"),
    },
  },
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.API_PORT || 4174}`,
        changeOrigin: true,
      },
    },
  },
});
