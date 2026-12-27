import { randomUUID } from "node:crypto"
import { execFileSync } from "node:child_process"
import { parseEnv } from "node:util"
import { expect, test, type APIRequestContext, type Page } from "@playwright/test"
import { veranda } from "../shared/passages.js"
import { places } from "../shared/places.js"
import type { Point } from "../shared/world.js"
import { buildings } from "../shared/terrain.js"
import { islandMap } from "../client/src/minimap.js"
import { lift, skyDeck } from "../shared/bgc/blocks.js"
import { lotDistance, worldPoint } from "../shared/village.js"
import { createDatabase } from "../server/database.js"
import type { SavedPosition } from "../server/store.js"

async function localBackend(request: APIRequestContext) {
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

test("anonymous connections and requests for another world are rejected", async ({ request, baseURL }) => {
  const root = (baseURL?.endsWith(":5173") ? "http://127.0.0.1:2567" : baseURL) + "/matchmake/"
  expect((await request.post(root + "join/world", { data: {} })).status()).toBe(401)
  expect((await request.post(root + "create/world", { data: {} })).ok()).toBe(false)
})

async function visit(
  page: Page,
  request: APIRequestContext,
  start: Point,
  explore: (saved: () => Promise<SavedPosition>) => Promise<void>,
) {
  const { db, headers, url } = await localBackend(request)
  const email = "traveler-" + randomUUID() + "@example.com",
    password = randomUUID()
  const users = url + "/auth/v1/admin/users"
  const registered = await request.post(users, { headers, data: { email, password, email_confirm: true } })
  expect(registered.ok()).toBe(true)
  const { id } = await registered.json()
  expect(id).toEqual(expect.any(String))
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  try {
    await db.traveler.create({ data: { userId: id, ...start } })
    await page.goto("/")
    await page.getByLabel("Email address").fill(email)
    await page.locator('input[type="password"]').fill(password)
    await play(page)
    await explore(() => db.traveler.findUniqueOrThrow({ where: { userId: id } }))
    await expect(page.getByRole("alert")).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await page.close()
    const cleanup = await request.delete(users + "/" + id, { headers })
    await db.traveler.deleteMany({ where: { userId: { in: [id] } } })
    await db.$disconnect()
    expect(cleanup.ok()).toBe(true)
  }
}

async function play(page: Page) {
  // Headless Chromium can warp the mouse when the game takes pointer lock.
  // Start at its resting point so movement tests face the intended street.
  const button = page.getByRole("button", { name: "Play", exact: true })
  await expect(button).toBeEnabled()
  await page.mouse.move(0, 0)
  await button.press("Enter")
}

async function leave(page: Page) {
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Leave world" }).click()
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible()
}

test("the first click punches and the sword slashes without pointer lock", async ({ page, request }) => {
  // The browser can deny the initial request after sign-in and scene loading.
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = async () => { throw new DOMException("No gesture", "NotAllowedError") }
  })
  const effects: string[] = []
  page.on("websocket", (socket) => socket.on("framereceived", ({ payload }) => {
    // Check the server's combat effects, not just the local weapon selection.
    if (!payload.includes("effect")) return
    for (const kind of ["punch", "cut"]) if (payload.includes(kind)) effects.push(kind)
  }))
  await visit(page, request, { x: 0, z: -3 }, async () => {
    await expect(page.locator(".location span")).toHaveText(/[1-9]\d* online/)
    const world = page.getByLabel("Shared 3D world")
    await world.click()
    await expect.poll(() => effects, { timeout: 5000 }).toEqual(["punch"])
    await page.keyboard.press("2")
    await world.click()
    await expect.poll(() => effects, { timeout: 5000 }).toEqual(["punch", "cut"])
  })
})

