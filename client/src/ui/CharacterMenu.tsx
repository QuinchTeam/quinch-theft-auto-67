import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react"
import { Check, Mars, RotateCw, ScanFace, UserRound, Venus, X } from "lucide-react"
import { characters, type Character } from "../../../shared/characters.js"
import { characterPreview } from "../characters/preview.js"
import "./character-menu.css"

type Props = {
  open: boolean
  active: Character
  onChoose: (name: Character) => void
  onClose: () => void
}

function Mountains() {
  return (
    <svg
      className="character-landscape"
      aria-hidden="true"
      viewBox="0 0 320 440"
      preserveAspectRatio="xMidYMax slice"
    >
      <g fill="none" stroke="currentColor" strokeWidth="0.85">
        <circle cx="160" cy="161" r="117" />
        <circle cx="160" cy="161" r="123" strokeDasharray="1 6" />
        {Array.from({ length: 32 }, (_, i) => (
          <path key={i} transform={`rotate(${11.25 * i} 160 161)`} d={i % 4 ? "M160 34v16" : "M160 26v34"} />
        ))}
      </g>
      <g fill="currentColor">
        <path d="m53 79 2 7 7 2-7 2-2 7-2-7-7-2 7-2zM255 166l3 10 9 3-9 3-3 10-3-10-9-3 9-3zM243 49l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" />
        <path
          d="m0 256 34-23 9 3 38-50 43 53 37 13 22 25 32-14 37-38 14 9 33-43 21 23v180H0z"
          opacity=".26"
        />
      </g>
      <path fill="#102a40" opacity=".25" d="m0 236 54 45 39-16 59 56 28-29 32 10 34-45 25-7 49-46v218H0z" />
      <path
        fill="#082b32"
        opacity=".43"
        d="m0 279 37 18 22 35 34-1 34 26 39-9 37 12 43-34 36-8 38-34v156H0z"
      />
      <path fill="#07202a" opacity=".42" d="m0 353 82 26 60-6 109 4 69-27v90H0z" />
      <ellipse fill="#031415" opacity=".48" cx="160" cy="425" rx="78" ry="9" />
    </svg>
  )
}

type Preview = ReturnType<typeof characterPreview>

function PreviewTools({ preview }: { preview: RefObject<Preview | null> }) {
  const [portrait, setPortrait] = useState(false)
  function toggleZoom() {
    preview.current?.portrait(!portrait)
    setPortrait(!portrait)
  }
  return (
    <div className="character-tools">
      <button onClick={toggleZoom}>
        {portrait ? <UserRound /> : <ScanFace />}
        {portrait ? "Full outfit" : "Portrait"}
      </button>
      <button onClick={() => preview.current?.rotate()}>
        <RotateCw /> Rotate
      </button>
      <span>
        <kbd>←</kbd>
        <kbd>→</kbd> Browse <kbd>Enter</kbd> Play
      </span>
    </div>
  )
}

export function CharacterMenu({ open, active, onChoose, onClose }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const preview = useRef<Preview | null>(null)
  const cards = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => {
    if (!open) return
    const stage = (preview.current ??= characterPreview())
    stage.open(
      container.current!,
      cards.current.map((card) => card!),
    )
    return () => stage.close()
  }, [open])
  useEffect(() => {
    return () => {
      preview.current?.dispose()
      preview.current = null
    }
  }, [])
  if (!open) return null
  function navigate(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === "Tab") {
      const buttons = event.currentTarget.querySelectorAll("button")
      const first = buttons[0]
      const last = buttons[buttons.length - 1]
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
      return
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault()
      const index = cards.current.findIndex((button) => button === document.activeElement)
      const from = index < 0 ? characters.indexOf(active) : index
      const direction = event.key === "ArrowRight" ? 1 : -1
      cards.current[(from + direction + characters.length) % characters.length]?.focus()
    }
  }

  return (
    <div className="veil character-veil">
      <div
        className="character-menu"
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-title"
        onKeyDown={navigate}
      >
        <button className="character-close" aria-label="Close character menu" onClick={onClose}>
          <X />
        </button>
        <header>
          <img src="/assets/ui/crest.svg" alt="" />
        </header>
        <h2 id="character-title">Choose your character</h2>
        <div className="characters" ref={container}>
          {characters.map((name, i) => {
            const Gender = name === "Quinch" ? null : name === "Camie" ? Venus : Mars
            return (
              <button
                key={name}
                ref={(node) => {
                  cards.current[i] = node
                }}
                className="character-card"
                autoFocus={active === name}
                aria-pressed={active === name}
                aria-label={name}
                onClick={() => onChoose(name)}
              >
                <Mountains />
                {active === name && (
                  <span className="current-character">
                    <Check /> Current
                  </span>
                )}
                <span className="character-name">
                  {name}
                  {Gender && <Gender aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </div>
        <PreviewTools preview={preview} />
      </div>
    </div>
  )
}
