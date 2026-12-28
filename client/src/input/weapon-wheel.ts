import type { Weapon } from "../../../shared/actions.js"

export const weaponNames = ["Unarmed", "Bow", "Sword", "AK-47", "Wand", "Claymore", "Bomb"] as const
export const slots = [0, 1, 2, 3, 4, 5, 6] as const satisfies readonly Weapon[]
export const slotAngle = (Math.PI * 2) / slots.length

// The first sector points north. Both the SVG and the pointer use the same
// half-sector boundaries, including the wrap across the twelve o'clock line.
export function weaponAt(x: number, y: number) {
  const slot = Math.round(Math.atan2(x, -y) / slotAngle)
  return slots[(slot + slots.length) % slots.length]
}

export type WheelState = { equipped: Weapon; selected: Weapon; held: boolean }

export class WheelGesture {
  private x = 0
  private y = 0
  private choice: Weapon | null | undefined
  state: WheelState

  constructor(
    equipped: Weapon,
    held: boolean,
    private show: (state: WheelState) => void,
  ) {
    this.state = { equipped, selected: equipped, held }
    show(this.state)
  }

  select(weapon: Weapon) {
    this.choice = weapon
    if (weapon === this.state.selected) return
    this.state = { ...this.state, selected: weapon }
    this.show(this.state)
  }

  cycle(direction: number) {
    this.select(slots[(this.state.selected + direction + slots.length) % slots.length])
  }

  // A locked pointer sends deltas only. Keep the virtual stick short so
  // one flick in the opposite direction can always reach the other side.
  flick(dx: number, dy: number) {
    this.x += dx
    this.y += dy
    const radius = Math.hypot(this.x, this.y)
    if (radius < 18) {
      if (this.choice !== undefined) this.choice = null
      return
    }
    const scale = Math.min(1, 82 / radius)
    this.x *= scale
    this.y *= scale
    this.select(weaponAt(this.x, this.y))
  }

  release() {
    // A flick chooses a weapon. Returning to center cancels. With no
    // direction, keep the wheel open even if a slow frame delayed keyup.
    if (this.choice !== undefined) return this.choice
    this.state = { ...this.state, held: false }
    this.show(this.state)
    return undefined
  }
}
