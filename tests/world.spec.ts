import { randomUUID } from "node:crypto"
import { execFileSync } from "node:child_process"
import { parseEnv } from "node:util"
import { expect, test, type APIRequestContext, type Page } from "@playwright/test"
import { veranda } from "../shared/passages.js"
import { places } from "../shared/places.js"
import type { Point } from "../shared/world.js"
import { buildings } from "../shared/terrain.js"
import { islandMap } from "../client/src/ui/map/minimap.js"
import type { weaponNames } from "../client/src/input/weapon-wheel.js"
import { bossSpecs } from "../shared/bosses.js"
import { mayon } from "../shared/province/relief.js"
import { crater } from "../shared/province/water.js"
import { lift, skyDeck } from "../shared/bgc/blocks.js"
import { upperSquare } from "../shared/metro/transit.js"
import { manilaLots } from "../shared/metro/blocks.js"
import { residence, residenceFloor, residenceName } from "../shared/metro/residences.js"
import { central, rizal } from "../shared/metro/skyways.js"
import { atMall, levelY } from "../shared/moa/site.js"
import { mallBays } from "../shared/moa/boulevard.js"
import { rideStations } from "../shared/by-the-bay/layout.js"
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

// A browser timeout can close the page and Playwright request context
// before teardown. Always remove the local test users and their saves.
async function cleanupVisitors(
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
  page.on("pageerror", (e) => errors.push(e.stack || e.message))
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
    await cleanupVisitors({ db, headers, url }, [id], [page])
  }
}

async function expectWorld(page: Page) {
  // The canvas exists behind the loading screen while the first scene is built.
  const game = page.getByRole("region", { name: "Quinchy World" })
  await expect(game.getByLabel("Shared 3D world")).toBeVisible({ timeout: 45_000 })
}

async function play(page: Page) {
  // Headless Chromium can warp the mouse when the game takes pointer lock.
  // Start at its resting point so movement tests face the intended street.
  const button = page.getByRole("button", { name: "Play", exact: true })
  await expect(button).toBeEnabled()
  await page.mouse.move(0, 0)
  await button.press("Enter")
  await expectWorld(page)
}

async function leave(page: Page) {
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Leave world" }).click()
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible()
}

async function equip(page: Page, name: (typeof weaponNames)[number] | "Sniper") {
  await page.keyboard.press("r")
  const wheel = page.getByRole("dialog", { name: "Weapon wheel" })
  await expect(wheel).toBeVisible()
  await wheel.getByRole("button", { name, exact: true }).click()
  await expect(wheel).toBeHidden()
  await expect(page.locator(".weapon-chip")).toContainText(name)
}

test("rune paths preview stats, survive re-entry and turn the rifle into a variable scope", async ({ page, request }) => {
  test.setTimeout(150_000)
  await visit(page, request, { x: -2, z: -3 }, async () => {
    const dialog = page.getByRole("dialog", { name: "Runes" })
    const pick = (name: RegExp) => dialog.getByRole("button", { name })
    const hp = page.getByRole("progressbar", { name: "Your health" })
    const shield = page.getByRole("progressbar", { name: "Your shield" })
    async function openRunes() {
      await page.keyboard.press("e")
      await expect(dialog).toBeVisible()
      await page.waitForFunction(() => !document.pointerLockElement)
      await dialog.evaluate((panel) => Promise.all(panel.getAnimations().map((a) => a.finished)).then(() => {}))
    }
    await openRunes()
    await expect(pick(/super rune/)).toHaveCount(5)
    await expect(pick(/Behemoth super rune/)).toBeDisabled()
    await pick(/Behemoth mini rune/).click()
    await expect(pick(/Arcane super rune/)).toBeDisabled()
    await pick(/Behemoth super rune/).click()
    await pick(/Arcane mini rune/).click()
    await expect(dialog.getByLabel("Build preview")).toContainText("2750")
    await expect(dialog.getByLabel("Build preview")).toContainText("725")
    await pick(/Apply runes/).click()
    await expect(hp).toHaveAttribute("max", "2750")
    await expect(shield).toHaveAttribute("value", "725")
    await leave(page)
    await play(page)
    await expect(hp).toHaveAttribute("value", "2750")
    await expect(shield).toHaveAttribute("value", "725")
    await openRunes()
    await pick(/Clear runes/).press("Enter")
    await expect(pick(/Behemoth super rune/)).toBeDisabled()
    await page.keyboard.press("Escape")
    await expect(shield).toHaveAttribute("value", "725")
    await openRunes()
    await pick(/Clear runes/).click()
    await pick(/Sharpshooter mini rune/).click()
    await pick(/Sharpshooter super rune/).click()
    await pick(/Brute mini rune/).click()
    await pick(/Apply runes/).click()
    await expect(hp).toHaveAttribute("max", "750")
    await expect(shield).toHaveCount(0)
    await equip(page, "Sniper")
    await page.mouse.move(550, 360)
    const rightClick = async () => {
      await page.mouse.down({ button: "right" })
      await page.mouse.up({ button: "right" })
    }
    await rightClick()
    const optic = page.getByRole("img", { name: /Sniper scope/ })
    await expect(optic).toHaveAccessibleName("Sniper scope 2×")
    await expect(page.getByText("Dash ready")).toBeVisible()
    await expect(page.getByText("Sniper ready")).toBeVisible()
    for (const zoom of [4, 8, 16]) {
      await page.mouse.wheel(0, -120)
      await expect(optic).toHaveAccessibleName(`Sniper scope ${zoom}×`)
    }
    await page.mouse.down()
    await expect(page.getByText(/Reload \d/)).toBeVisible()
    await page.mouse.up()
    await expect(optic).toHaveAccessibleName("Sniper scope 16×")
    await expect(page.getByText("Dash ready")).toBeVisible()
    await rightClick()
    await expect(optic).toBeHidden()
    await expect(page.getByText("Sniper ready")).toBeVisible()
    await page.keyboard.down("Shift")
    await rightClick()
    await page.keyboard.up("Shift")
    await expect(page.getByText(/Dash \d/)).toBeVisible()
    await expect(page.getByText("Sniper ready")).toBeVisible()
    await expect(optic).toBeHidden()
    await equip(page, "Bow")
    await expect(page.getByText("Dash ready")).toBeVisible()
    await rightClick()
    await expect(page.getByText(/Dash \d/)).toBeVisible()
    await expect(page.getByLabel("Bow sight")).toBeVisible()
  })
})

