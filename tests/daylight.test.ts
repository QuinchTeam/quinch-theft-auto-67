import assert from "node:assert/strict"
import { test } from "node:test"
import { dayMs, dayTick, minuteOfDay, clockLabel, ticksPerDay } from "../shared/time.js"
import { idleTimeoutMs, idleWarningMs } from "../shared/social.js"
import { Daylight } from "../client/src/rendering/daylight.js"

test("one shared day takes twenty minutes and keeps running across empty rooms", () => {
  assert.equal(dayMs, 20 * 60_000)
  assert.equal(ticksPerDay, 24_000)
  const midnight = 1_500_000 * dayMs
  assert.equal(dayTick(midnight - 1), ticksPerDay - 1)
  assert.equal(dayTick(midnight), 0)
  assert.equal(dayTick(midnight + 49), 0)
  assert.equal(dayTick(midnight + 50), 1)
  assert.equal(dayTick(midnight + dayMs + 750_000), 15_000)
  assert.ok(idleTimeoutMs - idleWarningMs >= dayMs, "can stand still and watch an entire day")
})

test("the clock shows the right meridiem through sunrise, noon, sunset and midnight", () => {
  const time = (tick: number) => clockLabel(minuteOfDay(tick))
  assert.equal(time(0), "12:00 AM")
  assert.equal(time(6_000), "6:00 AM")
  assert.equal(time(11_999), "11:59 AM")
  assert.equal(time(12_000), "12:00 PM")
  assert.equal(time(13_050), "1:03 PM")
  assert.equal(time(18_000), "6:00 PM")
  assert.equal(time(23_999), "11:59 PM")
})

test("the grade leaves the portrait studio neutral and eases between day and night", () => {
  const light = new Daylight()
  const { shadowGrade, highlightGrade, film } = light
  assert.equal(shadowGrade.length() + highlightGrade.length() + film.length(), 0)
  light.update(12_000)
  assert.ok(shadowGrade.x < 0 && shadowGrade.z > 0, "cool daylight shade")
  assert.ok(highlightGrade.x > 0 && highlightGrade.z < 0, "warm glints")
  const noon = film.clone()
  light.update(0)
  assert.ok(film.z > noon.z && film.y < noon.y, "night opens shadows and compresses highlights less")
  assert.ok(shadowGrade.asArray().every((v) => v > 0), "night detail stays visible")
  const previous = [shadowGrade.clone(), highlightGrade.clone()]
  const previousFilm = film.clone()
  for (let tick = 1; tick <= ticksPerDay; tick++) {
    light.update(tick % ticksPerDay)
    assert.ok(previousFilm.subtract(film).length() < .002)
    previousFilm.copyFrom(film)
    for (const [i, grade] of [shadowGrade, highlightGrade].entries()) {
      assert.ok(grade.asArray().every((v) => Math.abs(v) <= .25))
      assert.ok(previous[i].subtract(grade).length() < .002, "no flash at a clock boundary")
      previous[i].copyFrom(grade)
    }
  }
})

test("the sun rises east and sets west, with opposite twilight colors and no flash at midnight", () => {
  const light = new Daylight()
  light.update(6_000)
  assert.ok(light.solar.x > .99 && Math.abs(light.solar.y) < .001)
  assert.ok(light.cycle.y > .95 && light.cycle.w > .99)
  const dawn = light.haze.clone()
  light.update(12_000)
  assert.ok(light.solar.y > .8)
  assert.deepEqual([light.cycle.x, light.cycle.y, light.cycle.z], [1, 0, 0])
  light.update(18_000)
  assert.ok(light.solar.x < -.99 && Math.abs(light.solar.y) < .001)
  assert.ok(light.cycle.y > .95 && light.cycle.w < .01)
  assert.ok(light.haze.y < dawn.y)
  light.update(0)
  assert.ok(light.solar.y < -.8 && light.sun.y > .8)
  assert.deepEqual([light.cycle.x, light.cycle.y, light.cycle.z], [0, 0, 1])
  const last = light.sun.clone()
  for (let tick = 1; tick <= ticksPerDay; tick++) {
    light.update(tick % ticksPerDay)
    assert.ok(Math.abs(light.solar.length() - 1) < 1e-6)
    assert.ok(Math.abs(light.sun.length() - 1) < 1e-6)
    assert.ok(light.sun.y > .2, "safe projection for contact shadows and underwater caustics")
    assert.ok(last.subtract(light.sun).length() < .02, "no direction jump at the horizon or day boundary")
    last.copyFrom(light.sun)
  }
})
