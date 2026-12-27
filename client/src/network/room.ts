import type { Room } from "@colyseus/sdk"
import type { WorldState } from "../../../server/state.js"

export type WorldConnection = Room<unknown, WorldState>
