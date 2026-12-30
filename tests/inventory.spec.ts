import { expect, test, type Page } from "@playwright/test"
import { readPreferences } from "../server/preferences.js"
import { newInventory } from "../shared/economy.js"
import { orbitRadius } from "../shared/preferences.js"
import { leave, visit } from "./visitors.js"

const start = { x: -2, z: -3 }
const tabs = ["Inventory", "Character", "Runes", "Weapon wheel", "Map"]
const regions = ["Baguio", "Bonifacio Global City", "Metro Manila", "Palawan", "Pantalan", "Province", "Smokey Mountain"]
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true })
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })

async function checkFrame(page: Page) {
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeInViewport({ ratio: 1 })
  await dialog.evaluate(async (panel) => { await Promise.all(panel.getAnimations().map((a) => a.finished)) })
  const frame = await dialog.boundingBox()
  for (const name of tabs) {
    await tab(page, name).click()
    await expect(page.getByRole("tabpanel", { name })).toBeVisible()
    await expect(tab(page, name)).toHaveAttribute("aria-selected", "true")
    expect(await dialog.boundingBox()).toEqual(frame)
    expect(await page.getByRole("tabpanel", { name }).evaluate((panel) =>
      panel.scrollWidth <= panel.clientWidth + 1 && panel.scrollHeight <= panel.clientHeight + 1
    ), name + " stays within the inventory frame").toBe(true)
  }
}

test("one inventory frame keeps drafts across tabs and discards them on close", async ({ page, request }) => {
  await visit(page, request, start, async () => {
    await page.keyboard.press("i")
    const slots = page.getByRole("list", { name: "Item slots" })
    await expect(slots.getByRole("listitem")).toHaveCount(36)
    await expect(slots).toHaveText("")
    await checkFrame(page)
    await page.keyboard.press("i")
    await expect(tab(page, "Inventory")).toBeFocused()
    await page.keyboard.press("m")
    await expect(tab(page, "Map")).toBeFocused()
    await tab(page, "Map").press("Home")
    await expect(tab(page, "Inventory")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(tab(page, "Character")).toBeFocused()
    const skin = page.getByRole("radio", { name: "Pool Party Camie" })
    await skin.check()
    await tab(page, "Runes").click()
    const mini = page.getByRole("button", { name: /Behemoth mini rune/ })
    await mini.click()
    await expect(tab(page, "Runes")).toHaveAccessibleDescription("Unapplied changes")
    await tab(page, "Character").click()
    await expect(skin).toBeChecked()
    await page.keyboard.press("e")
    await expect(mini).toHaveAttribute("aria-pressed", "true")
    await page.keyboard.press("Escape")
    await page.keyboard.press("k")
    await expect(skin).not.toBeChecked()
    await page.keyboard.press("e")
    await expect(mini).toHaveAttribute("aria-pressed", "false")
    await page.keyboard.press("r")
    await expect(tab(page, "Weapon wheel")).toHaveAttribute("aria-selected", "true")
    await button(page, "Unarmed").focus()
    await button(page, "Bow").hover()
    await expect(button(page, "Bow")).toHaveAttribute("aria-pressed", "true")
    await page.keyboard.press("ArrowLeft")
    await expect(button(page, "Unarmed")).toHaveAttribute("aria-pressed", "true")
    await button(page, "Bow").focus()
    await page.keyboard.press("ArrowRight")
    await expect(button(page, "Sword")).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByText("Sword equipped")).toBeVisible()
    await expect(page.locator(".weapon-chip")).toContainText("Sword")
    await page.keyboard.press("r")
    await expect(page.getByRole("dialog", { name: "Weapon wheel" })).toBeVisible()
    await expect(page.getByRole("tablist")).toHaveCount(0)
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.locator(".weapon-chip")).toContainText("Sword")
  })
})