test("touch controls let a sniper aim, shoot and dash independently", async ({ browser, request }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  await visit(page, request, { x: -2, z: -3 }, async () => {
    const button = (name: string) => page.getByRole("button", { name, exact: true })
    await button("Runes").tap()
    const dialog = page.getByRole("dialog", { name: "Runes" })
    for (const name of [/Sharpshooter mini rune/, /Sharpshooter super rune/, /Brute mini rune/, /Apply runes/])
      await dialog.getByRole("button", { name }).tap()
    await expect(button("Dash")).toBeEnabled()
    await button("Weapon wheel").tap()
    await button("Sniper").tap()
    await button("Scope").tap()
    await button("Zoom to 8×").tap()
    const sight = page.getByRole("img", { name: "Sniper scope 8×" })
    await expect(sight).toBeVisible()
    await button("Attack with Sniper").tap()
    await expect(page.getByText(/Reload \d/)).toBeVisible()
    await expect(sight).toBeVisible()
    await expect(button("Dash")).toBeEnabled()
    await button("Scope").tap()
    await expect(sight).toBeHidden()
    await button("Dash").tap()
    await expect(button("Dash")).toBeDisabled()
  })
})

test("world entry keeps the HUD hidden and controls inactive through the first 3D draw", async ({ page, request }) => {
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawElements
    gl.drawElements = function (...args) {
      if (this.canvas instanceof HTMLCanvasElement && this.canvas.matches(".world-view")) {
        const game = this.canvas.closest<HTMLElement>(".game")!
        const loading = document.querySelector<HTMLElement>(".world-loading")
        document.documentElement.dataset.firstDraw =
          game.inert && getComputedStyle(game).visibility === "hidden" && loading?.offsetWidth ? "loading" : "exposed"
        gl.drawElements = draw
      }
      draw.apply(this, args)
    }
  })
  const sent: string[] = []
  page.on("websocket", (socket) => socket.on("framesent", ({ payload }) => {
    if (payload.includes("ready")) sent.push("ready")
    if (payload.includes("input")) sent.push("input")
  }))
  await visit(page, request, { x: 0, z: -3 }, async () => {
    await expect(page.locator("html")).toHaveAttribute("data-first-draw", "loading")
    await expect(page.locator(".world-loading")).toHaveCount(0)
    await expect(page.locator(".location span")).toHaveText("1 online")
    await expect.poll(() => sent[0]).toBe("ready")
    await leave(page)
  })
})

test("entry works without workers and a WebGL failure returns to the title", async ({ page, request }) => {
  await page.addInitScript(() => Object.defineProperty(window, "Worker", { value: undefined }))
  await visit(page, request, { x: 0, z: -3 }, async () => {
    await leave(page)
    await page.evaluate(() => {
      const canvas = HTMLCanvasElement.prototype
      canvas.getContext = new Proxy(canvas.getContext, {
        apply(target, element, args) {
          if (element.matches(".world-view") && args[0].includes("webgl")) return null
          return Reflect.apply(target, element, args)
        },
      })
    })
    const play = page.getByRole("button", { name: "Play", exact: true })
    await play.click()
    await expect(page.getByRole("status")).toContainText("The 3D scene couldn't start")
    await expect(page.locator(".world-loading, .world-view")).toHaveCount(0)
    await expect(play).toBeEnabled()
  })
})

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
    await equip(page, "Sword")
    await world.click()
    await expect.poll(() => effects, { timeout: 5000 }).toEqual(["punch", "cut"])
  })
})

