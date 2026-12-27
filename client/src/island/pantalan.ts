import type { Material } from "@babylonjs/core/Materials/material.js"
import { places, type Place } from "../../../shared/places.js"
import { anod } from "./anod.js"
import { daingan, gawaan, hurno, yeluhan } from "./workshops.js"
import { amihan, parol, tanawan, tina } from "./festival.js"
import { paaralan, rotonda } from "./civic.js"
import { balete, liwasan, punlaan } from "./parks.js"
import { palengke } from "./market.js"
import { Geometry } from "./geometry.js"
import { azotea, hagdan, riverWalk } from "./walkways.js"

export const landmarks: Record<Exclude<Place, "court">, (g: Geometry) => void> = {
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

export function createLandmarks(material: Material) {
  for (const [key, build] of Object.entries(landmarks)) {
    const p = places[key as Place]
    const g = new Geometry()
    build(g)
    const mesh = g.mesh(p.name, material)
    mesh.position.set(p.x, p.y, p.z)
    mesh.freezeWorldMatrix()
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