test("gear stays permanent while the hotbar swaps, clears and saves shortcuts", async ({ page, request }) => {
  const inventory = {
    ...newInventory(),
    coins: 1350,
    stacks: [
      { item: "raw:marlin", count: 64 },
      { item: "raw:marlin", count: 1 },
      { item: "cooked:carp", count: 3 },
    ],
    discovered: ["carp", "marlin"],
  }
  const initial = { ...start, preferences: readPreferences({ inventory }) }
  await visit(page, request, initial, async (saved) => {
    // Refuse extra 3D contexts after the world has loaded, as on low-memory phones.
    await page.evaluate(() => {
      const canvas = HTMLCanvasElement.prototype
      canvas.getContext = new Proxy(canvas.getContext, {
        apply(getContext, target, args) {
          if (args[0].includes("webgl")) return null
          return Reflect.apply(getContext, target, args)
        },
      })
    })
    await page.keyboard.press("i")
    const home = page.getByRole("dialog", { name: "Inventory" })
    await expect(home.locator(".inventory-portrait > .pixel-icon")).toBeVisible()
    await tab(page, "Character").click()
    await expect(button(page, "Rotate")).toBeHidden()
    await expect(button(page, "Camie")).toBeEnabled()
    await tab(page, "Inventory").click()
    const pack = home.getByRole("list", { name: "Item slots" })
    await expect(home.locator(".wallet")).toHaveText("1,350")
    await expect(tab(page, "Consumables")).toHaveAttribute("aria-selected", "true")
    await expect(pack.getByRole("button")).toHaveCount(3)
    await button(page, "Raw Blue marlin, 64").click()
    await page.keyboard.press("5")
    await expect(button(page, "Slot 5, Raw Blue marlin, 65 in pack")).toContainText("64+")
    await button(page, "Cooked Common carp, 3").click()
    await button(page, "Slot 6, Empty").click()
    await expect(button(page, "Slot 6, Cooked Common carp, 3 in pack")).toBeVisible()
    await tab(page, "Permanent").click()
    await expect(pack.getByRole("button")).toHaveCount(8)
    await button(page, "Fishing Rod").click()
    await button(page, "Slot 2, Sword").click()
    await expect(button(page, "Slot 1, Sword")).toBeVisible()
    await button(page, "Clear 2").click()
    await expect(button(page, "Slot 2, Empty")).toBeVisible()
    await expect(button(page, "Fishing Rod")).toBeVisible()
    await page.keyboard.press("3")
    await expect(button(page, "Slot 3, Fishing Rod")).toBeVisible()
    await button(page, "Fish encyclopedia").click()
    const journal = page.getByRole("region", { name: "Fish encyclopedia" })
    await expect(journal.getByRole("button", { name: /^Locked fish/ })).toHaveCount(28)
    await expect(journal.getByText("Deep ocean")).toBeVisible()
    await expect(journal.getByText(/Breaker/)).toBeVisible()
    await expect(journal.getByText("Burnham Lake")).toHaveCount(0)
    await button(page, "Common carp 01").click()
    await expect(journal.getByText("Burnham Lake")).toBeVisible()
    await page.keyboard.press("Escape")
    await page.keyboard.press("5")
    await expect(page.locator(".action-cue")).toContainText("Raw Blue marlin")
    await page.keyboard.press("1")
    await expect(page.locator(".weapon-chip")).toContainText("Sword")
    await leave(page)
    await expect.poll(async () => (await saved()).preferences).toMatchObject({
      inventory: { ...inventory, slots: ["weapon:2", "", "rod", "weapon:0", "raw:marlin", "cooked:carp"] },
    })
  })
})

test("late room updates refresh untouched choices without overwriting a new draft", async ({ page, request }) => {
  // Keep the outgoing selection live while delaying the next server patch
  // until the user has opened Inventory again.
  const pending: (() => void)[] = []
  let paused = false
  function resume() {
    paused = false
    for (const send of pending.splice(0)) send()
  }
  await page.routeWebSocket((url) => url.pathname !== "/", (client) => {
    client.connectToServer().onMessage((frame) => {
      if (paused) pending.push(() => client.send(frame))
      else client.send(frame)
    })
  })
  await visit(page, request, start, async () => {
    await page.keyboard.press("k")
    const camie = page.getByRole("radio", { name: "Pool Party Camie" })
    const shabu = page.getByRole("radio", { name: "Broken Covenant Shabu" })
    await camie.check()
    paused = true
    await button(page, "Camie").click()
    await page.keyboard.press("k")
    await expect(camie).not.toBeChecked()
    await shabu.check()
    resume()
    await expect(camie).toBeChecked()
    await expect(shabu).toBeChecked()
    await expect(tab(page, "Character")).toHaveAccessibleDescription("Unapplied changes")

    await page.keyboard.press("e")
    const mini = page.getByRole("button", { name: /Arcane mini rune/ })
    await mini.click()
    paused = true
    await button(page, "Apply runes").click()
    await page.keyboard.press("e")
    await expect(mini).toHaveAttribute("aria-pressed", "false")
    resume()
    await expect(mini).toHaveAttribute("aria-pressed", "true")
    await expect(button(page, "Apply runes")).toBeDisabled()
    await expect(tab(page, "Runes")).not.toHaveAttribute("data-changed", "true")
  })
})