test("R selects heavy weapons and server broadcasts the spin, plunge, fuse and impact", async ({ page, request }) => {
  test.setTimeout(140_000)
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = async () => { throw new DOMException("No gesture", "NotAllowedError") }
  })
  const effects: string[] = []
  page.on("websocket", (socket) => socket.on("framereceived", ({ payload }) => {
    if (!payload.includes("effect")) return
    for (const kind of ["whirl", "plunge", "fuse", "superBomb"])
      if (payload.includes(kind)) effects.push(kind)
  }))
  await visit(page, request, { x: -2, z: -4 }, async () => {
    const world = page.getByLabel("Shared 3D world")
    await expect(page.locator(".weapon-chip")).toContainText("Unarmed")
    for (const key of ["1", "2", "3", "4"]) await page.keyboard.press(key)
    await page.waitForTimeout(200)
    await expect(page.locator(".weapon-chip")).toContainText("Unarmed")
    // Chromium can synthesize a stationary hover as the wheel mounts.
    // A tap at the edge of the viewport must still wait for a selection.
    await page.keyboard.down("r")
    const wheel = page.getByRole("dialog", { name: "Weapon wheel" })
    await wheel.dispatchEvent("pointermove", { pointerType: "mouse", clientX: 0, clientY: 0 })
    await page.keyboard.up("r")
    await expect(wheel).toBeVisible()
    await page.keyboard.press("Escape")
    await equip(page, "Claymore")
    await page.mouse.down()
    await expect.poll(() => effects.filter((k) => k === "whirl").length).toBeGreaterThanOrEqual(2)
    await page.mouse.up()
    await page.waitForTimeout(750)
    await page.keyboard.down("Shift")
    await page.keyboard.down("d")
    await page.waitForTimeout(190)
    await page.keyboard.press("Space")
    await page.mouse.click(520, 335)
    await page.keyboard.up("d")
    await page.keyboard.up("Shift")
    await expect.poll(() => effects.filter((k) => k === "plunge").length).toBeGreaterThanOrEqual(2)
    await equip(page, "Bomb")
    await world.click()
    await expect(page.locator(".bomb-state")).toHaveText("Throwing")
    await expect.poll(() => effects).toContain("fuse")
    await page.mouse.down()
    await expect(page.getByLabel("Bomb supercharged")).toBeVisible()
    await page.mouse.up()
    await expect.poll(() => effects).toContain("superBomb")
    await page.keyboard.press("Backquote")
    await expect(page.getByLabel("Bomb sight")).toBeVisible()
    await equip(page, "Unarmed")
  })
})

test("the island map marks four boss zones and a player can attack the Windmill Ogre", async ({ page, request }) => {
  const { x, z, maxHealth } = bossSpecs.ogre
  await visit(page, request, { x, z: z - 9 }, async () => {
    const hp = page.getByRole("progressbar", { name: "Windmill Ogre health" })
    await expect(hp).toHaveAttribute("max", String(maxHealth))
    await expect(page.locator(".player-names .local")).toBeVisible()
    await page.keyboard.press("v")
    await expect(page.locator(".battle-note")).toContainText("Windmill Ogre zone")
    await equip(page, "AK-47")
    await page.mouse.down()
    await expect.poll(() => hp.evaluate((bar: HTMLProgressElement) => bar.value)).toBeLessThan(maxHealth)
    await page.mouse.up()
    await expect(hp).toHaveAttribute("style", /--previous-fill:/)
    await page.keyboard.press("m")
    const pin = page.getByLabel("Pin an island destination")
    await expect(pin.locator("optgroup[label='World bosses'] option")).toHaveCount(4)
    await pin.selectOption("Maiden of Burnham")
    await page.keyboard.press("m")
    await expect(page.locator(".pinned")).toContainText("Maiden of Burnham")
  })
})

