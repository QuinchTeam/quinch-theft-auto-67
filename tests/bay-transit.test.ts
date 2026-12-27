import { strict as assert } from "node:assert"
import { test } from "node:test"
import { manilaDeck } from "../shared/metro/transit.js"

// Keep this test isolated. A prior import of the city used to mask
// missing piers when transit was loaded on its own.
test("the transit index includes cargo and ferry decks without loading the city", () => {
  assert.equal(manilaDeck(-1759, 1362), 8)
  assert.equal(manilaDeck(-956, 1810), 8)
  assert.equal(manilaDeck(-1759, 1362, 0), -Infinity)
})
