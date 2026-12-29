import { useLayoutEffect, useRef } from "react"

// The opaque native progress fill masks the part of the old bar that remains.
// Show the lost segment underneath it, including a short burst of rapid hits.
const trails = new WeakMap<HTMLProgressElement, { start: number; value: number }>()

export function flashLoss(bar: HTMLProgressElement, before: number, shield = false) {
  const now = performance.now()
  let trail = trails.get(bar)
  if (!trail || now - trail.start > 400) {
    trail = { start: now, value: before }
    trails.set(bar, trail)
  }
  trail.value = Math.max(trail.value, before)
  bar.style.setProperty("--previous-fill", Math.min(100, (100 * trail.value) / bar.max) + "%")
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  const color = shield ? "#85ceff" : "#ff373d"
  bar.animate(
    [
      { "--loss": color, filter: reduced ? "none" : "brightness(1.7) drop-shadow(0 0 3px " + color + ")" },
      { "--loss": color, filter: "none", offset: 0.28 },
      { "--loss": "transparent", filter: "none" },
    ],
    reduced ? 320 : 680,
  )
}

type Meter = {
  label: string
  value: number
  max: number
  hits?: number
  shield?: boolean
}

export function VitalMeter({ label, value, max, hits, shield }: Meter) {
  const bar = useRef<HTMLProgressElement>(null)
  const prior = useRef({ value, hits })
  useLayoutEffect(() => {
    const old = prior.current
    // Losing a borrowed max-health bonus is not a hit. Bosses have no bonuses.
    if (value < old.value && (hits === undefined || hits !== old.hits)) {
      flashLoss(bar.current!, old.value, shield)
    }
    prior.current = { value, hits }
  }, [value, hits, shield])
  return <progress ref={bar} className={shield ? "shield-meter" : undefined} aria-label={label} max={max} value={value} />
}