test("island overview, zoom, drag, keyboard and tab changes preserve a private pin", async ({ page, request }) => {
  await visit(page, request, start, async () => {
    await page.keyboard.press("m")
    const surface = page.locator(".chart-surface")
    const canvas = surface.locator("canvas")
    const zoom = async () => Number(await canvas.getAttribute("data-zoom"))
    const centerX = async () => Number(await canvas.getAttribute("data-center-x"))
    await expect(surface.getByRole("button")).toHaveCount(regions.length)
    const names = await surface.getByRole("button").evaluateAll((buttons) =>
      buttons.map((b) => b.getAttribute("aria-label")?.replace(/^Zoom to /, "")).sort())
    expect(names).toEqual(regions)
    await button(page, "Zoom to Pantalan").press("Enter")
    await expect(surface).toBeFocused()
    await expect(button(page, "Pin Pantalan Pier")).toBeVisible()
    await page.keyboard.press("Home")
    await expect(canvas).toHaveAttribute("data-zoom", "1")
    await button(page, "Zoom to Pantalan").click()
    await button(page, "Pin Sea Arch").click()
    const destination = page.getByRole("combobox", { name: "Pin an island destination" })
    await expect(destination).toHaveValue("Sea Arch")
    const box = (await surface.boundingBox())!
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    const initial = await zoom()
    await page.mouse.wheel(0, -180)
    await expect.poll(zoom).toBeGreaterThan(initial)
    const before = await centerX()
    await page.mouse.down()
    await page.mouse.move(x + 115, y - 52, { steps: 6 })
    await page.mouse.up()
    await expect.poll(centerX).toBeLessThan(before)
    const moved = [await centerX(), await zoom()]
    await tab(page, "Inventory").click()
    await tab(page, "Map").click()
    await expect(canvas).toBeVisible()
    expect([await centerX(), await zoom()]).toEqual(moved)
    await surface.press("Home")
    await expect(canvas).toHaveAttribute("data-zoom", "1")
    await expect(destination).toHaveValue("Sea Arch")
    await surface.press("=")
    await expect.poll(zoom).toBeGreaterThan(1)
    const center = await centerX()
    await surface.press("ArrowRight")
    await expect.poll(centerX).toBeGreaterThan(center)
    await surface.press("Home")
    await page.mouse.dblclick(box.x + 40, box.y + 40)
    await expect.poll(zoom).toBeGreaterThan(1)
    await destination.press("i")
    await expect(tab(page, "Map")).toHaveAttribute("aria-selected", "true")
    await page.keyboard.press("Escape")
    await page.keyboard.press("m")
    await expect(canvas).toHaveAttribute("data-zoom", "1")
  })
})

test("the map can redraw the island when both generated images are unavailable", async ({ page, request }) => {
  const missing = new Set<string>()
  await page.route(/\/(overview|island)\.generated[^/]*\.webp/, async (route) => {
    missing.add(new URL(route.request().url()).pathname)
    await route.abort()
  })
  await visit(page, request, start, async () => {
    await page.keyboard.press("m")
    const chart = page.locator('canvas[data-map="island"]')
    await expect(chart).toHaveAttribute("aria-busy", "false")
    expect(missing.size).toBe(2)
    // A blank ocean, grid or player marker cannot fill this stretch of land.
    const land = await chart.evaluate((c: HTMLCanvasElement) => {
      const data = c.getContext("2d")!.getImageData(c.width / 2 - 60, c.height / 2 - 60, 120, 120).data
      let pixels = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] > 80 && data[i + 1] > 90) pixels++
      return pixels
    })
    expect(land).toBeGreaterThan(2500)
  })
})

test("touch HUD reaches inventory and supports map pinch in both orientations", async ({ browser, request }) => {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
  await visit(page, request, start, async () => {
    const session = await page.context().newCDPSession(page)
    for (const [width, height] of [[390, 844], [844, 390]]) {
      await page.setViewportSize({ width, height })
      const hotbar = page.getByRole("group", { name: "Hotbar" })
      await expect(hotbar.getByRole("button")).toHaveCount(6)
      await expect(hotbar).toBeInViewport({ ratio: 1 })
      const pad = (await page.locator(".pad").boundingBox())!
      const wallet = (await page.locator(".traveler-balance").boundingBox())!
      if (height > width) expect(wallet.y).toBeGreaterThanOrEqual(pad.y + pad.height)
      else expect(wallet.x).toBeGreaterThanOrEqual(pad.x + pad.width)
      await button(page, "Open inventory").tap()
      await checkFrame(page)
      await button(page, "Close map").tap()
      await button(page, "Open map").tap()
      const canvas = page.locator('canvas[data-map="island"]')
      await expect(canvas).toHaveAttribute("data-zoom", "1")
      const rect = (await canvas.boundingBox())!
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
      const fingers = (d: number) => [{ id: 1, x: x - d, y }, { id: 2, x: x + d, y }]
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(24) })
      for (const d of [34, 48, 68, 84]) {
        await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(d) })
      }
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
      await expect.poll(async () => Number(await canvas.getAttribute("data-zoom"))).toBeGreaterThan(2)
      await expect(canvas).toHaveAttribute("data-destination", "")
      await button(page, "Close map").tap()
      await button(page, "Open game menu").tap()
      await button(page, "Inventory").tap()
      await expect(tab(page, "Inventory")).toHaveAttribute("aria-selected", "true")
      await button(page, "Close inventory").tap()
    }
  })
})

