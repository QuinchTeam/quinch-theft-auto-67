import { Frame, plaster } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import {
  displayGlass,
  glazing,
  grid,
  patterns,
  type Pattern,
} from "../../../rendering/materials/fenestration.js"
import { ink, marble } from "../../palettes/bgc.js"
import { condominium } from "../../../../../shared/bgc/condo.js"
import type { BuildingBGC } from "../../../../../shared/bgc/blocks.js"

export function perimeter(
  g: Geometry,
  w: number,
  d: number,
  draw: (f: Frame, span: number, i: number) => void,
) {
  for (let i = 0; i < 4; i++) draw(new Frame(g, i, (i % 2 ? w : d) / 2), i % 2 ? d : w, i)
}

function pattern(b: BuildingBGC) {
  if (b === condominium || b.form === "grove" || b.form === "terrace") return patterns.balcony
  if (b.form === "loom" || b.form === "spire") return patterns.bronze
  if (b.form === "band" || b.form === "steps") return patterns.ribbon
  if (b.form === "grid" || b.form === "tower" || b.form === "frame") return patterns.office
  return patterns.crystal
}

// Long folded aluminium strips share a single extrusion across the storey
// or column. Each pane has physical jambs and a shadowed sill even high up.
function reveals(f: Frame, skin: Pattern, span: number, y: number, h: number, trim: number, grand: boolean) {
  const { across, rows, pitch, floor } = grid(skin, span, h)
  const depth = skin === patterns.bronze ? 0.31 : skin === patterns.balcony ? 0.37 : 0.17
  const half = span / 2
  for (let j = 1; j < across; j++) {
    const x = j * pitch - half
    const radius = skin === patterns.bronze ? 0.089 : 0.045
    f.panel(x, y, -depth, radius * 2, h, trim)
    for (const s of [-1, 1]) {
      const u = x + s * radius
      f.face(
        [
          [u, y, 0],
          [u, y, -depth],
          [u, y + h, -depth],
          [u, y + h, 0],
        ],
        [s, 0, 0],
        ink,
      )
    }
  }
  for (let i = 0; i < rows; i++) {
    const base = y + (i + skin.centre - skin.height / 2) * floor
    const overhang = grand ? 1.15 : depth + 0.09
    f.panel(0, base - 0.112, -overhang, span, 0.112, grand ? marble : trim)
    for (const s of [-1, 1]) {
      const v = s === 1 ? base : base - 0.112
      f.face(
        [
          [-half, v, 0],
          [half, v, 0],
          [half, v, -overhang],
          [-half, v, -overhang],
        ],
        [0, s, 0],
        s === 1 ? trim : ink,
      )
    }
    if (grand) {
      f.panel(0, base, -1.11, span, 1.02, 0x7db2b6, displayGlass)
      f.box(0, base + 1.02, -1.11, span, 0.058, 0.09, trim, plaster)
    }
  }
}

// All tiers use identical local bay coordinates. Approaching the building
// adds relief without changing the floor count, room lights or blinds.
export function glazedShell(
  g: Geometry,
  b: BuildingBGC,
  detail: Detail,
  w: number,
  d: number,
  y: number,
  h: number,
  glass: number,
  trim: number,
  podium = false,
) {
  const skin = podium ? patterns.crystal : pattern(b)
  const tint = skin === patterns.balcony ? marble : glass
  const f = new Frame(g)
  for (const s of [-1, 1]) {
    const v = s === 1 ? y + h : y
    f.face(
      [
        [-w / 2, v, -d / 2],
        [w / 2, v, -d / 2],
        [w / 2, v, d / 2],
        [-w / 2, v, d / 2],
      ],
      [0, s, 0],
      s === 1 ? trim : ink,
    )
  }
  perimeter(g, w, d, (face, span) => {
    glazing(face, 0, y, span, h, tint, skin)
    if (detail === 2) reveals(face, skin, span, y, h, trim, b === condominium && !podium)
  })
}
