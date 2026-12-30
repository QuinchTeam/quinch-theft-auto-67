import { expect, test, type Page } from "@playwright/test"
import { readPreferences } from "../server/preferences.js"
import { newInventory, type Inventory } from "../shared/economy.js"
import { fishById } from "../shared/fish.js"
import { inland } from "../shared/geography.js"
import { stationApproach, stations } from "../shared/stations.js"
import { leave, play, visit } from "./visitors.js"

function startAt(id: string, inventory: Inventory) {
  const station = stations.find((s) => s.id === id)!
  const { x, y, z } = stationApproach(station)
  return { x, z, floorY: y, preferences: readPreferences({ inventory }) }
}

async function picture(page: Page, name: string) {
  await page.screenshot({ path: test.info().outputPath(name + ".png") })
}

test("the rod catches a fish from shore and the discovery outlives the last bite", async ({ page, request }) => {
  test.setTimeout(150_000)
  await visit(page, request, { x: 0, z: inland(0, 1) - 2 }, async (saved) => {
    const bar = page.getByRole("group", { name: "Hotbar", exact: true })
    await expect(bar.getByRole("button")).toHaveCount(6)
    await page.keyboard.press("i")
    await page.getByRole("button", { name: "Fish encyclopedia" }).click()
    const book = page.getByRole("region", { name: "Fish encyclopedia" })
    await expect(book.getByRole("button", { name: /^Locked fish/ })).toHaveCount(30)
    await expect(book.getByText("Mainland shore")).toHaveCount(0)
    await page.keyboard.press("Escape")
    await page.keyboard.press("1")
    await expect(bar.getByRole("button", { name: /Slot 1, Fishing Rod/ })).toHaveAttribute("aria-pressed", "true")
    await page.mouse.click(550, 360)
    await expect(page.locator(".action-cue")).toHaveAttribute("data-phase", "fishing")
    await expect(page.locator(".action-cue")).toContainText("Bubbles", { timeout: 13_000 })
    await picture(page, "cast")
    await page.locator('.action-cue[data-phase="bite"]').waitFor({ state: "visible", timeout: 15_000 })
    await page.mouse.click(550, 360)
    await expect(page.locator(".catch-note")).toContainText("New discovery")
    await expect(bar.getByRole("button", { name: /Slot 5, Raw .*1 in pack/ })).toBeVisible()
    await picture(page, "discovery")
    await page.keyboard.press("i")
    await page.getByRole("button", { name: "Fish encyclopedia" }).click()
    await expect(book.getByText("Mainland shore")).toBeVisible()
    await expect(book.getByRole("button", { name: /^Locked fish/ })).toHaveCount(29)
    await picture(page, "journal")
    // Reading the journal shouldn't use up the 4.5 second discovery notice.
    await page.waitForTimeout(4600)
    await page.keyboard.press("Escape")
    await expect(page.locator(".catch-note")).toContainText("New discovery")
    await page.keyboard.press("5")
    await expect(page.locator(".weapon-chip")).toContainText("Fish")
    await page.mouse.down()
    await expect(page.locator(".action-cue")).toHaveAttribute("data-phase", "eating")
    await expect(page.locator(".weapon-chip")).toContainText("Unarmed")
    await page.mouse.up()
    await expect(bar.getByRole("button", { name: "Slot 5, Empty" })).toBeDisabled()
    await leave(page)
    await expect.poll(async () => (await saved()).preferences).toMatchObject({
      inventory: { coins: 0, stacks: [], discovered: [expect.any(String)] },
    })
    await play(page)
    await page.keyboard.press("i")
    await page.getByRole("button", { name: "Fish encyclopedia" }).click()
    await expect(book.getByText("Mainland shore")).toBeVisible()
  })
})

