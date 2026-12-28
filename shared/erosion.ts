function hash(i: number, j: number) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
}

export function noise(x: number, z: number, scale: number) {
  const u = x / scale, v = z / scale
  const i = Math.floor(u), j = Math.floor(v)
  const dx = u - i, dz = v - j
  const a = dx * dx * (3 - 2 * dx), b = dz * dz * (3 - 2 * dz)
  return (
    (1 - b) * ((1 - a) * hash(i, j) + a * hash(i + 1, j)) +
    b * ((1 - a) * hash(i, j + 1) + a * hash(i + 1, j + 1))
  )
}

// Centimetre-scale changes in footing persist in open pasture. On exposed
// slopes a broad fold steers the smaller cuts, so gullies branch and narrow
// instead of tracing the square terrain grid. All distances are in metres.
export function groundRelief(x: number, z: number, exposure: number) {
  const u = 0.8 * x + 0.6 * z, v = 0.8 * z - 0.6 * x
  const fold = noise(u, v, 19.7)
  const rill = noise(x + 3.8 * fold, z - 2.1 * fold, 7.3)
  const clod = noise(v + rill, u - 0.6 * rill, 2.86)
  const turf = noise(0.28 * x - 0.96 * z, 0.96 * x + 0.28 * z, 1.29)
  const pasture = 0.29 * rill + 0.145 * clod + 0.054 * turf
  if (!exposure) return 0.75 * pasture
  const seam = rill + 0.34 * fold + 0.18 * clod
  const channel = 0.34 - Math.sqrt(seam * seam + 0.008)
  return 0.75 * (pasture + exposure * (2.83 * fold + 1.54 * channel + 0.42 * clod + 0.105 * turf))
}
