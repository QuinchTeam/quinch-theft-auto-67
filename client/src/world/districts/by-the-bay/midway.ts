import {
  bayCarousel,
  bayShip,
  baySwing,
  parkDeck,
  rideRail,
} from "../../../../../shared/by-the-bay/layout.js"
import {
  benchRise,
  carouselAngle,
  chainLength,
  flyerCount,
  flyerDeck,
  flyerHubRadius,
  flyerMotion,
  flyerPose,
  horseCount,
  horseLift,
  horseRadius,
  ponyBase,
  shipBenchY,
  shipPitch,
  shipPivot,
} from "../../../../../shared/by-the-bay/midway.js"
import { Frame, light, plaster, wood, woven } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { at, column, disc, ring } from "../../props/fixtures.js"
import {
  bar,
  bulb,
  candy,
  coral,
  gold,
  ivory,
  navy,
  oak,
  ocean,
  rope,
  sky,
  steel,
  turquoise,
  white,
  type Part,
  type Show,
} from "./kit.js"

function crown(f: Frame, y: number, radius: number, tint: number, d: Detail) {
  const point = (i: number, r: number, height: number): XYZ => [
    Math.cos((i * TAU) / 24) * r,
    y + height,
    Math.sin((i * TAU) / 24) * r,
  ]
  for (let i = 0; i < 24; i++) {
    const a = point(i, radius, 0),
      b = point(i + 1, radius, 0)
    const t = i % 2 ? tint : ivory
    const v = point(i + 0.5, 0.38, 1 - y)
    f.face([[0, y + 2.96, 0], a, b], v, t, woven)
    f.face([a, b, point(i + 1, radius, -0.67), point(i, radius, -0.67)], [v[0], 0, v[2]], t, plaster)
    f.face(
      [point(i, radius, -0.67), point(i + 1, radius, -0.67), point(i + 0.5, radius * 0.991, -1.05)],
      [v[0], 0, v[2]],
      t,
    )
    if (d) {
      bar(f, a, b, 0.14, gold)
      bulb(f, point(i + 0.5, radius * 1.003, -0.38), 0.135, i % 2 ? ivory : gold)
      bar(f, a, [0, y + 3, 0], 0.053, ivory, 4)
    }
    if (d === 2) {
      for (let j = 0; j < 6; j++) bulb(f, point(i + j / 6, radius + 0.05, 0.02), 0.085, ivory)
      bar(f, [0, y - 0.38, 0], point(i, radius, -0.44), 0.055, rope, 4)
    }
  }
  column(f, 0, y + 2.74, 0, 2.23, 0.126, gold)
  f.oval([0, y + 3.28, 0], [0.51, 0.51, 0.51], gold, 8, light)
  f.face(
    [
      [0, y + 4.99, 0],
      [2.45, y + 4.51, 0],
      [0, y + 4.04, 0],
    ],
    [0, 0, -1],
    tint,
    woven,
  )
}

function pony(f: Frame, i: number, d: Detail) {
  const coat = [ivory, 0xc8794b, 0x6c3b35, white][i % 4]
  const trim = candy[i % 6]
  f.oval([0, 0.87, 0], [0.388, 0.409, 0.834], coat, d === 2 ? 8 : 5)
  f.g.tube([0, 0.89, 0.42], [0, 1.62, 0.789], 0.271, 0.185, coat, 6)
  f.oval([0, 1.574, 0.893], [0.192, 0.201, 0.37], coat, 6)
  f.oval([0, 1.143, -0.044], [0.424, 0.158, 0.443], trim, 6)
  for (const s of [-1, 1]) {
    const leg: XYZ = [s * 0.191, 0.701, s * 0.544]
    bar(f, leg, [s * 0.24, 0.076, s * 0.794], 0.099, coat)
    if (d === 2) {
      bar(f, [-leg[0], leg[1], leg[2]], [-leg[0], 0.386, s * 0.858], 0.095, coat)
      bar(f, [-leg[0], 0.386, s * 0.858], [-leg[0], 0.153, s * 0.648], 0.076, coat)
      f.oval([s * 0.24, 0.073, s * 0.807], [0.122, 0.083, 0.157], navy, 5)
      f.oval([s * 0.185, 1.61, 0.967], [0.039, 0.048, 0.046], navy, 5)
      f.g.tube([s * 0.1, 1.67, 0.786], [s * 0.14, 1.92, 0.71], 0.088, 0.012, coat, 5)
      bar(f, [s * 0.142, 1.542, 1.03], [s * 0.229, 1.28, 0.22], 0.031, gold)
    }
  }
  bar(f, [0, 0.97, -0.693], [0, 0.465, -1.19], 0.131, oak)
  bar(f, [0, 1.727, 0.658], [0, 1.148, 0.344], 0.146, oak)
  bar(f, [-0.278, 1.748, 0.397], [0.278, 1.748, 0.397], 0.038, gold, 6)
}

