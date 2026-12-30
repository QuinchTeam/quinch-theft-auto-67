// Run on the production bundle so a failed worker cannot hide behind the
// main-thread fallback. A real HTTP origin preserves Chromium's module cache.
import { chromium } from "@playwright/test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { createServer } from "node:http"
import { gzipSync } from "node:zlib"

const bundle = "/assets/bundle/"
const files = readdirSync("dist/client" + bundle).filter((file) => file.endsWith(".js"))
function entry(name) {
  const matches = files.filter((file) => file.startsWith(name + "-"))
  assert.equal(matches.length, 1, "Expected one production entry for " + name)
  return bundle + matches[0]
}
const chunks = new Set(files.map((file) => bundle + file))
const headers = readFileSync("dist/client/_headers", "utf8")
const policy = headers.split(bundle + "*")[1]?.match(/Cache-Control:\s*(.+)/i)?.[1]
assert.ok(policy?.includes("immutable"), "Missing bundle cache policy")
let transferred = 0
const server = createServer((request, response) => {
  if (request.url === "/") {
    response.setHeader("Content-Type", "text/html")
    return response.end('<!doctype html><div id="root"></div>')
  }
  if (!chunks.has(request.url)) return response.writeHead(404).end()
  const body = gzipSync(readFileSync("dist/client" + request.url))
  transferred += body.length
  response.writeHead(200, {
    "Content-Type": "text/javascript",
    "Content-Encoding": "gzip",
    "Cache-Control": policy,
  }).end(body)
})

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve))
  const page = await browser.newPage()
  await page.goto("http://127.0.0.1:" + server.address().port)
  await page.evaluate(async (url) => { await import(url) }, entry("Game"))
  const sceneBytes = transferred
  const results = await page.evaluate(async ([city, survey, map]) => {
    async function work(url, task) {
      const worker = new Worker(url, { type: "module" })
      let timer
      try {
        return await new Promise((resolve, reject) => {
          timer = setTimeout(() => reject(Error("Worker timed out " + url)), 15_000)
          worker.onerror = (event) => reject(Error(event.message + " " + url))
          worker.onmessage = ({ data }) => {
            if (data === "ready") return
            if (data.bitmap) {
              resolve(data.bitmap.width)
              data.bitmap.close()
            } else resolve(data.buffers?.indices.length ?? data[0]?.survey.heights.length)
          }
          worker.postMessage(task)
        })
      } finally {
        clearTimeout(timer)
        worker.terminate()
      }
    }
    return Promise.all([
      work(city, { id: 1, district: "bgc", index: 0, detail: 2 }),
      work(survey, { tiles: [{ x: 0, z: 0, size: 256, stitch: 0 }], resolution: 16, streaming: false }),
      work(map, { id: 1, kind: "nearby", area: { x: 0, z: 0, radius: 320, samples: 64, pixels: 640 } }),
    ])
  }, ["city.worker", "survey.worker", "map.worker"].map(entry))
  const workerBytes = transferred - sceneBytes
  const [indices, heights, pixels] = results
  console.log(JSON.stringify({ sceneBytes, workerBytes, indices, heights, pixels }))
  assert.ok(indices > 0 && indices % 3 === 0, "Missing building triangles")
  assert.equal(heights, 17 * 17)
  assert.equal(pixels, 640)
  // Even the smallest standalone terrain bundle used to cost 67 KiB.
  assert.ok(workerBytes <= 64 * 1024, "Workers downloaded more than 64 KiB beyond the game modules")
} finally {
  server.close()
  await browser.close()
}
