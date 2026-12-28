export const parkDeck = 8.055
export const moaEye = { x: 2362, z: 1380, name: "MOA Eye" }
export const bayCoaster = { x: 2356, z: 1178, name: "Bay Coaster" }
export const bayCarousel = { x: 2351, z: 1460, name: "Seaside Carousel" }
export const bayShip = { x: 2361, z: 1522, name: "Viking Ship" }
export const baySwing = { x: 2359, z: 1288, name: "Bay Flyers" }
// Hand positions in the local frame of a seat with a lap bar.
export const rideRail = { x: 0.177, y: 0.858, z: 0.473 }

export const rideStations = [
  { x: 2349, z: moaEye.z, key: "eye", name: moaEye.name },
  { x: 2326, z: bayCoaster.z, key: "coaster", name: bayCoaster.name },
  { x: 2335, z: bayCarousel.z, key: "carousel", name: bayCarousel.name },
  { x: 2350, z: bayShip.z, key: "ship", name: bayShip.name },
  { x: 2342, z: baySwing.z, key: "flyers", name: baySwing.name },
] as const
export type RideKey = (typeof rideStations)[number]["key"]
