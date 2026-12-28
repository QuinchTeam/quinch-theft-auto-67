import { useEffect, useState } from "react"
import { WORLD_NAME } from "../../../shared/world-info.js"

const stages = {
  game: "Loading game files",
  room: "Connecting to the server",
  map: "Drawing the island map",
  terrain: "Preparing land and water",
  trees: "Growing the forest",
  streets: "Painting streets and signs",
  districts: "Building neighborhoods",
  light: "Setting the light and shadows",
  view: "Preparing your first view",
}
const steps = Object.keys(stages)

export type LoadingStage = keyof typeof stages

export function WorldLoading({ stage }: { stage: LoadingStage }) {
  const current = steps.indexOf(stage) + 1
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    // Let slow devices keep loading. A fresh navigation also works when
    // the game module or the room connection itself never finishes.
    const timer = window.setTimeout(() => setSlow(true), 15_000)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <>
      <h2>Entering {WORLD_NAME}</h2>
      <div className="loading-step">
        <span role="status">{stages[stage]}…</span>
        <span aria-hidden="true">{current} / {steps.length}</span>
      </div>
      <div
        className="loading-track"
        role="progressbar"
        aria-label="World loading"
        aria-valuetext={`${stages[stage]}, step ${current} of ${steps.length}`}
        aria-valuenow={current - 1}
        aria-valuemin={0}
        aria-valuemax={steps.length}
      >
        <div style={{ transform: `scaleX(${(current - 1) / steps.length})` }} />
      </div>
      {slow ? (
        <p className="loading-help">Still loading. <a href="/">Back to title</a></p>
      ) : (
        <>
          <p className="loading-tip">Press <kbd>M</kbd> to open the island map.</p>
          <p className="loading-tip touch-tip">Tap the minimap to open the menu.</p>
        </>
      )}
    </>
  )
}