test("a fresh browser restores equipment, controls, audio and pin from the account", async ({ page, browser, request }) => {
  test.setTimeout(180_000)
  await visit(page, request, start, async (saved, signInOn) => {
    await page.mouse.move(550, 350)
    await page.mouse.wheel(0, -120)
    await page.keyboard.press("k")
    await page.getByRole("radio", { name: "Pool Party Camie" }).check()
    await button(page, "Camie").click()
    await expect(page.locator(".character-key")).toHaveAttribute("title", "Pool Party Camie")
    await page.keyboard.press("e")
    for (const name of [/Sharpshooter mini rune/, /Sharpshooter super rune/, /Brute mini rune/, /Apply runes/]) {
      await page.getByRole("dialog").getByRole("button", { name }).click()
    }
    await expect(page.getByText("Dash ready")).toBeVisible()
    await page.keyboard.press("i")
    await tab(page, "Weapon wheel").click()
    await button(page, "Sniper").click()
    await expect(page.locator(".weapon-chip")).toContainText("Sniper")
    await page.mouse.click(550, 350, { button: "right" })
    await expect(page.getByRole("img", { name: "Sniper scope 2×" })).toBeVisible()
    await page.mouse.wheel(0, -120)
    await expect(page.getByRole("img", { name: "Sniper scope 4×" })).toBeVisible()
    await page.mouse.click(550, 350, { button: "right" })
    await page.keyboard.press("m")
    await page.getByLabel("Pin an island destination").selectOption("Mayon")
    await page.keyboard.press("Escape")
    await page.keyboard.press("Escape")
    await button(page, "Game audio").click()
    await page.getByRole("slider", { name: "Music" }).press("End")
    await button(page, "Mute game").click()
    await button(page, "Back to menu").click()
    await button(page, "Leave world").click()
    await expect(button(page, "Play")).toBeVisible()
    await expect.poll(async () => (await saved()).preferences).toMatchObject({
      character: "Camie", skins: { Camie: "Pool Party" }, weapon: 3,
      runes: { mini: "sharpshooter", superRune: "sharpshooter", extra: "brute" },
      mix: { music: 100, muted: true }, magnification: 4, destination: "Mayon",
    })
    const radius = ((await saved()).preferences as { cameraRadius: number }).cameraRadius
    expect(radius).toBeGreaterThanOrEqual(orbitRadius.min)
    expect(radius).toBeLessThan(orbitRadius.default)

    // No cookies, localStorage or sessionStorage from the first browser.
    const fresh = await browser.newPage()
    await signInOn(fresh)
    await expect(fresh.locator(".character-key")).toHaveAttribute("title", "Pool Party Camie")
    await expect(fresh.locator(".weapon-chip")).toContainText("Sniper")
    await expect(fresh.locator(".pinned")).toHaveText("Mayon")
    await expect(fresh.getByText("Dash ready")).toBeVisible()
    await expect(button(fresh, "Unmute microphone")).toBeVisible()
    await fresh.mouse.click(550, 350, { button: "right" })
    await expect(fresh.getByRole("img", { name: "Sniper scope 4×" })).toBeVisible()
    await fresh.keyboard.press("m")
    await button(fresh, "Clear pin").click()
    await fresh.keyboard.press("Escape")
    await fresh.keyboard.press("Escape")
    await button(fresh, "Game audio").click()
    await expect(button(fresh, "Unmute game")).toBeVisible()
    await expect(fresh.getByRole("slider", { name: "Music" })).toHaveValue("100")
    await fresh.keyboard.press("Escape")
    await leave(fresh)
    await expect.poll(async () => (await saved()).preferences).toMatchObject({ destination: "", cameraRadius: radius })
  })
})
