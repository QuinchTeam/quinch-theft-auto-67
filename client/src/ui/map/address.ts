import { mallAddress } from "./mall-directory.js"
import { manilaAddress } from "./manila-map.js"
import { mountainAddress } from "./smokey-map.js"
import { metroAddress } from "./bgc-map.js"
import { palawanAddress } from "./palawan-map.js"
import { baguioAddress } from "./baguio-map.js"
import { addressAt } from "./pantalan-map.js"
import { provinceAddress } from "./province-map.js"

// The HUD and score must agree about which floor and district the player occupies.
export function worldAddress(x: number, z: number, level: number, lift: number, dive: number) {
  return mallAddress(x, z, level) ??
    manilaAddress(x, z, level) ??
    mountainAddress(x, z, level) ??
    metroAddress(x, z, lift) ??
    palawanAddress(x, z, dive) ??
    baguioAddress(x, z) ??
    addressAt(x, z, lift) ??
    provinceAddress(x, z)
}

export type Address = ReturnType<typeof worldAddress>
