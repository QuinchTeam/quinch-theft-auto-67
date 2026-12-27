import { EventEmitter } from "node:events"
import { Clock, ClientState } from "@colyseus/core"
import { WebSocketClient } from "@colyseus/ws-transport/WebSocketClient"

// The Workers clock can stand still between network events. Keep the 20 Hz
// simulation and its input timeouts advancing even when everyone is quiet.
export class GameClock extends Clock {
  constructor() {
    super()
    this.now = () => Math.max(this.currentTime + 50, Date.now())
  }
}

// Colyseus handles the binary protocol, message rate limits and seat lifecycle.
// Adapt the small subset of Node's ws interface used by its WebSocketClient.
export class GameSocket extends EventEmitter {
  readonly client: WebSocketClient
  private readonly deadline: ReturnType<typeof setTimeout>

  constructor(private socket: WebSocket, sessionId: string) {
    super()
    this.client = new WebSocketClient(sessionId, this as unknown as ConstructorParameters<typeof WebSocketClient>[1])
    this.deadline = setTimeout(() => {
      if (this.client.state === ClientState.JOINING) this.close(4001, "Join timed out")
    }, 15_000)
  }

  get readyState() {
    return this.socket.readyState
  }

  send(bytes: Uint8Array, _options: unknown, callback?: (error?: Error) => void) {
    try {
      this.socket.send(Uint8Array.from(bytes))
    } catch {
      this.close(1011, "Send failed")
      callback?.(new Error("Connection lost"))
      return
    }
    callback?.()
  }

  receive(data: string | ArrayBuffer) {
    if (typeof data === "string" || !data.byteLength || data.byteLength > 16_384) {
      return this.close(1009, "Invalid game frame")
    }
    this.emit("message", Buffer.from(data))
    if (this.client.state === ClientState.JOINED) clearTimeout(this.deadline)
  }

  close(code = 1000, reason = "") {
    if (this.socket.readyState === WebSocket.OPEN) this.socket.close(code, reason)
  }

  disconnected(code: number, reason: string) {
    clearTimeout(this.deadline)
    this.emit("close", code, reason)
  }
}