test("two players fight, respawn on a private pin, break it and share standings", async ({ browser, request }) => {
  test.setTimeout(170_000)
  const host = await browser.newPage()
  const guest = await browser.newPage()
  const start = { x: -2, z: 1 }
  const crosshair = host.locator(".aim")
  const hp = (page: Page) => page.getByRole("progressbar", { name: "Your health" })
  const hint = guest.getByRole("button", { name: "Hold to set spawn point" })
  for (const page of [host, guest]) {
    // Both pages share the headless window. Avoid a cursor warp on focus changes.
    await page.addInitScript(() => {
      Element.prototype.requestPointerLock = async () => { throw new DOMException("No gesture", "NotAllowedError") }
    })
  }
  const hasPin = (page: Page) => page.locator("canvas[data-map=island]").evaluate((map: HTMLCanvasElement, data) => {
    const n = map.width / 2
    const x = n + (data.start.x - data.frame.x) * n / data.frame.radius
    const y = n - (data.start.z - data.frame.z) * n / data.frame.radius - 28
    const sample = map.getContext("2d")!.getImageData(x - 3, y - 3, 6, 6).data
    return sample.some((r, i) => i % 4 === 0 && r === 89 && sample[i + 1] === 255 && sample[i + 2] === 225)
  }, { start, frame: islandMap })
  await visit(host, request, { x: -2, z: -3 }, async () => {
    await expect(hp(host)).toHaveAttribute("value", "750")
    await visit(guest, request, start, async () => {
      await expect(hp(guest)).toHaveAttribute("value", "750")
      await expect(host.locator(".player-names .local progress")).toHaveCount(0)
      await expect(host.getByRole("progressbar", { name: "Tala health" })).toHaveAttribute("value", "750")
      await guest.keyboard.down("v")
      await expect(guest.locator(".battle-note")).toContainText("Setting spawn point")
      await expect(hint).toContainText("2000 HP")
      await guest.keyboard.up("v")
      await expect(host.locator(".spawn-hint")).toContainText("Hold to set spawn")
      await guest.keyboard.press("m")
      await host.keyboard.press("m")
      await expect.poll(() => hasPin(guest)).toBeTruthy()
      await expect.poll(() => hasPin(host)).toBeFalsy()
      await host.keyboard.press("m")
      await guest.keyboard.press("m")

      // Observe the other client's nameplate. The server must keep moving
      // Tala while the wheel stays open and snap her back after recall.
      const offset = () => host.getByRole("progressbar", { name: "Tala health" }).evaluate((bar) => {
        const r = bar.getBoundingClientRect()
        return Math.abs(r.x + r.width / 2 - innerWidth / 2)
      })
      await guest.keyboard.press("r")
      const wheel = guest.getByRole("dialog", { name: "Weapon wheel" })
      await expect(wheel).toBeVisible()
      await guest.keyboard.down("d")
      await expect.poll(offset).toBeGreaterThan(80)
      await guest.keyboard.up("d")
      await wheel.getByRole("button", { name: "Sword", exact: true }).click()
      await expect(guest.locator(".weapon-chip")).toContainText("Sword")
      await guest.keyboard.press("b")
      await expect(guest.locator(".recall-meter")).toBeVisible()
      await expect(guest.locator(".battle-note")).toContainText("Returned to your spawn point")
      await expect.poll(offset).toBeLessThan(20)
      await expect(guest.locator(".weapon-chip")).toContainText("Sword")

      // Walk between the shooter and the beacon. After respawn, the beacon
      // shields Tala from any rounds already in flight.
      await guest.keyboard.down("s")
      await guest.waitForTimeout(520)
      await guest.keyboard.up("s")
      await equip(host, "AK-47")
      await expect(crosshair).toHaveAttribute("data-weapon", "3")
      await guest.keyboard.press("b")
      await host.mouse.down()
      await expect(guest.locator(".battle-note")).toContainText("Damage interrupted your teleport")
      await expect.poll(() => hp(guest).evaluate((p: HTMLProgressElement) => p.value)).toBeLessThan(750)
      await expect(hp(guest)).toHaveAttribute("style", /--previous-fill:/)
      await expect(host.getByRole("progressbar", { name: "Tala health" })).toHaveAttribute("style", /--previous-fill:/)
      // The beacon offsets most of the burst. Sustained rifle fire still wins.
      await expect(guest.locator(".heal-label")).toBeVisible()
      await expect(host.getByRole("log")).toContainText("Alon killed Tala", { timeout: 35_000 })
      await host.mouse.up()
      await expect(guest.locator(".battle-note")).toContainText("Respawned at your spawn point")
      await expect(hp(guest)).toHaveAttribute("value", "750")
      await expect(host.locator(".kill-list li").first()).toContainText("Alon")
      await expect(host.locator(".kill-list li").first().locator("strong")).toHaveText("1")

      // A beam goes through a beacon. Check its damage against a fresh
      // health bar before the automatic burst that destroys the beacon.
      await equip(host, "Wand")
      await expect(crosshair).toHaveAttribute("data-weapon", "4")
      await host.mouse.down()
      await expect(host.getByLabel("Channeling wand")).toBeVisible()
      // The beacon heals a beam hit past 500 HP in 360 ms. Watch the
      // victim while the shot fires, before waiting for the shooter's UI.
      await Promise.all([
        expect(host.getByLabel("Wand sight")).toBeVisible(),
        expect
          .poll(() => hp(guest).evaluate((p: HTMLProgressElement) => p.value), { intervals: [50] })
          .toBeLessThan(500),
      ])
      await host.mouse.up()
      await expect(guest.locator(".heal-label")).toBeVisible()
      await expect(hp(guest)).toHaveAttribute("value", "750", { timeout: 4000 })

      // Step clear of the line of fire. On slow renderers the rifle can
      // fire several extra rounds before the destruction notice is drawn.
      await guest.keyboard.down("d")
      await expect.poll(offset).toBeGreaterThan(60)
      await guest.keyboard.up("d")
      await equip(host, "AK-47")
      await expect(crosshair).toHaveAttribute("data-weapon", "3")

      // Other players can attack while an overlay is open. A destruction
      // notice must still be readable after the owner returns to play.
      await guest.keyboard.press("m")
      await expect(guest.getByRole("dialog", { name: "Island map" })).toBeVisible()
      await host.mouse.down()
      await expect(host.locator(".battle-note")).toContainText("Spawn point destroyed")
      await host.mouse.up()
      await expect.poll(() => hasPin(guest)).toBeFalsy()
      // The finished island survey must still show land behind the live
      // markers. An empty atlas could otherwise pass the missing-pin check.
      const land = await guest.locator("canvas[data-map=island]").evaluate((map: HTMLCanvasElement) => {
        const size = map.width / 2
        const { data } = map.getContext("2d")!.getImageData(size / 2, size / 2, size, size)
        let green = 0
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 1] > data[i + 2] + 20 && data[i + 1] > data[i]) green++
        }
        return green / (size * size)
      })
      expect(land).toBeGreaterThan(0.1)
      await expect(host.locator(".battle-note")).toHaveCount(0)
      await guest.keyboard.press("m")
      await expect(guest.locator(".battle-note")).toContainText("destroyed your spawn point")
      await expect(guest.locator(".hurt-flash")).toHaveCount(0)
      await expect(hint).toContainText("Hold to set spawn")

      await guest.keyboard.press("Tab")
      const table = guest.getByRole("dialog", { name: "Leaderboard" })
      await expect(table.getByRole("row")).toHaveCount(3)
      await expect(table.locator("tbody tr.me")).toContainText("Tala")
      await expect(table.locator("tbody tr.me td").last()).toHaveText("1")
      await guest.keyboard.press("Tab")
      await expect(table).toHaveCount(0)
      await guest.keyboard.down("Alt")
      await guest.getByRole("button", { name: "Show all players" }).click()
      await guest.keyboard.up("Alt")
      await expect(table).toBeVisible()
      await table.getByRole("button", { name: "Close leaderboard" }).click()
      await expect(table).toHaveCount(0)
      await leave(guest)
      await play(guest)
      // The default spawn hint can appear before the first player snapshot.
      await expect(guest.locator(".player-names .local")).toHaveText("Tala", { timeout: 45_000 })
      await expect(hint).toContainText("Hold to set spawn")
      await guest.keyboard.press("b")
      await expect(guest.locator(".battle-note")).toContainText("Hold V to set a spawn point first")
    }, "Tala")
  }, "Alon")
})

