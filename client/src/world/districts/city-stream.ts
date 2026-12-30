import type { MeshBuffers } from "../../rendering/geometry.js"

type District = "metro" | "bgc"
export type CityRequest = { id: number; district: District; index: number; detail: 1 | 2 }
export type CityResult = "ready" | { id: number; buffers: MeshBuffers }
export type CityBlock = {
  index: number
  distance: number
  target: CityRequest["detail"] | "skyline" | 0 | -1
  job?: { detail: 1 | 2; buffers?: MeshBuffers }
}
export type CityStream = NonNullable<ReturnType<typeof prepareCities>>

// Retain the displayed mesh until its replacement is ready. Each job belongs
// to a single transition. A reversal or teleport drops the block's reference
// so even a late worker reply can never replace a more recent level.
export function prepareCities(
  signal: AbortSignal,
  spawn?: { x: number; z: number },
  createWorker?: () => Worker,
) {
  if (signal.aborted || !createWorker) return
  const makeWorker = createWorker
  const pending = new Map<number, NonNullable<CityBlock["job"]>>()
  let worker: Worker | undefined
  let sequence = 0, progress = 0, stopped = false, loaded = false
  function stop() {
    stopped = true
    worker?.terminate()
    pending.clear()
    signal.removeEventListener("abort", stop)
  }
  function start() {
    try {
      worker = makeWorker()
    } catch {
      stop()
      return
    }
    const thread = worker
    thread.onmessage = ({ data }: MessageEvent<CityResult>) => {
      if (data === "ready") {
        loaded = true
        return
      }
      const job = pending.get(data.id)
      if (!job) return
      job.buffers = data.buffers
      pending.delete(data.id)
      progress = performance.now()
    }
    thread.onerror = (event) => {
      event.preventDefault()
      stop()
    }
    thread.onmessageerror = stop
    signal.addEventListener("abort", stop, { once: true })
  }
  // A saved position near the cities can warm their builders while terrain
  // loads. Elsewhere the optional bundle waits until a detailed block is due.
  if (spawn && spawn.z >= 500 && spawn.z <= 2100 && Math.abs(spawn.x) <= 2000) start()
  // The inexpensive skyline and the ground at a fresh spawn remain available
  // immediately. Bound both outstanding work and completed buffer lookahead.
  return (district: District, line: CityBlock[], jump: boolean) => {
    if (stopped || signal.aborted) return true
    if (!worker && (line[0]?.target === 1 || line[0]?.target === 2)) start()
    // Slow downloads and startup compilation must never block the skyline.
    if (!worker || !loaded) return true
    if (pending.size && performance.now() - progress > 2000) {
      stop()
      return true
    }
    let ready = true
    for (let i = 0; i < Math.min(4, line.length); i++) {
      const block = line[i]
      const detail = block.target
      if ((detail !== 1 && detail !== 2) || (jump && block.distance <= 32)) continue
      if (!block.job && pending.size < 4) {
        try {
          const id = ++sequence
          if (!pending.size) progress = performance.now()
          block.job = { detail }
          pending.set(id, block.job)
          worker.postMessage({ id, district, index: block.index, detail } satisfies CityRequest)
        } catch {
          stop()
          return true
        }
      }
      if (i === 0 && !block.job?.buffers) ready = false
    }
    return ready
  }
}
