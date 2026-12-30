import { expect, test } from "@playwright/test"
import { ports } from "../shared/palawan/ports.js"
import { visit } from "./visitors.js"

for (const kind of ["speedboat", "kayak"] as const) {
  test(`two visitors can share a ${kind} and hand over the controls`, async ({ browser, request }) => {
    test.setTimeout(180_000)
    const tandem = kind === "kayak"
    const port = ports[tandem ? 2 : 0]
    const start = { x: port.x + (tandem ? -10.4 : 10.4), z: port.z, floorY: port.y }
    const capacity = tandem ? 2 : 4
    const driver = await browser.newPage()
    await visit(driver, request, start, async () => {
      const board = (tandem ? "Paddle " : "Drive ") + kind
      await expect(driver.getByRole("button", { name: board })).toBeVisible()
      await driver.keyboard.press("m")
      const map = driver.getByRole("dialog", { name: "Island map" })
      await map.getByLabel("Pin an island destination").selectOption({ label: "Find the nearest " + kind })
      await driver.keyboard.press("m")
      await expect(driver.locator(".pinned")).toHaveText("Nearest available " + kind)
      await driver.keyboard.press("f")
      await expect(driver.locator(".occupancy")).toHaveText("Driver · 1/" + capacity)
      await expect(driver.locator(".pinned")).toHaveCount(0)
      const scoreboard = await driver.locator(".kill-list").boundingBox()
      const speedometer = await driver.locator(".dashboard").boundingBox()
      expect(scoreboard!.y + scoreboard!.height).toBeLessThan(speedometer!.y)
      // Let the second client build its scene without drawing the driver's
      // background at full speed on software WebGL.
      await driver.keyboard.press("Escape")
      await expect(driver.getByRole("button", { name: "Leave world" })).toBeVisible()

      const guest = await browser.newPage()
      await visit(guest, request, start, async () => {
        await expect(guest.getByRole("button", { name: "Ride " + kind })).toBeVisible()
        await guest.keyboard.press("f")
        await expect(guest.locator(".occupancy")).toHaveText("Passenger · 2/" + capacity)
        await driver.keyboard.press("Escape")
        await expect(driver.locator(".occupancy")).toHaveText("Driver · 2/" + capacity)
        await expect(guest.locator(".pedals")).toHaveCount(0)
        await guest.keyboard.press("1")
        const cue = guest.locator(".action-cue")
        await expect(cue).toContainText("to cast")
        await guest.mouse.down()
        await guest.mouse.up()
        await expect(cue).toHaveAttribute("data-phase", "fishing")

        // A short push keeps this shared launch near its jetty for the next visitors.
        await Promise.all([
          driver.keyboard.press("w", { delay: 350 }),
          expect(guest.locator(".speed strong")).toHaveText(/^[1-9]\d*$/),
          expect(cue).toHaveText("Stop the boat to cast"),
        ])
        await expect(cue).toHaveAttribute("data-phase", "")
        await driver.keyboard.press("f")
        await expect(driver.locator(".dashboard")).toHaveCount(0)
        await expect(guest.locator(".occupancy")).toHaveText("Driver · 1/" + capacity)
        await expect(guest.locator(".pedals")).toContainText(tandem ? "Paddle" : "Gas")
        await expect(guest.locator(".speed strong")).toHaveText("0")
        await guest.keyboard.press("f")
        await expect(guest.locator(".dashboard")).toHaveCount(0)
      }, "Tala")
    }, "Ari")
  })
}

test("a touch paddler can reach the stop and exit buttons in either orientation", async ({ browser, request }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  const p = ports[2]
  await visit(page, request, { x: p.x - 10.4, z: p.z, floorY: p.y }, async () => {
    await page.getByRole("button", { name: "Paddle kayak" }).tap()
    const stop = page.getByRole("button", { name: "Stop", exact: true })
    await expect(stop).toBeVisible()
    await page.getByRole("button", { name: /Slot 1, Fishing Rod/ }).tap()
    const rod = page.getByRole("button", { name: "Cast or reel" })
    await rod.tap()
    await expect(page.locator(".action-cue")).toHaveAttribute("data-phase", "fishing")
    await page.screenshot({ path: test.info().outputPath("kayak.png") })
    await page.locator('.action-cue[data-phase="bite"]').waitFor({ state: "visible", timeout: 15_000 })
    await rod.tap()
    await expect(page.locator(".catch-note")).toContainText("New discovery")
    for (const [width, height] of [[844, 390], [320, 568]]) {
      await page.setViewportSize({ width, height })
      const speed = await page.locator(".dashboard").boundingBox()
      const chat = await page.locator(".chat").boundingBox()
      const board = await page.locator(".kill-list").boundingBox()
      const brake = await stop.boundingBox()
      expect(speed!.y + speed!.height).toBeLessThan(chat!.y)
      expect(board!.y + board!.height).toBeLessThan(brake!.y)
      await stop.tap()
      await expect(rod).toBeVisible()
      if (width === 320) {
        const toast = await page.locator(".catch-note").boundingBox()
        const pad = await page.locator(".pad").boundingBox()
        if (toast) expect(toast.y + toast.height).toBeLessThan(pad!.y)
        await page.screenshot({ path: test.info().outputPath("portrait.png") })
      }
    }
    await page.getByRole("button", { name: /Exit kayak/ }).tap()
    await expect(page.locator(".dashboard")).toHaveCount(0)
  })
})
