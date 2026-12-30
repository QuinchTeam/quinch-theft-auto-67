import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react"
import { overview, project, transformView, type Camera, type MapSize, type ScreenPoint } from "./map-view.js"

const pixels = (e: WheelEvent, height: number) =>
  e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1)

function gesture(points: Map<number, ScreenPoint>) {
  const [a, b] = points.values()
  return b
    ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
    : { ...a, span: 0 }
}

export function useMapView(initial: Camera = overview) {
  const surface = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<MapSize>({ width: 1, height: 1 })
  const [position, setPosition] = useState<Camera>(initial)
  const view = useMemo(() => project(size, position), [size, position])
  const drag = useRef({ points: new Map<number, ScreenPoint>(), moved: false, origin: { x: 0, y: 0 } })

  useLayoutEffect(() => {
    const el = surface.current!
    function resize() {
      const width = el.clientWidth, height = el.clientHeight
      if (!width || !height) return
      setSize((last) => last.width === width && last.height === height ? last : { width, height })
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const el = surface.current!
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const box = el.getBoundingClientRect()
      const at = { x: e.clientX - box.left, y: e.clientY - box.top }
      const delta = pixels(e, size.height) * (e.ctrlKey ? 0.009 : 0.0028)
      const factor = Math.exp(Math.max(-0.8, Math.min(0.8, -delta)))
      setPosition((previous) => transformView(project(size, previous), at, at, factor))
    }
    el.addEventListener("wheel", wheel, { passive: false })
    return () => el.removeEventListener("wheel", wheel)
  }, [size])

  function zoom(factor: number) {
    const at = { x: size.width / 2, y: size.height / 2 }
    setPosition((previous) => transformView(project(size, previous), at, at, factor))
  }

  function local(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  function start(e: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (e.button !== 0 || state.points.size >= 2) return
    const point = local(e)
    if (!state.points.size) {
      state.moved = false
      state.origin = point
    } else state.moved = true
    state.points.set(e.pointerId, point)
    // Keep a tap on a label native. Once it becomes a drag, the stable
    // surface takes capture so labels can disappear during panning.
    const surface = e.currentTarget
    const target = (e.target as Element).closest("button, canvas") ?? surface
    if (state.points.size > 1) {
      for (const id of state.points.keys()) surface.setPointerCapture(id)
    } else target.setPointerCapture(e.pointerId)
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state.points.has(e.pointerId)) return
    const point = local(e)
    if (!state.moved && Math.hypot(point.x - state.origin.x, point.y - state.origin.y) < 5) return
    state.moved = true
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.dataset.dragging = "true"
    const before = gesture(state.points)
    state.points.set(e.pointerId, point)
    const after = gesture(state.points)
    const factor = before.span ? after.span / before.span : 1
    setPosition((previous) => transformView(project(size, previous), before, after, factor))
  }

  function end(e: PointerEvent<HTMLDivElement>) {
    if (e.type === "lostpointercapture" && e.target !== e.currentTarget) return
    drag.current.points.delete(e.pointerId)
    if (!drag.current.points.size) delete e.currentTarget.dataset.dragging
  }

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const step = Math.min(size.width, size.height) * 0.22
    const dx = e.key === "ArrowLeft" ? step : e.key === "ArrowRight" ? -step : 0
    const dy = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0
    if (dx || dy) {
      setPosition((previous) => transformView(project(size, previous), { x: 0, y: 0 }, { x: dx, y: dy }, 1))
    } else if (e.key === "+" || e.key === "=") zoom(1.65)
    else if (e.key === "-" || e.key === "_") zoom(1 / 1.65)
    else if (e.key === "Home" || e.key === "0") setPosition(overview)
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  return {
    view, setPosition, zoom,
    interaction: {
      ref: surface,
      onKeyDown: keys,
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onClickCapture(e: MouseEvent<HTMLDivElement>) {
        if (e.detail && drag.current.moved) {
          e.preventDefault()
          e.stopPropagation()
        }
      },
    },
  }
}
