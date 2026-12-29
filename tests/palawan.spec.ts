import { expect, test } from "@playwright/test"
import { dives, palawanView } from "../client/src/ui/map/palawan-map.js"
import { hotel, ports } from "../shared/palawan/ports.js"
import { leave, play, visit } from "./visitors.js"

test("a ferry visitor can pin a cave and resume at Palawan Grand without taking a step", async ({ page, request }) => {
  test.setTimeout(160_000)
  const pier = ports[0]
  const start = { x: pier.x, z: pier.z, floorY: pier.y }
  await visit(page, request, start, async (saved) => {
    await expect(page.getByRole("button", { name: /Sail to Palawan Grand/ })).toBeVisible()
    await page.keyboard.press("m")
    const atlas = page.getByRole("dialog", { name: "Island map" })
    await atlas.getByRole("button", { name: "Palawan guide" }).click()
    const chart = atlas.locator('canvas[data-map="palawan"]')
    const box = await chart.boundingBox()
    expect(box).not.toBeNull()
    const cave = dives[0]
    await chart.click({ position: {
      x: box!.width * (0.5 + (cave.x - palawanView.x) / (2 * palawanView.radius)),
      y: box!.height * (0.5 - (cave.z - palawanView.z) / (2 * palawanView.radius)),
    } })
    await expect(atlas.getByLabel("Pin a Palawan destination")).toHaveValue(cave.name)
    await page.keyboard.press("m")
    await expect(page.locator(".pinned")).toHaveText(cave.name)
    await page.keyboard.press("g")
    await expect(page.locator(".neighborhood")).toHaveText(hotel.name)
    await expect(page.locator(".location")).toContainText("Palawan")
    await leave(page)
    await expect.poll(saved).toMatchObject({ x: hotel.x, z: hotel.z, floorY: expect.closeTo(hotel.y, 2) })
    await play(page)
    await expect(page.locator(".neighborhood")).toHaveText(hotel.name)
  })
})
