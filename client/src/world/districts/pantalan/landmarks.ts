import type { Material } from "@babylonjs/core/Materials/material.js"
import { places, type Place } from "../../../../../shared/places.js"
import { anod } from "../../buildings/pantalan/anod.js"
import { daingan, gawaan, hurno, yeluhan } from "../../buildings/pantalan/workshops.js"
import { amihan, parol, tanawan, tina } from "./festival.js"
import { paaralan, rotonda } from "./civic.js"
import { balete, liwasan, punlaan } from "./parks.js"
import { palengke } from "./market.js"
import { Geometry } from "../../../rendering/geometry.js"
import { lodRanges, type Detail } from "../../../rendering/lod.js"
import { azotea, hagdan, riverWalk } from "../../infrastructure/walkways.js"

export const landmarks: Record<Exclude<Place, "court">, (g: Geometry, detail?: Detail) => void> = {
  wreck: anod,
  ice: yeluhan,
  racks: daingan,
  kiln: hurno,
  shipyard: gawaan,
  launch: amihan,
  lantern: parol,
  lookout: tanawan,
  dyers: tina,
  school: paaralan,
  terminal: rotonda,
  garden: punlaan,
  spring: balete,
  plaza: liwasan,
  veranda: azotea,
  market: palengke,
}

export function createLandmarks(material: Material, software = false) {
  const ranges = lodRanges("pantalan", software)
  for (const [key, build] of Object.entries(landmarks)) {
    const p = places[key as Place]
    const model = (detail: Detail) => {
      const g = new Geometry()
      build(g, detail)
      const mesh = g.mesh(detail === 2 ? p.name : p.name + " " + detail, material)
      mesh.position.set(p.x, p.y, p.z)
      mesh.freezeWorldMatrix()
      return mesh
    }
    const mesh = model(2)
    if (key === "garden" || key === "spring" || key === "plaza") {
      mesh.addLODLevel(ranges.near, model(1))
      mesh.addLODLevel(ranges.middle, model(0))
    }
    mesh.addLODLevel(330, null)
  }
  for (const [name, build] of [
    ["Tabing-Ilog", riverWalk],
    ["Hagdán", hagdan],
  ] as const) {
    const g = new Geometry()
    build(g)
    const mesh = g.mesh(name, material)
    mesh.freezeWorldMatrix()
    mesh.addLODLevel(245, null)
  }
}
