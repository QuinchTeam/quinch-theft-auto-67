import { elevation } from "../../../shared/terrain.js"
import { lift } from "../../../shared/bgc/blocks.js"
import { summitScope } from "../../../shared/smokey/route.js"
import { liftSide, nearbyAttraction } from "../../../shared/bgc/interiors.js"
import type { Player, WorldState } from "../../../server/state.js"
import { rideGate, rideStations, waitForTrain } from "../../../shared/by-the-bay/rides.js"
import { nearbyFerry } from "../../../shared/palawan/ports.js"
import { waitForFlyers, waitForShip } from "../../../shared/by-the-bay/midway.js"

export function prompt(me: Player, state: WorldState) {
  if (me.car || me.ridingLift || me.jump || me.climbing) return
  const y = elevation(me.x, me.z) + me.lift
  if (me.ride) {
    const station = rideStations.find((g) => g.key === me.ride)!
    const wait = me.ride === "coaster" ? waitForTrain(state.parkTime) + " s"
      : me.ride === "ship" ? "Next sailing in " + waitForShip(state.parkTime) + " s"
        : me.ride === "flyers" ? "Next flight in " + waitForFlyers(state.parkTime) + " s"
          : me.ride === "carousel" ? "Next horse" : "Next cabin"
    const label = me.rideSeat < 0 ? wait + " · Cancel" : "Leave " + station.name
    return { key: "ride" as const, aboard: true, label }
  }
  const gate = rideGate(me.x, me.z, y)
  if (gate) return { key: "ride" as const, aboard: false, label: "Ride " + gate.name }
  const ferry = nearbyFerry(me.x, me.z, y)
  if (ferry && !me.recallMs && !me.dive) return { key: "ferry" as const, label: ferry.label }
  if (Math.abs(y - summitScope.y) < 1 && Math.hypot(me.x - summitScope.x, me.z - summitScope.z) < 3.8)
    return { key: "lens" as const, label: "Look through the telescope" }
  const floor = liftSide(me.x, me.z, y)
  if (floor) {
    const here = Math.abs(state.liftHeight - (floor === "roof" ? lift.rise : 0)) < 0.1
    const label = me.liftCall
      ? "Waiting for the elevator"
      : !here || state.liftMoving
        ? "Call the elevator"
        : floor === "roof"
          ? "Ride to the lobby"
          : "Ride to the sky deck"
    return { key: "lift" as const, label }
  }
  const item = nearbyAttraction(me.x, me.z, y)
  if (item?.key === "parade" && state.paradeTime) return { ...item, label: "Watch the drone show" }
  return item
}
