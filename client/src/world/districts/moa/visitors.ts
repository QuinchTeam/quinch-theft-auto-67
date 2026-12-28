import { atMall, levelY } from "../../../../../shared/moa/site.js"
import { circuit, type Resident } from "../people.js"

// Routes follow public concourses, entirely on one deck. In particular the
// straight links on L2 cross above the road and turn before the escalators.
export function mallVisitors() {
  const people: Resident[] = []
  const north = Math.PI / 2
  function stroll(
    floor: number,
    u: number,
    v: number,
    half: number,
    radius: number,
    count: number,
    speed: number,
    angle = 0,
    pair = false,
  ) {
    const start = atMall(u, v),
      reverse = v < 0 !== (floor % 2 === 0)
    const length = 4 * half + 2 * Math.PI * radius
    for (let i = 0; i < count; i++) {
      const look = 400 + people.length
      const phase = (i + 0.16 + ((look * 0.273) % 0.56)) / count
      const path = {
        ...start,
        floor: levelY(floor),
        half,
        angle,
        radius,
        reverse,
        speed,
        look,
        region: look % 4 === 0 ? "metro" : "bgc",
        offset: phase * length,
      } as const
      people.push(circuit(path))
      if (pair && !i) {
        // Walk side by side, including on the semicircular turns.
        const r = radius + 1.06,
          outer = 4 * half + 2 * Math.PI * r
        people.push(
          circuit({
            ...path,
            radius: r,
            speed: (speed * outer) / length,
            offset: phase * outer,
            look: look + 1,
          }),
        )
      }
    }
  }

  function waiting(floor: number, u: number, v: number, yaw: number) {
    const look = 400 + people.length,
      p = atMall(u, v)
    people.push({
      region: look % 2 ? "metro" : "bgc",
      floor: levelY(floor),
      look,
      phase: (look * 0.147) % 1,
      speed: 0,
      path: { ...p, radius: 0 },
      position: () => ({ ...p, yaw }),
    })
  }

  // Globe entrance, central avenue and light-well galleries.
  stroll(1, -17, 0, 140, 2.08, 5, 1.29, 0, true)
  stroll(2, -9, 0, 69, 1.94, 2, 1.42)
  stroll(3, -42, 0, 49, 1.84, 1, 1.31, north)
  stroll(3, 27, 0, 47, 1.77, 1, 1.46, north)
  for (const s of [-1, 1]) {
    stroll(1, 0, 70 * s, 116, 2.33, 3, 1.48)
    stroll(2, 132, 70 * s, 69, 1.74, 2, 1.36)
    stroll(2, -73, 70 * s, 43, 2.08, 1, 1.19)
    stroll(3, 17, 138 * s, 119, 2.16, 2, 1.57)

    // Department-store aisles and entertainment wing ticket queues.
    stroll(1, 0, 176 * s, 105, 2.31, 3, 1.24)
    stroll(s > 0 ? 2 : 3, -11, 176 * s, 87, 1.39, 2, 1.36)
    stroll(1, 236, 176 * s, 31, 2.04, 2, 1.21)
    stroll(s > 0 ? 3 : 2, 235, 176 * s, 31, 1.56, 1, 1.39)
    waiting(1, 204.11, 166.48 * s, s > 0 ? Math.PI : 0)
    waiting(s > 0 ? 2 : 3, 249.25, 166.35 * s, s > 0 ? Math.PI : 0)
  }
  // Music Hall sightlines and the upper-level balcony.
  stroll(1, 211, 0, 68, 2.28, 3, 1.33, north)
  stroll(3, 213, 0, 52, 1.97, 1, 1.18, north)
  waiting(1, 240, -3.46, 1.24)
  waiting(1, 238.7, -3.03, 1.35)
  waiting(1, 242.8, 3.73, 1.94)

  // Long glides on the ice. Drive the existing rig at the slower push
  // cadence while advancing the skater along the oval at rink speed.
  for (const [radius, count, pace] of [
    [10.93, 3, 3.64],
    [7.06, 2, 2.76],
  ]) {
    const half = 12,
      length = 4 * half + 2 * Math.PI * radius
    for (let i = 0; i < count; i++) {
      const stride = 0.67
      const skater = circuit({
        ...atMall(85, 0),
        angle: north,
        region: "bgc",
        speed: stride,
        floor: levelY(3) + 0.052,
        half,
        radius,
        reverse: false,
        look: 400 + people.length,
        offset: (length * (i + 0.17)) / count,
      })
      people.push({
        ...skater,
        path: { ...skater.path, radius: skater.path.radius + 0.27 },
        position(t) {
          const p = skater.position((t * pace) / stride)
          const swing = Math.sin(2 * Math.PI * ((t * stride) / 1.5 + skater.phase))
          return {
            x: p.x + 0.27 * swing * Math.cos(p.yaw),
            z: p.z - 0.27 * swing * Math.sin(p.yaw),
            yaw: p.yaw + 0.134 * swing,
          }
        },
      })
    }
  }
  stroll(4, 48, 0, 53, 1.06, 2, 2.72, north)
  // The two unobstructed edges of the park and its main gate.
  stroll(1, 323, -147, 82, 1.13, 3, 1.41, north)
  stroll(1, 397, 128, 101, 1.18, 3, 2.37, north)
  stroll(1, 358, 0, 31, 1.53, 2, 1.23, 0, true)
  return people
}