test("MOA guide follows destinations across floors and restores the rooftop pitch", async ({ page, request }) => {
  const start = { ...atMall(18, 12), floorY: levelY(4) }
  await visit(page, request, start, async (saved) => {
    await expect(page.locator(".location")).toContainText("Mall of Asia")
    await expect(page.locator(".street")).toHaveText("Football Pitch")
    await page.keyboard.press("m")
    const dialog = page.getByRole("dialog", { name: "Island map" })
    await dialog.getByRole("button", { name: "MOA guide" }).click()
    const map = dialog.locator("canvas")
    await expect(map).toHaveAttribute("data-mall-floor", "4")
    const list = dialog.getByLabel("Pin a MOA destination")
    for (const [name, floor] of [["Lower concourse", "0"], ["IMAX", "2"], ["Ice Skating", "3"]]) {
      await list.selectOption(name)
      await expect(map).toHaveAttribute("data-destination", name)
      await expect(map).toHaveAttribute("data-mall-floor", floor)
    }
    await dialog.getByRole("button", { name: "Roof", exact: true }).click()
    await expect(map).toHaveAttribute("data-mall-floor", "7")
    await page.keyboard.press("m")
    await expect(page.locator(".pinned")).toHaveText("Ice Skating")
    await leave(page)
    await expect.poll(async () => (await saved()).floorY).toBeCloseTo(start.floorY)
    await play(page)
    await expect(page.locator(".neighborhood")).toHaveText("MOA Sky")
    await expect(page.locator(".street")).toHaveText("Football Pitch")
  })
})

test("MOA Eye boards a moving cabin and disembarks at the gate", async ({ page, request }) => {
  const { x, z } = rideStations.find((ride) => ride.key === "eye")!
  await visit(page, request, { x, z }, async (saved) => {
    const action = page.locator(".action")
    await expect(action).toHaveText("Ride MOA Eye G")
    await page.keyboard.press("g")
    await expect(action).toHaveText("Leave MOA Eye G")
    await page.keyboard.press("g")
    await expect(action).toHaveText("Ride MOA Eye G")
    await leave(page)
    await expect.poll(async () => {
      const spot = await saved()
      return Math.hypot(spot.x - x, spot.z - z)
    }).toBeLessThan(4)
  })
})

test("a passenger can ride a stopped GT at the mall and take over when the driver exits", async ({
  browser, request,
}) => {
  test.setTimeout(170_000)
  const driver = await browser.newPage(), guest = await browser.newPage()
  const { x, z } = mallBays[0]
  await visit(driver, request, { x: x - 2, z }, async () => {
    await expect(driver.getByRole("button", { name: "Drive", exact: true })).toBeVisible()
    await driver.keyboard.press("f")
    await expect(driver.locator(".occupancy")).toHaveText("Driver · 1/4")
    await visit(guest, request, { x: x + 2, z }, async () => {
      await expect(guest.getByRole("button", { name: "Ride", exact: true })).toBeVisible()
      await guest.keyboard.press("f")
      await expect(guest.locator(".occupancy")).toHaveText("Passenger · 2/4")
      await expect(driver.locator(".occupancy")).toHaveText("Driver · 2/4")
      await expect(guest.locator(".pedals")).toHaveCount(0)
      await driver.keyboard.press("f")
      await expect(guest.locator(".occupancy")).toHaveText("Driver · 1/4")
      await expect(guest.locator(".pedals")).toBeVisible()
      await guest.keyboard.press("f")
      await expect(guest.locator(".dashboard")).toHaveCount(0)
      await expect(driver.locator(".dashboard")).toHaveCount(0)
    }, "Tala")
  }, "Ari")
})

test("Metro Manila preserves the upper market floor and private spawn point across visits", async ({ page, request }) => {
  const start = { x: upperSquare.x, z: upperSquare.z, floorY: upperSquare.y }
  await visit(page, request, start, async (saved) => {
    await expect(page.locator(".location")).toContainText("Metro Manila")
    await expect(page.locator(".neighborhood")).toHaveText(upperSquare.name)
    await expect(page.locator(".street")).toHaveText("Upper walk")
    await page.keyboard.down("v")
    await expect(page.locator(".spawn-hint")).toContainText("2000 HP")
    await page.keyboard.up("v")
    await page.keyboard.press("m")
    const dialog = page.getByRole("dialog", { name: "Island map" })
    const map = dialog.locator("canvas")
    await dialog.getByLabel("Pin an island destination").selectOption("Metro Manila")
    await expect(map).toHaveAttribute("data-destination", "Metro Manila")
    await dialog.getByRole("button", { name: "Metro Manila guide" }).click()
    await expect(map).toHaveAttribute("data-map", "manila")
    const size = (await map.boundingBox())!
    // The upper-left route badge in the six-route key selects the main skyway.
    await map.click({ position: { x: size.width * 0.265, y: size.height * 0.89 } })
    await expect(map).toHaveAttribute("data-destination", "Mabuhay Skyway")
    await dialog.getByLabel("Pin a Metro Manila destination").selectOption("Estero East sewer stairs")
    await page.keyboard.press("m")
    await expect(page.locator(".pinned")).toHaveText("Estero East sewer stairs")
    await leave(page)
    await expect.poll(async () => (await saved()).floorY).toBeCloseTo(upperSquare.y)
    await play(page)
    await expect(page.locator(".neighborhood")).toHaveText(upperSquare.name)
    await expect(page.locator(".street")).toHaveText("Upper walk")
    await expect(page.locator(".spawn-hint")).toContainText("2000 HP")
    await page.keyboard.press("b")
    await expect(page.locator(".battle-note")).toContainText("Returned to your spawn point")
    await expect(page.locator(".street")).toHaveText("Upper walk")
  })
})

