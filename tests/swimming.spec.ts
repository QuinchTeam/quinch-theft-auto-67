import { expect, test } from "@playwright/test"
import { leave, visit } from "./visitors.js"

test("Palawan swimmers can change stroke, hold a dive and return to the surface", async ({ page, request }) => {
  const start = { x: 1475, z: -1497 }
  await visit(page, request, start, async (saved) => {
    const instructions = page.locator(".swim-readout")
    const depth = page.getByLabel("Dive depth")
    const read = async () => Number.parseFloat((await depth.textContent())!)
    await expect(instructions).toContainText("Swim fast")
    await page.keyboard.down("w")
    await page.waitForTimeout(850)
    await page.keyboard.down("Shift")
    await page.waitForTimeout(850)
    await page.keyboard.up("Shift")
    await page.keyboard.up("w")
    await page.keyboard.press("z")
    await expect.poll(read).toBeGreaterThan(3)
    await page.keyboard.press("c")
    await expect(instructions).toContainText("Hold depth")
    await page.waitForTimeout(500)
    const held = await read()
    await page.waitForTimeout(600)
    expect(await read()).toBe(held)
    await page.keyboard.press("Space")
    await expect(depth).toHaveCount(0)
    await expect(instructions).toContainText("Swim fast")
    await leave(page)
    await expect.poll(async () => (await saved()).z).toBeGreaterThan(start.z + 2)
  })
})
