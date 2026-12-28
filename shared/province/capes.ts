// Southern extension of the bay, sampled every three degrees around camp.
// Lashed points alternate with long coves and the southern river delta.
// Hermite tangents keep the beach continuous through each surveyed point.
const bearings = [
  1740, 1578, 1607, 1625, 1728, 1712, 1664, 1731, 1723, 1624, 1617, 1684, 1770, 1788, 1724, 1776, 1729, 1654,
  1638, 1594, 1491, 1394, 1242, 1130, 1098, 980, 934, 895, 873,
]

export function westernRadius(angle: number, original: number) {
  const u = -angle * (60 / Math.PI) - 23
  if (u <= 0 || u >= bearings.length - 1) return original
  const i = Math.floor(u),
    f = u - i
  const a = bearings[Math.max(0, i - 1)],
    b = bearings[i]
  const c = bearings[i + 1],
    d = bearings[Math.min(i + 2, bearings.length - 1)]
  const curve = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  const t = Math.min(1, u / 2, (bearings.length - 1 - u) / 2.5)
  const coves = 7 * Math.cos(39 * angle) - 4 * Math.sin(65 * angle) + 2.4 * Math.cos(93 * angle)
  return original + Math.max(0, curve + coves - original) * (t * t * (3 - 2 * t))
}
