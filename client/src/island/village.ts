import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { buildings, type Building } from "../../../shared/terrain.js"
import { Geometry } from "./geometry.js"
import { houseGeometry } from "./houses.js"
import { createStreets } from "./streets.js"
import { createLandmarks } from "./pantalan.js"
import { community } from "./community.js"

type Block = {
  x: number
  z: number
  houses: Building[]
  skyline: Mesh
  middle?: Mesh
  close?: Mesh[]
}

function batch(houses: Building[], distant: boolean, material: Material) {
  const g = new Geometry()
  for (const b of houses) g.append(houseGeometry(b, false, distant), b.x, b.y, b.z, b.angle)
  const mesh = g.mesh(distant ? "roofline" : "street facades", material)
  mesh.freezeWorldMatrix()
  return mesh
}

function detailed(b: Building, material: Material) {
  const mesh = houseGeometry(b, true).mesh("pantalan " + b.id, material)
  mesh.position.set(b.x, b.y, b.z)
  mesh.rotation.y = -b.angle
  mesh.freezeWorldMatrix()
  return mesh
}

export function createVillage(material: Material, software = false) {
  community(material)
  createLandmarks(material)
  const dressStreets = createStreets(material, software)
  const groups = new Map<number, Building[]>()
  const size = 32
  for (const b of buildings) {
    const k = Math.floor(b.x / size) + 128 * Math.floor(b.z / size)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(b)
  }
  const blocks: Block[] = Array.from(groups.values(), (houses) => {
    const x = (Math.floor(houses[0].x / size) + 0.5) * size,
      z = (Math.floor(houses[0].z / size) + 0.5) * size
    return { x, z, houses, skyline: batch(houses, true, material) }
  })
  const near = software ? 53 : 68,
    middle = software ? 137 : 187
  let lastX = Infinity,
    lastZ = Infinity,
    lastY = Infinity
  return (x: number, z: number, y = 0) => {
    dressStreets(x, z)
    if (Math.abs(x - lastX) + Math.abs(z - lastZ) + Math.abs(y - lastY) > 3) {
      lastX = x
      lastZ = z
      lastY = y
      for (const b of blocks) {
        const distance = Math.hypot(b.x - x, b.z - z)
        const close = distance < near + (b.close ? 8 : 0)
        const mid = distance < middle + (b.middle ? 12 : 0)
        b.skyline.setEnabled(!mid && distance < (y > 166 ? 3000 : 940))
        if (mid && !close) b.middle ??= batch(b.houses, false, material)
        if (!mid && b.middle) {
          b.middle.dispose()
          b.middle = undefined
        }
        b.middle?.setEnabled(!close)
        if (close) {
          b.close ??= b.houses.map((h) => detailed(h, material))
        } else if (b.close) {
          for (const mesh of b.close) mesh.dispose()
          b.close = undefined
        }
      }
    }
  }
}