export const carousel: Show = {
  ...bayCarousel,
  radius: 13,
  draw(d) {
    const g = new Geometry(),
      f = new Frame(g)
    column(f, 0, 0, 0, 0.532, 9.82, coral)
    disc(f, 0, 0.536, 0, 9.83, rope, wood, 32)
    column(f, 0, 0.48, 0, 5.41, 2.06, navy)
    crown(f, 5.57, 10.06, coral, d)
    for (let i = 0; i < horseCount; i++) {
      const a = (i * TAU) / horseCount,
        r = horseRadius(i)
      // The brass shaft runs through the pommel, ahead of the rider.
      const x = r * Math.cos(a) - 0.397 * Math.sin(a),
        z = r * Math.sin(a) + 0.397 * Math.cos(a)
      column(f, x, 0.51, z, 4.96, 0.076, gold)
      if (d) {
        column(f, 2.085 * Math.cos(a), 0.52, 2.085 * Math.sin(a), 4.9, 0.124, i % 2 ? ivory : gold)
        bulb(f, [x, 4.24, z], 0.144, ivory)
      }
    }
    if (d) ring(f, 0, 0.55, 0, 9.38, 0.096, gold)
    const parts: Part[] = [
      {
        name: "Seaside Carousel",
        g,
        animate(mesh, time) {
          mesh.rotation.y = -carouselAngle(time)
        },
      },
    ]
    if (d)
      for (const rank of [0, 1]) {
        const horses = new Geometry()
        for (let j = 0; j < horseCount / 2; j++) {
          const a = ((j * 2 + rank) * TAU) / horseCount,
            r = horseRadius(rank)
          at(horses, r * Math.cos(a), ponyBase, r * Math.sin(a), a, (frame) => pony(frame, j + rank, d))
        }
        parts.push({
          name: "Carousel • painted ponies",
          g: horses,
          animate(mesh, time) {
            mesh.rotation.y = -carouselAngle(time)
            mesh.position.y = parkDeck + horseLift(time, rank)
          },
        })
      }
    return parts
  },
}

export const flyingChairs: Show = {
  ...baySwing,
  radius: 14,
  draw(d) {
    const foot = new Geometry(),
      f = new Frame(foot)
    foot.tube([0, 0, 0], [0, flyerDeck, 0], 8.706, 8.706, ocean, 32, plaster, plaster)
    disc(f, 0, flyerDeck, 0, 8.706, sky, plaster, 32)
    column(f, 0, 0.86, 0, 8.62, 0.96, ivory)
    for (let i = 0; i < 6; i++) column(f, 0, 1.67 + 1.42 * i, 0, 0.56, 1.02, i % 2 ? turquoise : gold)
    if (d) {
      ring(f, 0, flyerDeck, 0, 8.28, 0.086, ivory)
      ring(f, 0, flyerDeck, 0, 5.33, 0.086, gold)
    }
    const wings = new Geometry(),
      w = new Frame(wings)
    column(w, 0, -3.36, 0, 4.48, 0.75, steel)
    crown(w, 1.03, 7.39, turquoise, d)
    const parts: Part[] = [
      { name: "Bay Flyers • tower", g: foot },
      {
        name: "Bay Flyers • canopy",
        g: wings,
        animate(mesh, time) {
          const { y, angle } = flyerMotion(time)
          mesh.position.y = y
          mesh.rotation.y = -angle
        },
      },
    ]
    for (let i = 0; i < flyerCount; i++) {
      const a = (i * TAU) / flyerCount + Math.PI
      const x = flyerHubRadius * Math.cos(a),
        z = flyerHubRadius * Math.sin(a)
      const tint = candy[i % candy.length]
      column(w, x, -0.082, z, 1.32, 0.142, gold)
      if (d) {
        foot.tube([x, flyerDeck, z], [x, flyerDeck + 0.046, z], 0.886, 0.751, ivory, 12, plaster, plaster)
        disc(f, x, flyerDeck + 0.046, z, 0.751, tint, plaster, 12)
        bar(w, [0, 0.68, 0], [x, 0.24, z], 0.111, ocean)
      }
      const g = new Geometry(),
        chair = new Frame(g)
      chair.box(0, 0.161, 0.006, 0.944, 0.179, 0.719, tint, plaster)
      chair.box(0, 0.328, -0.334, 0.944, 0.752, 0.127, tint, plaster)
      if (d) {
        // Two side straps keep the suspension clear of the rider's head.
        // The shackle on the canopy is the pivot for the entire assembly.
        for (const s of [-1, 1]) {
          const shoulder: XYZ = [s * 0.481, 1.93, 0]
          bar(chair, [0, chainLength, 0], shoulder, 0.036, steel, 4)
          bar(chair, shoulder, [s * 0.481, 0.33, -0.289], 0.032, steel, 4)
          bar(chair, shoulder, [s * 0.481, 0.33, 0.29], 0.032, steel, 4)
          bar(chair, [s * 0.474, rideRail.y, -0.33], [s * 0.474, rideRail.y, rideRail.z], 0.046, ivory)
          bulb(chair, shoulder, 0.086, gold)
        }
        bar(chair, [-0.481, 1.93, 0], [0.481, 1.93, 0], 0.047, ivory)
        bar(chair, [-0.477, rideRail.y, rideRail.z], [0.477, rideRail.y, rideRail.z], 0.054, gold)
        if (d === 2) {
          chair.box(0, 0.354, -0.401, 0.943, 0.093, 0.033, ivory, plaster)
          chair.box(0, 0.913, -0.401, 0.943, 0.093, 0.033, ivory, plaster)
          for (const side of [-1, 1]) bulb(chair, [side * 0.328, 0.665, -0.414], 0.116, ivory)
          bulb(chair, [0, 0.683, -0.424], 0.172, gold)
        }
      } else bar(chair, [0, chainLength, 0], [0, 0.763, -0.334], 0.059, steel, 4)
      parts.push({
        name: "Bay Flyers • chair",
        g,
        animate(mesh, time) {
          const p = flyerPose(time, i)
          mesh.position.set(p.x, p.y, p.z)
          mesh.rotation.set(p.pitch, p.yaw, p.roll)
        },
      })
    }
    return parts
  },
}

