import type { PointerEvent } from "react"

// Mobile browsers can skip click for a second finger while the first
// holds the movement pad. Keep the normal click for mouse and keyboard.
export function secondFinger(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType === "touch" && !event.isPrimary) event.currentTarget.click()
}
