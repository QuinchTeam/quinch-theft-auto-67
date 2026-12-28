import { bankWalkX, paseoZ, promenadeHeight } from "../../../../../shared/waterfront/survey.js"
import { circuit, type Resident } from "../people.js"

// Short circuits stay on the pedestrian side of the path. The faster
// runners use the wider riverside sections between bridge landings.
export function visitors() {
  const people: Resident[] = []
  function group(x: number, z: number, angle: number, half: number, count: number, speed: number) {
    const radius = 0.95
    const length = 4 * half + 2 * Math.PI * radius
    for (let i = 0; i < count; i++) {
      const look = 230 + people.length
      people.push(
        circuit({
          region: x < 200 ? "metro" : "bgc",
          x,
          z,
          angle,
          half,
          radius,
          speed,
          look,
          floor: promenadeHeight,
          reverse: count % 2 === 0,
          offset: (length * (i + ((look * 0.17) % 0.38))) / count,
        }),
      )
    }
  }
  for (const x of [455, 566, 716, 845, 976, 1071, 1196, 1327, 1469, 1587]) {
    const a = Math.atan((paseoZ(x + 18) - paseoZ(x - 18)) / 36)
    group(x, paseoZ(x) - 0.53, a, 17, 5, 1.37)
  }
  for (const z of [897, 1083, 1159, 1217, 1436, 1501, 1757]) {
    const a = Math.atan2(23, bankWalkX(1, z + 11.5) - bankWalkX(1, z - 11.5))
    group(bankWalkX(1, z) + 0.46, z, a, 11.4, 4, z % 2 ? 2.61 : 1.47)
  }
  group(5, 1154, Math.PI / 2, 24, 5, 1.19)
  group(20.3, 1767, Math.PI / 2, 12, 3, 1.2)
  return people
}
