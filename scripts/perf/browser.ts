import { chromium, type JSHandle } from "@playwright/test"
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import express from "express"
import { PLAYER_LIMIT, WORLD_NAME } from "../../shared/world-info.js"

export const viewerId = String(PLAYER_LIMIT - 1)

// The benchmark has an isolated loopback world and one synthetic account.
// Use the built game unchanged so the HUD, audio, map and network all run.
export function gameClient(app: express.Application) {
  assert.ok(existsSync("dist/client/index.html"), "Build the client first with pnpm build:client")
  app.get("/api/world", (_, res) => res.json({ auth: "better-auth", online: 0 }))
  app.get("/api/auth/get-session", (_, res) => res.json({ user: { id: viewerId, email: "local@example.test" } }))
  app.use("/assets/bundle", express.static("dist/client/assets/bundle", { immutable: true, maxAge: "1y" }))
  app.use(express.static("dist/client"))
}

type Sample = { frames: number[]; running: boolean }

export async function joinBrowser(endpoint: string) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: process.env.PERF_SOFTWARE
      ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
      : ["--enable-gpu", "--use-angle=gl", "--ignore-gpu-blocklist"],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 720 } })
    const errors: Error[] = []
    page.on("pageerror", (error) => errors.push(error))
    await page.goto(endpoint)
    await page.getByRole("button", { name: "Play", exact: true }).click()
    await page.getByRole("region", { name: WORLD_NAME }).getByLabel("Shared 3D world").waitFor({ timeout: 90_000 })
    let capture: JSHandle<Sample>
    return {
      async start() {
        capture = await page.evaluateHandle((): Sample => {
          const start = performance.now()
          let previous = 0, delta = 0, key = ""
          const sample: Sample & { step: FrameRequestCallback } = {
            frames: [],
            running: true,
            step(now: number) {
              if (!sample.running) return
              if (previous) sample.frames.push(now - previous)
              previous = now
              const elapsed = Math.max(0, now - start)
              const next = Math.floor(elapsed / 1000) % 2 ? "a" : "d"
              if (key !== next) {
                if (key) window.dispatchEvent(new KeyboardEvent("keyup", { key }))
                key = next
                window.dispatchEvent(new KeyboardEvent("keydown", { key }))
              }
              const offset = Math.round(Math.sin(elapsed / 900) * 76)
              document.dispatchEvent(new MouseEvent("mousemove", { clientX: 10, movementX: offset - delta }))
              delta = offset
              requestAnimationFrame(sample.step)
            },
          }
          requestAnimationFrame(sample.step)
          return sample
        })
      },
      async stop() {
        const intervals = await capture.evaluate((sample) => {
          sample.running = false
          return sample.frames
        })
        assert.deepEqual(errors, [])
        return intervals
      },
      close: () => browser.close(),
    }
  } catch (error) {
    await browser.close()
    throw error
  }
}
