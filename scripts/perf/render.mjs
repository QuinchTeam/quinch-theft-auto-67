// Bundle just the local renderer in memory. No dev server, auth, database,
// production assets or debug hook in the shipped client is required.
import { chromium } from "@playwright/test"
import { mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { build } from "vite"
import { sharedWorkers } from "../assets/shared-workers.ts"

const renderer = fileURLToPath(new URL("./world.ts", import.meta.url))
const { output } = await build({
  plugins: [sharedWorkers],
  configFile: false,
  publicDir: false,
  logLevel: "error",
  build: {
    write: false,
    rolldownOptions: { input: renderer },
  },
})
const entry = output.find((file) => file.isEntry && file.facadeModuleId === renderer)
const files = new Map(output.map((file) => ["/" + file.fileName, file.code ?? file.source]))
const gpu = process.env.PERF_VULKAN
  ? ["--use-angle=vulkan", "--ozone-platform=wayland", "--enable-features=Vulkan", "--disable-vulkan-surface"]
  : ["--use-angle=gl"]
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: process.env.PERF_SOFTWARE
    ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    : ["--enable-gpu", "--ignore-gpu-blocklist", ...gpu],
})
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 720 } })
  const errors = []
  await page.addInitScript(() => {
    window.cityResults = 0
    const NativeWorker = window.Worker
    window.Worker = class extends NativeWorker {
      constructor(...args) {
        super(...args)
        this.addEventListener("error", (event) => console.error("Worker error", args[0], event.message))
        this.addEventListener("message", ({ data }) => {
          if (data?.buffers?.indices) window.cityResults++
        })
      }
    }
  })
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 1500))
  })
  await page.route("**/*", (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === "/") return route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><style>body{margin:0}canvas,div{width:100vw;height:100vh;position:absolute}</style>
        <canvas></canvas><div hidden></div><script type="module" src="/${entry.fileName}"></script>`,
    })
    const source = files.get(path)
    if (!source) return route.abort()
    return route.fulfill({ contentType: "text/javascript", body: source })
  })
  await page.goto("http://renderer.test/")
  const runs = process.argv.slice(2)
  for (const run of runs.length ? runs : ["drive", "battle", "distant", "metro"]) {
    const result = await page.evaluate(async (run) => {
      window.cityResults = 0
      let timeout
      try {
        const result = await Promise.race([
          window.measure(run),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(Error("Timed out on " + run)), run === "gallery" ? 600_000 : 120_000)
          }),
        ])
        return { ...result, cityResults: window.cityResults }
      } finally {
        clearTimeout(timeout)
      }
    }, run)
    if (errors.length) throw new Error(errors.join("\n"))
    if (run === "gallery") {
      const dir = "test-results/world-gallery"
      await mkdir(dir, { recursive: true })
      for (const [name, url] of Object.entries(result.shots)) {
        if (!url.startsWith("data:image/webp;base64,")) throw Error("Could not capture " + name)
        await writeFile(`${dir}/world-${name}.webp`, Buffer.from(url.split(",")[1], "base64"))
      }
      result.shots = Object.keys(result.shots)
      result.directory = dir
    }
    console.log(JSON.stringify(result))
  }
} finally {
  await browser.close()
}