test("a campfire cooks a legendary and eating it grants the timed power", async ({ page, request }) => {
  const inventory = {
    ...newInventory(), discovered: ["carp", "marlin"],
    stacks: [{ item: "raw:carp", count: 1 }, { item: "raw:marlin", count: 1 }],
    slots: ["raw:marlin", "rod", "weapon:3", "weapon:0", "", ""],
  }
  const fire = stations.find((s) => s.kind === "fire" && s.name.startsWith("Lily Pond"))!
  await visit(page, request, startAt(fire.id, inventory), async () => {
    await expect(page.locator(".station-prompt")).toContainText(fire.name)
    await picture(page, "fire")
    await page.keyboard.press("h")
    const dialog = page.getByRole("dialog", { name: fire.name })
    await dialog.getByRole("button", { name: /Blue marlin/ }).click()
    await dialog.getByRole("button", { name: /Cook one/ }).click()
    await expect(dialog.getByRole("progressbar", { name: "Cooking" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.locator(".action-cue")).toContainText("Cooking")
    await page.keyboard.press("h")
    await expect(dialog.getByRole("heading", { name: "Blue marlin" })).toBeVisible()
    await expect(dialog.getByRole("progressbar", { name: "Cooking" })).toBeVisible()
    await picture(page, "cooking")
    await expect(dialog.getByText("Cooked Blue marlin")).toBeVisible()
    await page.keyboard.press("Escape")
    await page.keyboard.press("1")
    await expect(page.locator(".action-cue")).toContainText("Cooked Blue marlin")
    await page.mouse.move(550, 360)
    await page.mouse.down()
    await expect(page.locator(".action-cue")).toHaveAttribute("data-phase", "eating")
    await expect(page.locator(".traveler-balance")).toContainText("Breaker")
    await page.mouse.up()
    await expect(page.locator(".weapon-chip")).toContainText("Unarmed")
  })
})

test("a fishery buys raw fish in bulk and keeps cooked food in the save", async ({ page, request }) => {
  const inventory = {
    ...newInventory(), discovered: ["carp", "trout"],
    stacks: [{ item: "raw:carp", count: 3 }, { item: "cooked:trout", count: 2 }],
  }
  await visit(page, request, startAt("pond-fishery", inventory), async (saved) => {
    await expect(page.locator(".station-prompt")).toContainText("Lily Pond Fishery")
    await picture(page, "fishery")
    await page.keyboard.press("h")
    const dialog = page.getByRole("dialog", { name: "Lily Pond Fishery" })
    await expect(dialog.getByText("Rainbow trout")).toHaveCount(0)
    await dialog.getByRole("button", { name: "All", exact: true }).click()
    await picture(page, "sell")
    await dialog.getByRole("button", { name: /Sell 3 for/ }).click()
    await expect(dialog.getByText("No raw fish in your pack")).toBeVisible()
    const coins = fishById("carp")!.price * 3
    await expect(dialog.locator(".wallet")).toHaveText(String(coins))
    await page.keyboard.press("h")
    await expect(page.locator(".traveler-balance .wallet")).toHaveText(String(coins))
    await leave(page)
    await expect.poll(async () => (await saved()).preferences).toMatchObject({
      inventory: { coins, stacks: [{ item: "cooked:trout", count: 2 }], discovered: ["carp", "trout"] },
    })
  })
})

test("a touch player can cook at a wood stove without a keyboard", async ({ browser, request }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  const inventory = {
    ...newInventory(), discovered: ["carp"], stacks: [{ item: "raw:carp", count: 2 }],
  }
  const wood = stations.find((s) => s.id === "patio-26")!
  await visit(page, request, startAt(wood.id, inventory), async () => {
    const prompt = page.locator(".station-prompt")
    await expect(prompt).toContainText(wood.name)
    await picture(page, "stove")
    await prompt.tap()
    const dialog = page.getByRole("dialog", { name: wood.name })
    await dialog.getByRole("button", { name: /Cook one/ }).tap()
    await expect(dialog.getByRole("progressbar", { name: "Cooking" })).toBeVisible()
    await picture(page, "mobile-cook")
    await expect(dialog.getByText("Cooked " + fishById("carp")!.name)).toBeVisible()
    await dialog.getByRole("button", { name: /Close/ }).tap()
    await page.getByRole("button", { name: /Slot 5, Cooked/ }).tap()
    const eat = page.getByRole("button", { name: /Hold to eat/ })
    await expect(eat).toBeVisible()
    const { x, y, width, height } = (await eat.boundingBox())!
    const touch = await page.context().newCDPSession(page)
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart", touchPoints: [{ id: 1, x: x + width / 2, y: y + height / 2 }],
    })
    await expect(page.locator(".action-cue")).toHaveAttribute("data-phase", "eating")
    await expect(page.getByRole("button", { name: "Slot 5, Empty" })).toBeDisabled()
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    await expect(page.getByRole("button", { name: /Attack with Unarmed/ })).toBeVisible()
  })
})

test("casino spins and deals settle against the same saved Quinch Coin balance", async ({ page, request }) => {
  await visit(page, request, startAt("baguio-casino", { ...newInventory(), coins: 100 }), async (saved) => {
    await expect(page.locator(".station-prompt")).toContainText("Session Road Casino")
    await picture(page, "casino")
    await page.keyboard.press("h")
    const dialog = page.getByRole("dialog", { name: "Session Road Casino" })
    const balance = dialog.locator(".wallet")
    const status = dialog.locator(".round-result")
    await expect(balance).toHaveText("100")
    await dialog.getByRole("button", { name: /Spin/ }).click()
    await expect(status).toHaveText(/No match|Pair|Jackpot|Win ×/)
    await picture(page, "slots")
    const afterSpin = Number(await balance.textContent())
    expect([95, 100, 105, 110, 125, 155, 245]).toContain(afterSpin)
    await dialog.getByRole("button", { name: "Baccarat" }).click()
    await dialog.getByRole("button", { name: "Banker", exact: true }).click()
    await dialog.getByRole("button", { name: /Deal/ }).click()
    await expect(status).toHaveText(/Banker wins|Player wins|Tie/)
    await picture(page, "baccarat")
    const banker = Number(await dialog.getByLabel("banker total").textContent())
    const player = Number(await dialog.getByLabel("player total").textContent())
    const coins = afterSpin + 5 * Math.sign(banker - player)
    await expect(balance).toHaveText(String(coins))
    await page.keyboard.press("Escape")
    await leave(page)
    await expect.poll(async () => (await saved()).preferences).toMatchObject({ inventory: { coins } })
  })
})
