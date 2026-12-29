import { memo, useEffect, useLayoutEffect, useRef, useState } from "react"
import { AudioLines, Crown, LogIn, LogOut, MessageCircle, Mic, MicOff, Send, Swords, UserX } from "lucide-react"
import { chatLength, idleWarningMs } from "../../../shared/social.js"
import type { ChatLine } from "../../../server/state.js"
import type { ChatMode } from "../input/bindings.js"
import type { WorldConnection } from "../network/room.js"
import type { MicState } from "../voice/index.js"
import "./chat.css"

const events = {
  joined: [LogIn, "joined"],
  left: [LogOut, "left"],
  kicked: [UserX, "was kicked for inactivity"],
} as const

function Line({ line }: { line: ChatLine }) {
  if (line.kind === "boss") {
    return (
      <p className="chat-event victory">
        <Crown aria-hidden="true" /> <bdi>{line.name}</bdi> defeated <bdi>{line.text}</bdi>
      </p>
    )
  }
  if (line.kind === "kill") {
    return (
      <p className="chat-event kill">
        <Swords aria-hidden="true" /> <bdi>{line.name}</bdi> killed <bdi>{line.text}</bdi>
      </p>
    )
  }
  if (line.kind === "message") {
    return (
      <p>
        <bdi className="sender">{line.name}</bdi> <bdi>{line.text}</bdi>
      </p>
    )
  }
  const [Icon, label] = events[line.kind]
  return (
    <p className={"chat-event " + line.kind}>
      <Icon aria-hidden="true" /> <bdi>{line.name}</bdi> {label}
    </p>
  )
}

type VoiceProps = { mic: MicState; speaking: boolean; toggleMic: () => void }

export function Microphone({ mic, speaking, toggleMic, menu, typing }: VoiceProps & { menu?: boolean; typing?: boolean }) {
  const live = mic === "live"
  const talking = live && speaking
  const pending = mic === "pending"
  const action = pending ? "Cancel microphone request" : live ? "Mute microphone" : "Unmute microphone"
  const Icon = talking ? AudioLines : live ? Mic : MicOff
  const status = pending ? "Cancel" : talking ? "Speaking" : live ? "Mic on" : "Muted"
  return (
    <button
      type="button"
      className="mic-toggle"
      tabIndex={menu ? 0 : -1}
      aria-label={action}
      aria-keyshortcuts={typing ? undefined : "T"}
      title={action}
      data-mic={mic}
      onClick={toggleMic}
    >
      <Icon aria-hidden="true" />
      {!menu && !typing && <kbd>T</kbd>}
      {!typing && (menu ? action : status)}
    </button>
  )
}

type Props = VoiceProps & {
  room: WorldConnection
  mode: ChatMode
  write: () => void
  close: () => void
}

function IdleWarning() {
  const [seconds, setSeconds] = useState(idleWarningMs / 1000)
  useEffect(() => {
    const deadline = performance.now() + idleWarningMs
    const timer = window.setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((deadline - performance.now()) / 1000)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <p role="alert" className="idle-warning">
      Disconnecting in <span aria-live="off">{seconds}s</span>
      <small>Move or press a key to stay.</small>
    </p>
  )
}

export const Chat = memo(function Chat({ room, mode, write, close, mic, speaking, toggleMic }: Props) {
  const [lines, setLines] = useState<[string, ChatLine][]>([])
  const [idle, setIdle] = useState(false)
  const [rejected, setRejected] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  useEffect(() => {
    let previous = -1
    let timer: number | undefined
    function update() {
      if (!room.state?.chat || room.state.chatSequence === previous) return
      previous = room.state.chatSequence
      setLines(Array.from(room.state.chat.entries()))
    }
    update()
    room.onStateChange(update)
    const removeWarning = room.onMessage("idle", (warn: boolean) => setIdle(warn))
    const removeRejection = room.onMessage("chat-rejected", () => {
      setRejected(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setRejected(false), 2500)
    })
    return () => {
      room.onStateChange.remove(update)
      removeWarning()
      removeRejection()
      window.clearTimeout(timer)
    }
  }, [room])

  useLayoutEffect(() => {
    if (!mode) follow.current = true
  }, [mode])
  useLayoutEffect(() => {
    const feed = log.current!
    if (follow.current) feed.scrollTop = feed.scrollHeight
  }, [lines, mode])
  useLayoutEffect(() => {
    const feed = log.current!
    // Rotating a phone reflows old lines without a new message arriving.
    const resize = new ResizeObserver(() => {
      if (follow.current) feed.scrollTop = feed.scrollHeight
    })
    resize.observe(feed)
    return () => resize.disconnect()
  }, [])

  return (
    <>
      <aside className="chat" aria-label="Global chat">
        <div
          className="chat-feed"
          role="log"
          aria-label="World messages"
          aria-relevant="additions"
          ref={log}
          tabIndex={-1}
          onScroll={({ currentTarget: feed }) => {
            follow.current = feed.scrollHeight - feed.clientHeight - feed.scrollTop < 3
          }}
        >
          {lines.map(([id, line]) => (
            <Line key={id} line={line} />
          ))}
        </div>
        {rejected && <p role="status">Message not sent. Wait a moment and try again.</p>}
        {mode === "write" ? (
          <form
            className="chat-write"
            onSubmit={(event) => {
              event.preventDefault()
              const message = String(new FormData(event.currentTarget).get("message")).trim()
              if (message) {
                follow.current = true
                room.send("chat", message)
              }
              close()
            }}
          >
            <input
              name="message"
              autoFocus
              autoComplete="off"
              aria-label="Message everyone"
              placeholder="Message everyone…"
              enterKeyHint="send"
              maxLength={chatLength}
            />
            <button type="submit" aria-label="Send message">
              <Send />
            </button>
            {(mic === "live" || mic === "pending") && <Microphone mic={mic} speaking={speaking} toggleMic={toggleMic} typing />}
          </form>
        ) : (
          <div className="chat-actions">
            <button className="chat-hint" type="button" tabIndex={-1} onClick={write} aria-label="Open chat">
              <MessageCircle aria-hidden="true" />
              <span>
                <kbd>Enter</kbd>{" "}
              </span>
              Chat
              <span>
                <kbd>Alt</kbd> Scroll
              </span>
            </button>
            <Microphone mic={mic} speaking={speaking} toggleMic={toggleMic} />
          </div>
        )}
        {mic === "blocked" && <p role="status">Mic blocked. Allow microphone access in site settings.</p>}
        {mic === "unavailable" && <p role="status">Microphone unavailable. You’re muted.</p>}
      </aside>
      {idle && <IdleWarning />}
    </>
  )
})
