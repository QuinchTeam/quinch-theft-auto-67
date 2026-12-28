// Rounded breakwaters at each end of the reclaimed site. In plan, these
// stations progress clockwise from Beach Park to the edge of the hills.
const breakwater = [
  [1534, 1830],
  [1652, 1878],
  [1772, 1864],
  [1867, 1803],
  [1964, 1751],
  [2105, 1766],
  [2181, 1742],
  [2288, 1724],
  [2354, 1709],
  [2423, 1641],
  [2448, 1552],
  [2430, 1424],
  [2459, 1284],
  [2432, 1117],
  [2408, 1030],
  [2345, 964],
  [2230, 890],
  [2112, 811],
  [2010, 726],
  [1952, 664],
  [1837, 559],
  [1690, 477],
]
const start = 0.68,
  scale = 4096
const radii = new Float64Array(2600)
let last = 0,
  length = 0
// Each quadratic connects adjacent edge midpoints. Store radius against
// azimuth once, rather than testing the entire path per terrain sample.
for (let i = 1; i + 1 < breakwater.length; i++) {
  const a = breakwater[i - 1],
    b = breakwater[i],
    c = breakwater[i + 1]
  for (let j = 0; j <= 64; j++) {
    const t = j / 64,
      p = 0.5 * (1 - t) ** 2,
      q = 0.5 * t ** 2
    const x = a[0] * p + b[0] * (1 - p - q) + c[0] * q
    const z = a[1] * p + b[1] * (1 - p - q) + c[1] * q
    const f = (Math.atan2(x, z) - start) * scale
    const radius = Math.hypot(x, z)
    if (length)
      for (let k = Math.floor(last) + 1; k <= f; k++)
        radii[k] = length + ((radius - length) * (k - last)) / (f - last)
    last = f
    length = radius
  }
}

export function reclaimedShore(a: number, original: number) {
  const f = (a - start) * scale
  if (f < 0 || f >= radii.length - 1) return original
  const i = Math.floor(f)
  const arc = radii[i] + (radii[i + 1] - radii[i]) * (f - i)
  return Math.max(original, arc + 2.6 * Math.cos(157 * a) + 1.4 * Math.sin(411 * a))
}
