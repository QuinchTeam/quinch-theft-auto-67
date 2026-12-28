import { northTrail } from "../geography.js"
import type { bends, Route } from "./roads.js"

type Survey = [x: number, z: number, height: number]
export type ScenicRoute = Omit<Route, "points"> & { points: ReturnType<typeof bends> }

// Set every fork on a surveyed station of the through road. Even on the
// switchbacks the two branches therefore share the same spot elevation.
export function surveyScenic(curve: typeof bends) {
  const roads: ScenicRoute[] = []
  function drive(name: string, width: number, ...points: Survey[]) {
    const r: ScenicRoute = {
      name,
      width,
      style: width >= 8 ? "street" : "lane",
      walk: width >= 8 ? 1.52 : 1.08,
      points: curve(points),
    }
    roads.push(r)
    return r
  }
  function fork(road: ScenicRoute, x: number, z: number): Survey {
    const distance = (p: { x: number; z: number }) => (p.x - x) ** 2 + (p.z - z) ** 2
    const p = road.points.reduce((best, p) => (distance(p) < distance(best) ? p : best))
    return [p.x, p.z, p.y]
  }

  // The shallow northern ford leads into a long contour climb. Leave the
  // track to Smokey Mountain and the old Kennon rock gallery in place.
  const bend = northTrail.filter((p) => p.z === 125).at(-1)!
  // prettier-ignore
  drive("Asin Road", 8.6,
    [bend.x, bend.z, 4.7], [386, 95, 5.5], [380, 56, 10.5], [368, 21, 16],
    [346, -20, 21], [298, -60, 24], [274, -93, 26], [286, -130, 30],
    [334, -156, 39], [365, -186, 46], [350, -213, 48], [297, -220, 49],
    [272, -239, 53], [276, -270, 56], [312, -292, 59], [352, -285, 63],
    [410, -252, 71], [455, -232, 77], [494, -222, 78.7])
  // prettier-ignore
  drive("Lourdes Gully", 7.2,
    [466, 33, 86.2], [438, 24, 84], [416, -34, 77], [368, -56, 71],
    [330, -72, 63], [326, -102, 58], [337, -120, 59], [369, -132, 64],
    [404, -154, 68], [440, -176, 73], [460, -165, 77], [467, -134, 79.9])

  // Start at the head of Saranggola in Pantalan. The low road takes the
  // seaward terrace while the higher branch climbs back to Outlook Drive.
  // prettier-ignore
  const south = drive("Santo Tomas Road", 8.8,
    [797, -588, 7.4], [853, -561, 14], [882, -526, 22], [937, -528, 29],
    [996, -550, 36], [1079, -548, 45], [1156, -526, 54], [1292, -499, 74],
    [1354, -450, 85], [1491, -441, 98], [1540, -399, 102], [1472, -328, 110.6])
  // prettier-ignore
  const spur = drive("Kias Road", 8.4,
    fork(south, 1510, -417), [1570, -410, 92], [1643, -362, 85],
    [1659, -294, 83], [1630, -250, 86], [1555, -231, 96], [1504, -190, 106.3])
  // prettier-ignore
  drive("Loakan Lane", 6.8,
    [1504, -270, 110.3], [1544, -306, 104], [1591, -318, 96], fork(spur, 1653, -308))
  // prettier-ignore
  const east = drive("Tuding Road", 9,
    fork(spur, 1648, -330), [1715, -326, 73], [1749, -264, 66],
    [1728, -206, 67], [1672, -177, 72], [1684, -86, 67], [1714, 5, 54],
    [1697, 82, 55], [1649, 134, 63], [1631, 205, 71], [1579, 246, 77], [1496, 202, 82.5])
  // prettier-ignore
  drive("Ambiong Road", 7.8,
    [1446, 269, 87.8], [1489, 300, 94], [1496, 363, 98], [1580, 389, 86],
    [1640, 366, 72], [1656, 311, 65], [1607, 266, 72], fork(east, 1575, 232))
  // prettier-ignore
  drive("Mines View Extension", 8.2,
    [1480, -18, 92.9], [1544, -5, 90], [1592, -21, 83],
    [1633, -76, 76], fork(east, 1680, -102))
  // prettier-ignore
  drive("Camp Four Cliff Road", 7.4,
    fork(south, 1151, -530), [1179, -564, 49], [1290, -568, 46],
    [1370, -562, 44], [1425, -555, 48], [1464, -515, 54], [1517, -518, 56],
    [1584, -490, 59], [1645, -446, 66], [1684, -392, 68], fork(east, 1708, -324))
  // prettier-ignore
  drive("Dalupirip Road", 6.6,
    fork(east, 1724, -292), [1766, -296, 61], [1798, -243, 48],
    [1775, -167, 40], [1771, -76, 37], [1730, -37, 45], fork(east, 1701, 8))
  return roads
}