export const ship: Show = {
  ...bayShip,
  radius: 24,
  draw(d) {
    const base = new Geometry(),
      frame = new Frame(base)
    const hull = new Geometry(),
      f = new Frame(hull)
    const pivot = shipPivot
    for (const s of [-1, 1]) {
      for (const tip of [-1, 1]) {
        bar(frame, [s * 5.67, 0, tip * 12.14], [s * 3.68, pivot, 0], 0.463, ocean, 7)
        bar(f, [s * 2.28, -14.82, 6.95 * tip], [s * 2.28, 0, 0], 0.208, gold, 6)
        if (d) bar(f, [s * 2.28, -14.82, 3.29 * tip], [s * 2.28, 0, 0], 0.081, rope, 5)
      }
      for (let j = -8; j <= 8; j++) {
        const rise = benchRise(j),
          y = -15.71 + rise
        f.box(s * 1.996, y, j, 0.41, 1.48, 1.058, oak, wood)
        f.box(s * 1.994, y + 1.44, j, 0.496, 0.194, 1.067, gold, plaster)
        if (d && j % 2 === 0) {
          bar(f, [s * 2.19, y + 0.78, j], [s * 2.35, y + 0.78, j], 0.642, j % 4 ? coral : navy, 12)
          f.oval([s * 2.362, y + 0.78, j], [0.173, 0.3, 0.3], gold, 8)
          if (d === 2)
            for (let i = 0; i < 8; i++)
              bulb(
                f,
                [s * 2.374, y + 0.78 + Math.sin((i * TAU) / 8) * 0.493, j + Math.cos((i * TAU) / 8) * 0.493],
                0.066,
                ivory,
              )
        }
      }
      f.box(0, -13.64, s * 8.16, 4.28, 1.55, 0.61, oak)
      bar(f, [0, -13.57, s * 8.11], [0, -10.31, s * 9.66], 0.34, gold, 7)
      f.oval([0, -10.4, s * 9.87], [0.44, 0.59, 0.86], gold, 8)
      for (const side of [-1, 1]) {
        bulb(f, [side * 0.427, -10.32, s * 9.91], 0.118, coral)
        bar(f, [side * 0.181, -10.1, s * 9.72], [side * 0.39, -9.35, s * 9.162], 0.15, ivory)
      }
    }
    for (let j = -8; j <= 8; j++) {
      const rise = benchRise(j)
      f.box(0, -15.71 + rise, j, 4.06, 0.39, 1.09, navy, wood)
      if (d && j % 2) {
        const facing = -Math.sign(j),
          rail = j + rideRail.z * facing,
          railY = shipBenchY + rise + rideRail.y
        f.box(0, -15.36 + rise, j, 3.89, 0.53, 0.71, coral, plaster)
        f.box(0, -14.84 + rise, j - facing * 0.35, 3.57, 0.71, 0.133, navy, plaster)
        bar(f, [-1.86, railY, rail], [1.86, railY, rail], 0.056, steel)
        for (const s of [-1, 1]) bar(f, [s * 1.79, -14.86 + rise, j], [s * 1.79, railY, rail], 0.044, steel)
      }
    }
    bar(frame, [-4.61, pivot, 0], [4.61, pivot, 0], 0.654, coral, 12)
    for (const s of [-1, 1]) frame.oval([s * 4.62, pivot, 0], [0.395, 1.247, 1.247], gold, 10)
    return [
      { name: "Viking Ship • gantry", g: base },
      {
        name: "Viking Ship • dragon boat",
        g: hull,
        animate(mesh, time) {
          mesh.position.y = parkDeck + pivot
          mesh.rotation.x = shipPitch(time)
        },
      },
    ]
  },
}
