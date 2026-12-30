// A score lasts tens of seconds. Hold it only while its source is alive.
// Short effect banks share a byte-bounded least-recently-used cache.
export class SoundBuffers {
  private readonly cache = new Map<string, AudioBuffer>()
  private readonly loading = new Map<string, Promise<AudioBuffer | undefined>>()
  private readonly failed = new Map<string, number>()
  private readonly abort = new AbortController()
  private bytes = 0

  constructor(
    private readonly context: BaseAudioContext,
    private readonly url: (id: string) => string | undefined,
    private readonly budget = 24 * 1024 * 1024,
  ) {}

  get(id: string) {
    const hit = this.cache.get(id)
    if (hit) {
      this.cache.delete(id)
      this.cache.set(id, hit)
    }
    return hit
  }

  async load(id: string) {
    const hit = this.get(id)
    if (hit) return hit
    const pending = this.loading.get(id)
    if (pending) return pending
    const path = this.url(id)
    if (!path || this.abort.signal.aborted || (this.failed.get(id) ?? 0) > performance.now()) return
    const job = this.fetch(id, path)
    this.loading.set(id, job)
    try {
      return await job
    } finally {
      this.loading.delete(id)
    }
  }

  private async fetch(id: string, path: string) {
    const { signal } = this.abort
    try {
      const response = await fetch(path, { signal })
      if (!response.ok || signal.aborted) throw new Error("Missing game sound")
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer())
      if (signal.aborted) return
      if (id.startsWith("fx.")) {
        this.cache.set(id, buffer)
        this.bytes += buffer.length * buffer.numberOfChannels * 4
        for (const [key, entry] of this.cache) {
          if (this.bytes <= this.budget) break
          this.bytes -= entry.length * entry.numberOfChannels * 4
          this.cache.delete(key)
        }
      }
      return buffer
    } catch {
      // A broken asset must not retry at the simulation tick rate.
      this.failed.set(id, performance.now() + 30_000)
    }
  }

  dispose() {
    this.abort.abort()
    this.cache.clear()
    this.loading.clear()
    this.failed.clear()
    this.bytes = 0
  }
}