test("Metro Manila keeps a runner on Rizal above Mabuhay and restores the same deck", async ({ page, request }) => {
  const junction = central.points[0].z
  const floorY = Math.max(...rizal.points.map((p) => p.y))
  const start = { x: rizal.points[0].x, z: junction - 20, floorY }
  await visit(page, request, start, async (saved) => {
    const deck = page.locator(".neighborhood")
    await expect(deck).toHaveText(rizal.name)
    // Wait for a real autosave beyond the far barrier of the lower deck.
    // This also catches a stop against an invisible wall at the crossing.
    await page.keyboard.down("Shift")
    await page.keyboard.down("w")
    await expect.poll(async () => (await saved()).z, { timeout: 25_000, intervals: [1000, 1500] })
      .toBeGreaterThan(junction + central.width / 2)
    await page.keyboard.up("w")
    await page.keyboard.up("Shift")
    await expect(deck).toHaveText(rizal.name)
    await leave(page)
    await expect.poll(async () => (await saved()).floorY).toBeCloseTo(floorY)
    await play(page)
    await expect(deck).toHaveText(rizal.name)
    await expect(page.locator(".street")).toHaveText("Skyway · 56 m up")
  })
})

test("Metro Manila condo stairs lead to a roof terrace that survives rejoining", async ({ page, request }) => {
  const b = manilaLots.find((lot) => lot.use === "condo" && lot.cos > 0.99999 && lot.height > 50)!
  const p = residence(b)
  const floorY = b.y + (p.levels.at(-2)! + b.height) / 2
  const start = { ...worldPoint(b, p.down, p.turn + 0.62), floorY }
  await visit(page, request, start, async (saved) => {
    await expect(page.locator(".neighborhood")).toHaveText(residenceName(b))
    const level = page.locator(".street")
    await expect(level).toHaveText(residenceFloor(b, floorY))
    // This straight stair returns towards the street. Hold through the
    // turn onto the gallery and stop against the parapet without jumping.
    await page.keyboard.down("s")
    await expect(level).toHaveText("Roof terrace")
    await page.waitForTimeout(800)
    await page.keyboard.up("s")
    await leave(page)
    await expect.poll(async () => (await saved()).floorY).toBeCloseTo(b.y + b.height)
    const restored = await saved()
    expect(lotDistance(b, restored.x, restored.z)).toBeLessThan(-0.2)
    await play(page)
    await expect(page.locator(".neighborhood")).toHaveText(residenceName(b))
    await expect(level).toHaveText("Roof terrace")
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
    await page.keyboard.press("g")
    await expect(page.getByLabel("Elevator floor")).toBeVisible()
    await expect(action).toHaveText(/Ride to the lobby/, { timeout: 60_000 })
    await expect(page.locator(".street")).toHaveText(/Sky deck/)
    await leave(page)
    await expect.poll(async () => (await saved()).floorY).toBeCloseTo(skyDeck.y)
    await play(page)
    await expect(page.locator(".street")).toHaveText(/Sky deck/)
    await page.keyboard.press("g")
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
  // Three fresh scenes plus the animated roster on software WebGL.
  test.setTimeout(150_000)
  await visit(page, request, { x: 0, z: -3 }, async () => {
    const dialog = page.getByRole("dialog", { name: "Choose your character" })
    const shabu = dialog.getByRole("button", { name: "Shabu" })
    const camie = dialog.getByRole("button", { name: "Camie" })
    const quinch = dialog.getByRole("button", { name: "Quinch" })
    const deniel = dialog.getByRole("button", { name: "Deniel" })
    const current = page.locator(".character-key")
    await expect(current).toContainText("Shabu")
    await equip(page, "Bow")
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
    await page.keyboard.press("r")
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
    await page.keyboard.press("ArrowRight")
    await expect(quinch).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(current).toContainText("Quinch")
    await page.keyboard.press("k")
    await expect(quinch).toHaveAttribute("aria-pressed", "true")
    await deniel.click()
    await expect(current).toContainText("Deniel")
    await leave(page)
    await play(page)
    await expect(current).toContainText("Deniel")
    await page.keyboard.press("k")
    await expect(deniel).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(shabu).toBeFocused()
    await page.keyboard.press("m")
    await expect(page.getByRole("dialog", { name: "Island map" })).toBeVisible()
    await page.keyboard.press("k")
    await shabu.click()
    await expect(current).toContainText("Shabu")
    await leave(page)
  })
})

test("K previews and remembers skins independently for Shabu and Camie", async ({ page, request }) => {
  test.setTimeout(150_000)
  await visit(page, request, { x: 0, z: -3 }, async () => {
    const dialog = page.getByRole("dialog", { name: "Choose your character" })
    const shabu = dialog.getByRole("button", { name: "Shabu", exact: true })
    const camie = dialog.getByRole("button", { name: "Camie", exact: true })
    const covenant = dialog.getByRole("radio", { name: "Broken Covenant Shabu" })
    const pool = dialog.getByRole("radio", { name: "Pool Party Camie" })
    const current = page.locator(".character-key")
    await page.keyboard.press("k")
    await expect(dialog.getByRole("radio", { name: "Default Shabu" })).toBeChecked()
    await page.keyboard.press("ArrowDown")
    await expect(covenant).toBeChecked()
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await page.keyboard.press("k")
    await expect(covenant).not.toBeChecked()
    await covenant.check()
    await shabu.click()
    await expect(current).toHaveAttribute("title", "Broken Covenant Shabu")
    await page.keyboard.press("k")
    await pool.check()
    await camie.click()
    await expect(current).toHaveAttribute("title", "Pool Party Camie")
    await leave(page)
    await play(page)
    await expect(current).toHaveAttribute("title", "Pool Party Camie")
    await page.keyboard.press("k")
    await expect(pool).toBeChecked()
    await expect(covenant).toBeChecked()
    await shabu.click()
    await expect(current).toHaveAttribute("title", "Broken Covenant Shabu")
    await page.keyboard.press("k")
    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("Enter")
    await expect(current).toHaveAttribute("title", "Shabu")
    await leave(page)
  })
})

test("a swimmer can pin a volcano and resume inside Taal's elevated crater lake", async ({ page, request }) => {
  const start = { x: crater.x, z: crater.z }
  await visit(page, request, start, async (saved) => {
    await expect(page.locator(".location")).toContainText("Lalawigan")
    await expect(page.locator(".neighborhood")).toHaveText("Taal")
    await expect(page.locator(".street")).toHaveText("Crater lake")
    await page.keyboard.press("m")
    const map = page.getByRole("dialog", { name: "Island map" })
    const canvas = map.getByLabel("Whole island, players and landmarks")
    await expect(canvas).toBeVisible()
    const box = (await canvas.boundingBox())!
    await canvas.click({
      position: {
        x: box.width * (0.5 + (mayon.x - islandMap.x) / (2 * islandMap.radius)),
        y: box.height * (0.5 - (mayon.z - islandMap.z) / (2 * islandMap.radius)),
      },
    })
    const pin = map.getByLabel("Pin an island destination")
    await expect(pin).toHaveValue("Mayon")
    await pin.selectOption("BGC Beach Park")
    await expect(canvas).toHaveAttribute("data-destination", "BGC Beach Park")
    await page.mouse.move(0, 0)
    await page.keyboard.press("m")
    await expect(page.locator(".pinned")).toHaveText("BGC Beach Park")
    await page.keyboard.down("w")
    await page.waitForTimeout(1500)
    await page.keyboard.up("w")
    await leave(page)
    await expect.poll(async () => (await saved()).z).toBeGreaterThan(start.z + 1)
    await play(page)
    await expect(page.locator(".street")).toHaveText("Crater lake")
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
  // Two simultaneous renderers, chat, map, combat, sign-out and a fresh login.
  test.setTimeout(210_000)
  const { db, headers, url } = await localBackend(request)

  const password = randomUUID()
  const errors: string[] = []
  const created: string[] = []
  async function register(page: Page, name: string) {
    page.on("pageerror", (error) => errors.push(error.stack || error.message))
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
    await expectWorld(page)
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
    const chat = first.getByRole("log", { name: "World messages" })
    await expect(chat).toContainText("Birch joined")
    await expect(first.locator(".player-names .local")).toHaveText("Fern")
    await expect(first.locator(".player-names .local")).toBeVisible()
    await expect(first.locator(".player-names span")).toHaveCount(2)
    await first.keyboard.press("Enter")
    const composer = first.getByLabel("Message everyone")
    await expect(composer).toBeFocused()
    await first.keyboard.type("Meet at camp! K M F W 1 2 <hello>")
    await first.keyboard.press("Enter")
    await expect(composer).toHaveCount(0)
    await expect(second.getByRole("log")).toContainText("Fern Meet at camp! K M F W 1 2 <hello>")
    await expect(first.getByRole("dialog")).toHaveCount(0)
    await expect(first.getByLabel("Bow sight")).toHaveCount(0)
    for (let i = 1; i <= 3; i++) {
      await second.keyboard.press("Enter")
      await second.getByLabel("Message everyone").fill("Take the scenic route past the lake. ".repeat(4) + "Lap " + i)
      await second.keyboard.press("Enter")
    }
    await expect(chat).toContainText("Lap 3")
    await first.keyboard.down("Alt")
    await expect(first.locator(".world-view")).not.toHaveCSS("cursor", "none")
    await expect(chat).toHaveCSS("overflow-y", "auto")
    const scrollTop = () => chat.evaluate((feed) => feed.scrollTop)
    await expect.poll(scrollTop).toBeGreaterThan(0)
    await chat.hover()
    await first.mouse.wheel(0, -800)
    await expect.poll(scrollTop).toBe(0)
    await first.getByRole("button", { name: "Open chat" }).click()
    await first.keyboard.up("Alt")
    await expect(composer).toBeFocused()
    await composer.fill("unsent")
    await first.keyboard.press("Escape")
    await expect(composer).toHaveCount(0)
    await expect(chat).not.toContainText("unsent")
    await expect(first.locator(".world-view")).toHaveCSS("cursor", "none")
    await expect.poll(scrollTop).toBeGreaterThan(0)
    await expect(first.getByRole("dialog")).toHaveCount(0)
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
    await first.keyboard.press("g")
    await expect(second.locator(".action")).not.toHaveText(previous)
    await second.keyboard.press("g")
    await expect(fire).toHaveText(previous)

    // The bow stays on the crosshair through backing up, strafing and low stances.
    await equip(first, "Bow")
    const sight = first.getByLabel("Bow sight")
    async function expectCentered() {
      await expect(sight).toBeVisible()
      const offset = await sight.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return Math.hypot(r.x + r.width / 2 - innerWidth / 2, r.y + r.height / 2 - innerHeight / 2)
      })
      expect(offset).toBeLessThan(0.5)
    }
    await expectCentered()
    await first.keyboard.press("c")
    await first.keyboard.down("s")
    await expect(fire).toBeHidden()
    await expectCentered()
    await first.keyboard.up("s")
    await first.keyboard.press("z")
    await first.keyboard.down("a")
    await expectCentered()
    await first.waitForTimeout(200)
    await first.keyboard.up("a")
    await expectCentered()
    await first.keyboard.press("z")
    await equip(first, "Unarmed")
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
    await expect(second.getByRole("log")).toContainText("Fern left")
    await first.getByRole("button", { name: "Sign out" }).click()
    await first.getByLabel("Email address").fill(email)
    await first.getByPlaceholder("Enter your password").fill(password)
    await first.getByRole("button", { name: "Play", exact: true }).click()
    await expectWorld(first)
    await expect(first.getByText("2 online")).toBeVisible()
    await expect(fire).toBeHidden()
    await expect(first.getByRole("alert")).toHaveCount(0)
    await expect(second.getByRole("alert")).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await cleanupVisitors({ db, headers, url }, created, [first, second])
  }
})

test("a second thumb can change weapon and recall without releasing Sprint", async ({ browser, request }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  const session = await page.context().newCDPSession(page)
  const finger = async (name: string, id: number) => {
    const button = page.getByRole("button", { name, exact: true })
    await expect(button).toBeVisible()
    const rect = (await button.boundingBox())!
    return { id, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
  }
  const touch = (type: "touchStart" | "touchEnd", ...touchPoints: Awaited<ReturnType<typeof finger>>[]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints })
  let moves = 0
  page.on("websocket", (socket) => socket.on("framesent", ({ payload }) => {
    if (payload.includes("input") && payload.includes("move")) moves++
  }))
  const start = { x: -2, z: 1 }
  await visit(page, request, start, async (saved) => {
    await expect(page.locator(".player-names .local")).toBeVisible()
    await page.getByRole("button", { name: "Runes", exact: true }).tap()
    const runes = page.getByRole("dialog", { name: "Runes" })
    await runes.getByRole("button", { name: /Arcane mini rune/ }).tap()
    await runes.getByRole("button", { name: "Apply runes" }).tap()
    await expect(page.getByRole("progressbar", { name: "Your shield" })).toHaveAttribute("value", "350")
    await touch("touchStart", await finger("Hold to set spawn point", 1))
    await expect(page.locator(".spawn-hint")).toContainText("2000 HP")
    await touch("touchEnd")
    const sprint = await finger("Sprint forward", 1)
    const tap = async (name: string) => {
      const second = await finger(name, 2)
      await touch("touchStart", sprint, second)
      await touch("touchEnd", second)
    }
    await touch("touchStart", sprint)
    await tap("Weapon wheel")
    await expect(page.getByRole("dialog", { name: "Weapon wheel" })).toBeVisible()
    const opened = moves
    await expect.poll(() => moves - opened).toBeGreaterThan(4)
    await tap("Claymore")
    await expect(page.locator(".weapon-chip")).toContainText("Claymore")
    await tap("Teleport to spawn point")
    await expect(page.locator(".battle-note")).toContainText("Returned to your spawn point")
    await touch("touchEnd")
    await leave(page)
    await expect.poll(async () => (await saved()).z).toBeCloseTo(start.z)
  })
})

test("touch combat lets a swimmer dive and pick a weapon on Burnham Lake", async ({ browser, request }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 840, height: 500 } })
  const stances: string[] = []
  page.on("websocket", (socket) => socket.on("framesent", ({ payload }) => {
    if (!payload.includes("input") || !payload.includes("move")) return
    for (const stance of ["crawl", "stand"]) if (payload.includes(stance)) stances.push(stance)
  }))
  const { x, z } = bossSpecs.maiden
  await visit(page, request, { x, z: z - 30 }, async () => {
    await expect(page.getByRole("progressbar", { name: "Maiden of Burnham health" })).toBeVisible()
    await expect(page.locator(".player-names .local")).toBeVisible()
    await page.getByRole("button", { name: "Dive", exact: true }).tap()
    await expect.poll(() => stances.slice(-2)).toEqual(["crawl", "stand"])
    await page.getByRole("button", { name: "Weapon wheel" }).tap()
    const wheel = page.getByRole("dialog", { name: "Weapon wheel" })
    await wheel.getByRole("button", { name: "Bomb", exact: true }).tap()
    await expect(page.getByLabel("Bomb sight")).toBeVisible()
  })
})
