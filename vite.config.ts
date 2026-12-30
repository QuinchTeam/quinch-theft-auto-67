import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { sharedWorkers } from "./scripts/assets/shared-workers.js"
import { buildIslandMap } from "./scripts/assets/island-map.js"

export default defineConfig({
  root: "client",
  plugins: [react(), sharedWorkers, { name: "island-map", buildStart: buildIslandMap }],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:2567" },
  },
  build: {
    outDir: "../dist/client",
    assetsDir: "assets/bundle",
    emptyOutDir: true,
  },
})
