import { fabric } from "./fabric.js"
import { anchorsSolids } from "./anchors.js"
import { arcadeSolids } from "./arcade.js"
import { terminalSolids } from "./terminal.js"
import { shuttleSolids } from "./shuttle.js"
import { seasideSolids } from "./seaside.js"
import { cinemaSolids } from "./cinema.js"
import { entertainmentSolids } from "./entertainment.js"
import { rinkSolids } from "./rink.js"
import { skySolids } from "./sky.js"
import { galleries } from "./galleries.js"
import { boulevard } from "./boulevard.js"
import { baywalk } from "./baywalk.js"
import { parking } from "./parking.js"
import { retail } from "./retail.js"

const complex = fabric()
galleries(complex)
boulevard(complex)
baywalk(complex)
parking(complex)
retail(complex)
export const { pieces, solids: mallSolids, flights, roadTop: mallDeck } = complex
mallSolids.push(
  ...anchorsSolids,
  ...cinemaSolids,
  ...skySolids,
  ...entertainmentSolids,
  ...rinkSolids,
  ...arcadeSolids,
  ...terminalSolids,
  ...seasideSolids,
  ...shuttleSolids,
)