test("Bonifacio guide, shared sky lift, rooftop save and return ride", async ({ page, request }) => {
  test.setTimeout(165_000)
  await visit(page, request, { x: lift.x, z: lift.landZ }, async (saved) => {
    const action = page.locator(".action")
    await expect(action).toHaveText(/Ride to the sky deck|Call the elevator/)
    await page.keyboard.press("m")
    const dialog = page.getByRole("dialog", { name: "Island map" })
    const island = dialog.getByRole("combobox", { name: "Pin an island destination" })
    await island.selectOption("Smokey Mountain")
    const map = dialog.locator("canvas")
    await expect(map).toHaveAttribute("data-destination", "Smokey Mountain")
    await dialog.getByRole("button", { name: "BGC guide" }).click()
    await expect(map).toHaveAttribute("data-map", "bgc")
    await dialog.getByRole("combobox", { name: "Pin a BGC destination" }).selectOption("The Portal")
    await page.keyboard.press("m")
    await expect(page.locator(".pinned")).toHaveText("The Portal")
    await page.keyboard.press("e")
    await expect(page.getByLabel("Elevator floor")).toBeVisible()
    await expect(action).toHaveText(/Ride to the lobby/, { timeout: 60_000 })
    await expect(page.locator(".street")).toHaveText(/Sky deck/)
    await leave(page)
    await expect.poll(async () => (await saved()).floorY).toBeCloseTo(skyDeck.y)
    await play(page)
    await expect(page.locator(".street")).toHaveText(/Sky deck/)
    await page.keyboard.press("e")
    await expect(page.getByLabel("Elevator floor")).toBeVisible()
    await expect(action).toHaveText(/Ride to the sky deck/, { timeout: 60_000 })
    await leave(page)
    await expect.poll(async () => (await saved()).floorY).toBeCloseTo(lift.base)
  })
})

test("K switches travelers, keeps the equipped weapon and remembers the choice on rejoin", async ({
  page,
  request,
}) => {
  await visit(page, request, { x: 0, z: -3 }, async () => {
    const dialog = page.getByRole("dialog", { name: "Choose your character" })
    const shabu = dialog.getByRole("button", { name: "Shabu" })
    const camie = dialog.getByRole("button", { name: "Camie" })
    const current = page.locator(".character-key")
    await expect(current).toContainText("Shabu")
    await page.keyboard.press("1")
    await expect(page.getByLabel("Bow sight")).toBeVisible()
    await page.keyboard.press("k")
    await expect(shabu).toBeFocused()
    await expect(shabu).toHaveAttribute("aria-pressed", "true")
    await page.keyboard.press("Shift+Tab")
    const close = dialog.getByRole("button", { name: "Close character menu" })
    await expect(close).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(dialog.getByRole("button", { name: "Rotate" })).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(close).toBeFocused()
    await page.keyboard.press("k")
    await expect(dialog).toHaveCount(0)
    await page.keyboard.press("k")
    await dialog.getByRole("button", { name: "Portrait" }).click()
    await dialog.getByRole("button", { name: "Rotate" }).click()
    await dialog.getByRole("button", { name: "Full outfit" }).click()
    await page.keyboard.press("2")
    await page.keyboard.press("ArrowRight")
    await expect(camie).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(dialog).toHaveCount(0)
    await expect(current).toContainText("Camie")
    await expect(page.getByLabel("Bow sight")).toBeVisible()
    await leave(page)
    await play(page)
    await expect(current).toContainText("Camie")
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Switch character" }).click()
    await expect(camie).toHaveAttribute("aria-pressed", "true")
    await page.keyboard.press("ArrowLeft")
    await expect(shabu).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(current).toContainText("Camie")
    await page.keyboard.press("k")
    await page.keyboard.press("m")
    await expect(page.getByRole("dialog", { name: "Island map" })).toBeVisible()
    await page.keyboard.press("k")
    await shabu.click()
    await expect(current).toContainText("Shabu")
    await leave(page)
  })
})

test("the Baguio guide opens and a swimmer saves and resumes on Burnham Lake", async ({ page, request }) => {
  const start = { x: 884, z: -89 }
  await visit(page, request, start, async (saved) => {
    await expect(page.locator(".location")).toContainText("Baguio")
    await expect(page.locator(".neighborhood")).toHaveText("Burnham Park")
    await expect(page.locator(".street")).toHaveText("Burnham Lake")
    await page.keyboard.press("m")
    const dialog = page.getByRole("dialog", { name: "Island map" })
    await dialog.getByRole("button", { name: "Baguio guide" }).click()
    await expect(dialog.getByLabel(/Ernesto Global City/)).toBeVisible()
    const select = dialog.getByRole("combobox", { name: "Pin a Baguio destination" })
    await select.selectOption("Alpenglow")
    await expect(dialog.locator("canvas")).toHaveAttribute("data-destination", "Alpenglow")
    await dialog.getByRole("button", { name: "Clear pin" }).click()
    await expect(select).toHaveValue("")
    await select.selectOption("Island Pavilion")
    await dialog.getByRole("button", { name: "Whole island" }).click()
    await expect(dialog.getByLabel("Whole island, players and landmarks")).toBeVisible()
    // Headless Chromium moves the pointer to the origin when it locks on map close.
    // Move there while the camera is paused so W still points toward positive Z.
    await page.mouse.move(0, 0)
    await page.keyboard.press("m")
    await expect(page.locator(".pinned")).toHaveText("Island Pavilion")
    await page.keyboard.down("w")
    await page.waitForTimeout(2100)
    await page.keyboard.up("w")
    await leave(page)
    await expect.poll(async () => (await saved()).z).toBeGreaterThan(start.z + 1)
    await play(page)
    await expect(page.locator(".street")).toHaveText("Burnham Lake")
    await leave(page)
  })
})

