import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react"

type Props = {
  name: string
  className: string
  children: ReactNode
}

// Keep keyboard navigation inside the active menu, including after a tab
// replaces the button that had focus. Radio groups have a single tab stop.
export function GameDialog({ name, className, children }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = panel.current!
    const active = document.activeElement
    if (!root.contains(active) || active?.matches('[role="tab"][aria-selected="false"]')) {
      const initial = root.querySelector<HTMLElement>('[aria-selected="true"]') ?? root.querySelector("button:enabled")
      initial?.focus({ preventScroll: true })
    }
  }, [name])

  function cycle(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || event.defaultPrevented || event.metaKey || event.altKey || event.ctrlKey) return
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'button:enabled, summary, select:enabled, input:enabled:not([type=radio]), input:checked, [tabindex="0"]',
    )).filter((node) => node.tabIndex >= 0 && node.getClientRects().length)
    const first = items[0], last = items.at(-1)
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const target = event.shiftKey ? last : first
      target?.focus()
    }
  }

  return (
    <div className="veil game-veil">
      <div ref={panel} role="dialog" aria-modal="true" aria-label={name} className={"pixel-panel " + className} onKeyDown={cycle}>
        {children}
      </div>
    </div>
  )
}
