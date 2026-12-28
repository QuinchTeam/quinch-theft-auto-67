// 2 is the full mesh, 1 the middle mesh and 0 the distant representation.
// Districts decide whether 0 draws a skyline or hides a dense batch.
export type Detail = 0 | 1 | 2
export const softwareRenderer = /swiftshader|llvmpipe|softpipe|microsoft basic render/i

type Distances = { near: number; middle: number }
type Profile = { gpu: Distances; software: Distances; retain: Distances }

const profiles = {
  pantalan: {
    gpu: { near: 68, middle: 187 },
    software: { near: 53, middle: 137 },
    retain: { near: 8, middle: 12 },
  },
  baguio: {
    gpu: { near: 76, middle: 240 },
    software: { near: 49, middle: 177 },
    retain: { near: 9, middle: 16 },
  },
  bgc: {
    gpu: { near: 80, middle: 315 },
    software: { near: 51, middle: 195 },
    retain: { near: 11, middle: 24 },
  },
  bgcDense: {
    gpu: { near: 80, middle: 192 },
    software: { near: 51, middle: 126 },
    retain: { near: 11, middle: 24 },
  },
  smokey: {
    gpu: { near: 38, middle: 89 },
    software: { near: 24, middle: 59 },
    retain: { near: 6, middle: 12 },
  },
  trees: {
    gpu: { near: 36, middle: 135 },
    software: { near: 14, middle: 53 },
    retain: { near: 6, middle: 12 },
  },
  meadow: {
    gpu: { near: 17, middle: 38 },
    software: { near: 9, middle: 19 },
    retain: { near: 4, middle: 6 },
  },
  thickets: {
    gpu: { near: 18, middle: 76 },
    software: { near: 12, middle: 39 },
    retain: { near: 5, middle: 8 },
  },
} satisfies Record<string, Profile>

export type LodProfile = keyof typeof profiles

export function validateLodProfile(name: string, profile: Profile) {
  const { retain } = profile
  for (const level of ["near", "middle"] as const) {
    if (!Number.isFinite(retain?.[level]) || retain[level] < 0)
      throw new Error(`${name} needs a non-negative ${level} retention distance`)
  }
  for (const mode of ["gpu", "software"] as const) {
    const range = profile[mode]
    if (
      !Number.isFinite(range?.near) ||
      range.near <= 0 ||
      !Number.isFinite(range.middle) ||
      range.middle <= range.near + retain.near
    )
      throw new Error(`${name} needs ordered near and middle distances for ${mode}`)
  }
}

// Validate every profile once, including profiles added before their first use.
for (const [name, profile] of Object.entries(profiles)) validateLodProfile(name, profile)

export function lodRanges(name: LodProfile, software: boolean) {
  const profile = profiles[name]
  return { ...(software ? profile.software : profile.gpu), retain: profile.retain }
}

export function districtDetail(
  ranges: ReturnType<typeof lodRanges>,
  distance: number,
  previous: number,
): Detail {
  if (distance < ranges.near + (previous === 2 ? ranges.retain.near : 0)) return 2
  if (distance < ranges.middle + (previous >= 1 ? ranges.retain.middle : 0)) return 1
  return 0
}
