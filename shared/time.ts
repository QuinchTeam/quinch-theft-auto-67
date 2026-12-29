// One 24-hour day fits in a small integer on the existing 20 Hz room patch.
// Derive it from the server epoch so an empty room can sleep through sunrise.
export const tickMs = 50
export const ticksPerDay = 24_000
export const dayMs = ticksPerDay * tickMs

export function dayTick(serverMs: number) {
  return Math.floor((serverMs % dayMs) / tickMs)
}

export function minuteOfDay(tick: number) {
  return Math.floor((tick * 1_440) / ticksPerDay)
}

export function clockLabel(minute: number) {
  const hour = Math.floor(minute / 60)
  return `${hour % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`
}
