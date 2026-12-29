import { farms, type ProvinceSite } from "./sites.js"
import { provinceFlora } from "./flora.js"
import { wayside } from "./wayside.js"
import { fishing } from "./fishing.js"
import { adornments } from "./adornments.js"
import { basalt } from "./basalt.js"
import { transmission } from "./transmission.js"

export const provinceSites: ProvinceSite[] = [
  ...farms,
  ...provinceFlora,
  ...wayside,
  ...fishing,
  ...adornments,
  ...basalt,
  ...transmission,
]