test("a traveler climbs five floors, walks on the roof and returns there after rejoining", async ({
  page,
  request,
}) => {
  const house = buildings.find(
    (b) => b.kind === "home" && b.storeys === 5 && !b.rise && !b.terrace && b.cos > 0.93,
  )!
  const door = worldPoint(house, 0, -house.depth / 2 - 0.82)
  await visit(page, request, door, async (saved) => {
    const action = page.locator(".action")
    await expect(action).toHaveText(/Climb/)
    await page.keyboard.press("f")
    await expect(action).toHaveText(/Drop/)
    await page.keyboard.down("w")
    await expect(action).toBeHidden()
    await page.waitForTimeout(730)
    await page.keyboard.up("w")
    await leave(page)
    await expect
      .poll(async () => {
        const p = await saved()
        return lotDistance(house, p.x, p.z)
      })
      .toBeLessThan(-0.8)
    await play(page)
    await expect(page.getByText("1 online")).toBeVisible()
    await expect(action).toHaveCount(0)
    await leave(page)
  })
})

for (const upstairs of [true, false]) {
  test(`a traveler rejoins ${upstairs ? "on" : "under"} the Azotea veranda`, async ({ page, request }) => {
    const start = { x: upstairs ? veranda.x - veranda.width / 2 - 1.47 : veranda.x - 29, z: veranda.z }
    const floor = upstairs ? veranda.y : places.veranda.y
    await visit(page, request, start, async (saved) => {
      let x = start.x
      for (let i = 0; i < 2; i++) {
        if (i) await play(page)
        await expect(page.locator(".location")).toContainText("Pantalan")
        await expect(page.locator(".neighborhood")).toHaveText("Azotea")
        if (upstairs && i) await expect(page.locator(".street")).toHaveText("Veranda")
        await page.keyboard.down("d")
        await page.waitForTimeout(upstairs && !i ? 2800 : 1550)
        await page.keyboard.up("d")
        await leave(page)
        await expect.poll(async () => (await saved()).x).toBeGreaterThan(x + 0.3)
        const pos = await saved()
        expect(Math.abs(pos.x - veranda.x)).toBeLessThan(veranda.width / 2)
        expect(pos.z).toBeCloseTo(veranda.z)
        expect(pos.floorY).toBeCloseTo(floor)
        x = pos.x
      }
    })
  })
}

