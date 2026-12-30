import type { Plugin } from "vite"

// Module workers can reuse the exact geometry and terrain chunks already
// fetched by the scene. A separate worker build duplicates those modules.
// In dev, let Vite serve the original TS worker via its usual URL handler.
export const sharedWorkers: Plugin = {
  name: "shared-game-workers",
  enforce: "pre",
  apply: "build",
  load(id) {
    const suffix = "?worker&url"
    if (!id.endsWith(".worker.ts" + suffix)) return
    const worker = this.emitFile({ type: "chunk", id: id.slice(0, -suffix.length) })
    return "export default import.meta.ROLLUP_FILE_URL_" + worker
  },
}
