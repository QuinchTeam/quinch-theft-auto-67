export type Rarity = "normal" | "rare" | "legendary"
export type FishBuff = "speed" | "guard" | "strength" | "regen" | "leap"
export type Fish = {
  id: string
  name: string
  rarity: Rarity
  price: number
  heal: number
  description: string
  habitat: string
  buff?: FishBuff
  color: string
}

// Each name serves both the catch table and the unlocked journal entry.
// Keep these IDs stable across saves, even when a display name changes.
export const fishingWaters = {
  pond: "Lily Pond",
  burnham: "Burnham Lake",
  taal: "Taal Lake",
  streams: "Tinago and Pansol rivers",
  river: "Main river and Manila channel",
  shore: "Mainland shore",
  reef: "Palawan reefs and lagoons",
  sea: "Open sea",
  ocean: "Deep ocean",
} as const
export type FishingWater = keyof typeof fishingWaters

function fish(
  id: string, name: string, water: FishingWater, color: string, price: number,
  description: string, rarity: Rarity = "normal", buff?: FishBuff,
): Fish {
  const heal = { normal: 120, rare: 220, legendary: 400 }[rarity]
  return { id, name, color, price, heal, description, rarity, habitat: fishingWaters[water], buff }
}

export const fishSpecies: readonly Fish[] = [
  fish("carp", "Common carp", "burnham", "#dda254", 12,
    "Two pairs of whiskers help it feel for food in the mud."),
  fish("tilapia", "Nile tilapia", "pond", "#8cb5ac", 9,
    "The mother shelters her eggs and newly hatched young in her mouth."),
  fish("barb", "Silver barb", "streams", "#c3d8d4", 11,
    "Its silver scales can catch the light with a hint of gold."),
  fish("perch", "Climbing perch", "pond", "#b3b663", 10,
    "An organ above the gills lets it breathe air in stagnant water."),
  fish("snakehead", "Striped snakehead", "taal", "#9caa67", 13,
    "It waits in cover and lunges at prey with a wide, toothy mouth."),
  fish("catfish", "Walking catfish", "streams", "#8c92b0", 12,
    "It braces on its front fins to wriggle over wet ground."),
  fish("milkfish", "Milkfish", "river", "#7abed4", 10,
    "Known as bangus in the Philippines, it grazes on mats of algae."),
  fish("mullet", "Flathead grey mullet", "river", "#9cbad0", 8,
    "It sifts algae and scraps of organic matter from the bottom."),
  fish("ponyfish", "Common ponyfish", "shore", "#f1d88d", 9,
    "Glowing bacteria live in a light organ around its throat."),
  fish("scad", "Round scad", "sea", "#95d6ce", 14,
    "Schools flash silver as they turn, hiding their blue-green backs."),
  fish("mackerel", "Indian mackerel", "sea", "#5cbcaf", 15,
    "Comb-like structures in its gills strain plankton from the water."),
  fish("sardine", "Bali sardine", "shore", "#79add8", 8,
    "This small schooling fish feeds on drifting plankton."),
  fish("chromis", "Blue-green chromis", "reef", "#54e2cd", 12,
    "A whole school can vanish into the branches of a coral colony."),
  fish("sergeant", "Indo-Pacific sergeant", "reef", "#f5d262", 13,
    "Five dark bars cross its yellow and silver sides."),
  fish("flyingfish", "Two-wing flyingfish", "ocean", "#6dc4f3", 16,
    "It spreads its long front fins to glide above the waves."),

  fish("trout", "Rainbow trout", "burnham", "#ef9893", 40,
    "A pink stripe runs beneath the dark spots on its back.", "rare"),
  fish("tawilis", "Tawilis", "taal", "#a2dce7", 48,
    "This freshwater sardine occurs naturally only in Taal Lake.", "rare"),
  fish("archerfish", "Banded archerfish", "river", "#e3cd87", 35,
    "It shoots jets of water to knock insects off branches.", "rare"),
  fish("gourami", "Giant gourami", "pond", "#eab585", 30,
    "It weaves strands of plant material into a nest for its eggs.", "rare"),
  fish("barramundi", "Barramundi", "streams", "#b2d0c4", 43,
    "Many start life as males and become females as they grow.", "rare"),
  fish("golden", "Golden trevally", "shore", "#ffbd36", 44,
    "Striped golden juveniles sometimes swim alongside larger animals.", "rare"),
  fish("angelfish", "Emperor angelfish", "reef", "#4d96eb", 52,
    "Young fish wear rings of blue and white that turn into stripes with age.", "rare"),
  fish("bluefin", "Bluefin trevally", "reef", "#478cde", 50,
    "Electric blue fins and tiny blue spots stand out on a silver body.", "rare"),
  fish("mahi", "Mahi-mahi", "sea", "#a8df58", 55,
    "Its bright gold, green and blue colors can change in seconds.", "rare"),
  fish("yellowfin", "Yellowfin tuna", "ocean", "#f6d23e", 60,
    "Large adults trail two long yellow fins shaped like sickles.", "rare"),

  fish("eel", "Giant mottled eel", "streams", "#aea169", 125,
    "Adults leave freshwater and travel out to sea to spawn.", "legendary", "regen"),
  fish("grouper", "Giant grouper", "reef", "#bc8f68", 155,
    "This massive reef fish can grow more than two metres long.", "legendary", "guard"),
  fish("trevally", "Giant trevally", "shore", "#c6d8e5", 140,
    "It rushes schools of smaller fish, sometimes hunting in a group.", "legendary", "leap"),
  fish("sailfish", "Indo-Pacific sailfish", "sea", "#6d84df", 175,
    "It raises its tall dorsal fin as it herds smaller fish.", "legendary", "speed"),
  fish("marlin", "Blue marlin", "ocean", "#537ed2", 200,
    "It swings its spear-like bill to stun prey before swallowing it.", "legendary", "strength"),
]

const byId = new Map(fishSpecies.map((fish) => [fish.id, fish]))

export function fishById(id: string) {
  return byId.get(id)
}