test("friends join the same island, share the fire and resume after sign-in", async ({
  browser,
  request,
}) => {
  const { db, headers, url } = await localBackend(request)

  const password = randomUUID()
  const errors: string[] = []
  const created: string[] = []
  async function register(page: Page, name: string) {
    page.on("pageerror", (error) => errors.push(error.message))
    const email = `${name}-${randomUUID()}@example.com`
    await page.goto("/")
    await page.getByRole("button", { name: "Create account" }).click()
    await page.getByLabel("Traveler name").fill(name)
    await page.getByLabel("Email address").fill(email)
    await page.getByPlaceholder("At least 8 characters").fill(password)
    const registered = page.waitForResponse((response) => response.url().startsWith(url + "/auth/v1/signup"))
    const submit = page.locator("form").getByRole("button", { name: "Create account" })
    await expect(submit).toBeEnabled()
    await page.mouse.move(0, 0)
    await submit.press("Enter")
    const { user } = await (await registered).json()
    expect(user.email).toBe(email.toLowerCase())
    created.push(user.id)
    await expect(page.getByRole("region", { name: "Quinchy World" })).toBeVisible()
    await expect(page.locator(".location span")).toHaveText(/[1-9]\d* online/)
    await expect(page.getByLabel("Nearby streets, players and landmarks")).toBeVisible()
    await expect(page.getByRole("button", { name: "Leave world" })).toHaveCount(0)
    await expect(page.locator(".world-view")).toHaveCSS("cursor", "none")
    return email
  }

  const first = await browser.newPage()
  const second = await browser.newPage()
  try {
    const email = await register(first, "Fern")
    await expect(first.getByText("1 online")).toBeVisible()
    await register(second, "Birch")
    await expect(first.getByText("2 online")).toBeVisible()
    await expect(second.getByText("2 online")).toBeVisible()
    await first.keyboard.press("m")
    const atlas = first.getByRole("dialog", { name: "Island map" })
    await expect(atlas.getByLabel("Whole island, players and landmarks")).toBeVisible()
    await first.mouse.move(0, 0)
    await first.keyboard.press("m")
    await expect(atlas).toHaveCount(0)
    await first.keyboard.press("Escape")
    const menu = first.getByRole("dialog", { name: "Game menu" })
    await expect(menu).toBeVisible()
    await expect(menu.locator(".roster")).toHaveText("Fern · Birch")
    await expect(menu.getByRole("button", { name: "Enter fullscreen" })).toBeVisible()
    await menu.getByRole("button", { name: "Island map" }).click()
    await expect(atlas).toBeVisible()
    await first.mouse.move(0, 0)
    await atlas.getByRole("button", { name: "Close map" }).press("Enter")
    await expect(atlas).toHaveCount(0)
    await first.keyboard.press("Escape")
    await first.mouse.move(0, 0)
    await menu.getByRole("button", { name: "Resume" }).press("Enter")
    await expect(menu).toHaveCount(0)
    const fire = first.locator(".action")
    const previous = await fire.innerText()
    await first.keyboard.press("e")
    await expect(second.locator(".action")).not.toHaveText(previous)
    await second.keyboard.press("e")
    await expect(fire).toHaveText(previous)

    // Even when low, backing up and then turning left should put the bow
    // sight behind the camera and then to its left. Releasing keeps the aim.
    await first.keyboard.press("1")
    const sight = first.getByLabel("Bow sight")
    async function expectBearing(target: number) {
      await expect.poll(async () => {
        const angle = await sight.evaluate((el) => parseFloat(el.style.getPropertyValue("--bearing")))
        // The same direction can cross the -π/π seam as the camera turns.
        return Math.atan2(Math.sin(angle - target), Math.cos(angle - target))
      }).toBeCloseTo(0)
    }
    await first.keyboard.press("c")
    await first.keyboard.down("s")
    await expectBearing(Math.PI)
    await first.keyboard.up("s")
    await first.keyboard.press("z")
    await first.keyboard.down("a")
    await expectBearing(-Math.PI / 2)
    await expect(fire).toBeHidden()
    await first.keyboard.up("a")
    await expectBearing(-Math.PI / 2)
    await first.keyboard.press("z")
    await first.keyboard.press("Backquote")
    // S moved the traveler south of camp. On the full map, scan across
    // the western tip so a fractional Y offset doesn't sample its outline.
    const westTip = () =>
      first.locator("canvas[data-map]").evaluate((map: HTMLCanvasElement, frame) => {
        const center = map.width / 2
        const full = map.dataset.map === "island"
        const x = center - (full ? Math.round((frame.x * center) / frame.radius) + 14 : 10)
        const y = center + (full ? Math.round((frame.z * center) / frame.radius) : 0)
        const column = map.getContext("2d")!.getImageData(x, y, 1, full ? 6 : 1).data
        for (let i = 0; i < column.length; i += 4) {
          if (column[i] === 250 && column[i + 1] === 85 && column[i + 2] === 53 && column[i + 3] === 255)
            return true
        }
        return false
      }, islandMap)
    await expect.poll(westTip).toBe(true)
    await first.mouse.move(160, 180)
    await first.mouse.move(430, 180)
    await first.keyboard.press("m")
    await expect(atlas).toBeVisible()
    await expect.poll(westTip).toBe(true)
    await first.keyboard.press("m")
    await expect(atlas).toHaveCount(0)
    await expect.poll(westTip).toBe(true)
    await first.keyboard.press("Escape")
    await menu.getByRole("button", { name: "Leave world" }).click()
    await expect(second.getByText("1 online")).toBeVisible()
    await first.getByRole("button", { name: "Sign out" }).click()
    await first.getByLabel("Email address").fill(email)
    await first.getByPlaceholder("Enter your password").fill(password)
    await first.getByRole("button", { name: "Play", exact: true }).click()
    await expect(first.getByText("2 online")).toBeVisible()
    await expect(fire).toBeHidden()
    await expect(first.getByRole("alert")).toHaveCount(0)
    await expect(second.getByRole("alert")).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await first.close()
    await second.close()
    await db.traveler.deleteMany({ where: { userId: { in: created } } })
    await db.$disconnect()
    for (const id of created) {
      const result = await request.delete(`${url}/auth/v1/admin/users/${id}`, { headers })
      expect(result.ok()).toBe(true)
    }
  }
})
