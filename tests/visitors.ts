import { randomUUID } from "node:crypto"
import { execFileSync } from "node:child_process"
import { parseEnv } from "node:util"
import { expect, type APIRequestContext, type Page } from "@playwright/test"
import type { Point } from "../shared/world.js"
import { createDatabase } from "../server/database.js"
import type { Traveler } from "../server/generated/prisma/client.js"

export async function localBackend(request: APIRequestContext) {
  const config = await (await request.get("/api/world")).json()
  expect(Object.keys(config).sort()).toEqual(["online", "publishableKey", "url"])
  const local = parseEnv(execFileSync("supabase", ["status", "-o", "env"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }))
  expect(config.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
  expect(local.API_URL).toBe(config.url)
  const key = local.SERVICE_ROLE_KEY
  if (!key) throw new Error("Local Supabase keys unavailable")
  const databaseUrl = process.env.DATABASE_URL || local.DB_URL
  if (!databaseUrl || !["127.0.0.1", "localhost", "[::1]"].includes(new URL(databaseUrl).hostname)) {
    throw new Error("Browser tests require a local game database.")
  }
  return {
    url: local.API_URL,
    headers: { apikey: key, Authorization: "Bearer " + key },
    db: createDatabase(databaseUrl),
  }
}

// A browser timeout can close the page and Playwright request context
// before teardown. Always remove the local test users and their saves.
export async function cleanupVisitors(
  { db, headers, url }: Awaited<ReturnType<typeof localBackend>>,
  ids: string[],
  pages: Page[],
) {
  const closed = await Promise.allSettled(pages.map((page) => page.close()))
  try {
    const deleted = await Promise.all(
      ids.map((id) => fetch(url + "/auth/v1/admin/users/" + id, { method: "DELETE", headers })),
    )
    await db.traveler.deleteMany({ where: { userId: { in: ids } } })
    for (const response of deleted) expect(response.ok).toBe(true)
  } finally {
    await db.$disconnect()
  }
  for (const [i, result] of closed.entries()) {
    if (result.status === "rejected" && !pages[i].isClosed()) throw result.reason
  }
}

export async function visit(
  page: Page,
  request: APIRequestContext,
  start: Point & { floorY?: number | null },
  explore: (saved: () => Promise<Traveler>, signInOn: (target: Page) => Promise<void>) => Promise<void>,
  name = "Traveler",
) {
  const { db, headers, url } = await localBackend(request)
  const email = "traveler-" + randomUUID() + "@example.com",
    password = randomUUID()
  const users = url + "/auth/v1/admin/users"
  const registered = await request.post(users, {
    headers, data: { email, password, email_confirm: true, user_metadata: { name } },
  })
  expect(registered.ok()).toBe(true)
  const { id } = await registered.json()
  expect(id).toEqual(expect.any(String))
  const errors: string[] = []
  const pages = [page]
  async function signInOn(target: Page) {
    if (!pages.includes(target)) pages.push(target)
    target.on("pageerror", (error) => {
      // Keep the original exception even if a missing UI later times out.
      console.error(error)
      errors.push(error.stack || error.message)
    })
    await target.goto("/")
    await target.getByLabel("Email address").fill(email)
    await target.locator('input[type="password"]').fill(password)
    await play(target)
  }
  try {
    await db.traveler.create({ data: { userId: id, ...start } })
    await signInOn(page)
    await explore(() => db.traveler.findUniqueOrThrow({ where: { userId: id } }), signInOn)
    for (const target of pages) await expect(target.getByRole("alert")).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await cleanupVisitors({ db, headers, url }, [id], pages)
  }
}

export async function expectWorld(page: Page) {
  // The canvas exists behind the loading screen while the first scene is built.
  const game = page.getByRole("region", { name: "Quinchy World" })
  await expect(game.getByLabel("Shared 3D world")).toBeVisible({ timeout: 45_000 })
}

export async function play(page: Page) {
  // Headless Chromium can warp the mouse when the game takes pointer lock.
  // Start at its resting point so movement tests face the intended street.
  const button = page.getByRole("button", { name: "Play", exact: true })
  await expect(button).toBeEnabled()
  await page.mouse.move(0, 0)
  await button.press("Enter")
  await expectWorld(page)
}

export async function leave(page: Page) {
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Leave world" }).click()
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible()
}
