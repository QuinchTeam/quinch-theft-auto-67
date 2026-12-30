import { memo, useCallback, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref, type RefObject } from "react"
import { stampFor } from "../../../../shared/bgc/interiors.js"
import { centre } from "../../../../shared/bgc/roads.js"
import { availableCar } from "../../../../shared/driving.js"
import { estateEdge } from "../../../../shared/moa/site.js"
import { elevation } from "../../../../shared/terrain.js"
import type { Point } from "../../../../shared/world.js"
import type { WorldConnection } from "../../network/room.js"
import { BossOptions } from "../BossHud.js"
import { PixelIcon } from "../PixelIcon.js"
import { stampCount, stampPaths, stampStops } from "./bgc-map.js"
import { floorNames, floorTitles, mallDestinations, mallLevel } from "./mall-directory.js"
import { destinationGroups, placesByName, vehiclePins } from "./map-destinations.js"
import { detailLabels, regionLabels } from "./map-labels.js"
import {
  camera, inView, markersInView, maxZoom, overview, pickMarker, screenPoint, showsMall, worldPoint,
  type Camera, type MapView, type Marker,
} from "./map-view.js"
import { useMapView } from "./use-map-view.js"
import "./world-map.css"

export type WorldMapHandle = {
  canvas: HTMLCanvasElement
  view: MapView
  floor: number
  markers: Marker[]
}
export type MapPosition = Camera & { floor: number }

type Props = {
  ref: Ref<WorldMapHandle>
  lastPosition?: RefObject<MapPosition | null>
  room: WorldConnection
  destination: string
  onPin(name: string): void
  stamps: number
}

const glyphs = {
  "Metro Manila": "M1 5h4v9H1zm6-4h5v6h3v7H7zm2 2v2h1V3zm0 4v2h1V7zm0 4v1h3v-1z",
  "Bonifacio Global City": "M7 1h2v2h2v11H5V3h2zm0 5v5h2V6zM1 8h2v6H1zm12-3h2v9h-2z",
  "Smokey Mountain": "M1 11h2V8h2V5h2V2h2v3h2v3h2v3h2v3H1zm6-4v2H5v2h2V9h2v2h2V9H9V7z",
  Province: "M7 1h2v2h3v2h2v2h1v2h-2v6H3V9H1V7h2V5h2V3h2zm0 4v2h2V5zm-1 5v4h4v-4z",
  Baguio: "M7 1h2v2h2v2h2v2h-2v1h2v2h2v2H9v3H7v-3H1v-2h2V8h2V7H3V5h2V3h2z",
  Pantalan: "M7 1h2v8H7zm-2 3h1v4H2V7h1V6h1V5h1zm5 0h1v1h1v1h1v1h1v1h-4zM1 10h14v2h-2v2H3v-2H1z",
  Palawan: "M2 2h4v1h2v1h1V3h2V2h4v2h-3v1h-2v1h3v1h2v3h-2V9h-2V8H9v3H8v2h5v2H2v-2h4v-3h1V7H4v1H2v2H1V6h2V5h3V4H2z",
  locate: "M7 0h2v2h3v2h2v3h2v2h-2v3h-2v2H9v2H7v-2H4v-2H2V9H0V7h2V4h2V2h3zM4 4v8h8V4zm2 2h4v4H6z",
  plus: "M7 2h2v5h5v2H9v5H7V9H2V7h5z",
  minus: "M2 7h12v2H2z",
  pin: "M5 1h6v1h2v2h1v4h-2v2h-1v2H9v3H7v-3H5v-2H4V8H2V4h1V2h2zm1 3v4h4V4z",
}

function MapIcon({ name }: { name: keyof typeof glyphs }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d={glyphs[name]} />
    </svg>
  )
}

// Construct hundreds of native options only once per mount, never per
// wheel/pointer event. Native typeahead and mobile pickers still work.
const DestinationGroups = memo(function DestinationGroups() {
  return destinationGroups.map((group) => (
    <optgroup key={group.label} label={group.label}>
      {group.stops.map((p) => (
        <option key={p.name} value={p.name}>
          {p.name}{p.specialty ? " · " + p.specialty : ""}
        </option>
      ))}
    </optgroup>
  ))
})

function labelMeasure(font: string) {
  const c = document.createElement("canvas").getContext("2d")!
  c.font = font + ' "Manrope Variable", system-ui, sans-serif'
  const widths = new Map<string, number>()
  return (text: string) => {
    if (!widths.has(text)) widths.set(text, c.measureText(text).width)
    return widths.get(text)!
  }
}

function Regions({ view, focus }: { view: MapView; focus(point: Point, zoom: number): void }) {
  const compact = view.width < 560 || view.height < 270
  const measure = useMemo(() => labelMeasure(compact ? "800 11px" : "800 14px"), [compact])
  const labels = regionLabels(view, measure)
  return (
    <div className="map-regions" data-compact={compact || undefined}>
      <svg className="region-lines" width={view.width} height={view.height} aria-hidden="true">
        {labels.map(({ region, x, y, width, height, point }) => {
          const end = region.side === -1 ? x + width : x
          const mid = y + height / 2
          return (
            <g key={region.name}>
              <path d={`M${end} ${mid} H${end - 7 * region.side} L${point.x} ${point.y}`} />
              <rect x={point.x - 3} y={point.y - 3} width="6" height="6" />
            </g>
          )
        })}
      </svg>
      {labels.map(({ region, x, y, width, height }) => (
        <button
          key={region.name}
          type="button"
          className="region-chip"
          style={{ left: x, top: y, width, height }}
          aria-label={"Zoom to " + region.name}
          onClick={() => focus(region, region.zoom)}
        >
          {!compact && <MapIcon name={region.name} />}
          {region.name}
        </button>
      ))}
    </div>
  )
}

const stampBits = new Map(stampStops.map((p) => [p.name, stampFor(p.open!)]))
const vehicleEntries = Object.entries(vehiclePins)

type PickerProps = Pick<Props, "room" | "destination" | "onPin"> & {
  inVehicle: boolean
  locate(pin: string): void
}

// A controlled select scans its options on update. Keep it out of the
// drag and pinch render path even though the surrounding map is moving.
const PinPicker = memo(function PinPicker({ room, destination, inVehicle, onPin, locate }: PickerProps) {
  return (
    <div className="chart-picker">
      <button type="button" aria-label="Show pin" title="Show pin" disabled={!destination} onClick={() => locate(destination)}>
        <MapIcon name="pin" />
      </button>
      <select
        aria-label="Pin an island destination"
        value={destination}
        onChange={(event) => {
          locate(event.target.value)
          onPin(event.target.value)
        }}
      >
        <option value="">Pin a destination</option>
        {!inVehicle && vehicleEntries.map(([kind, value]) => (
          <option key={kind} value={value}>Find the nearest {kind}</option>
        ))}
        <BossOptions room={room} />
        <DestinationGroups />
      </select>
      {destination && (
        <button type="button" aria-label="Clear pin" title="Clear pin" onClick={() => onPin("")}>
          <PixelIcon name="close" />
        </button>
      )}
    </div>
  )
})

function HighStreet({ stamps, choose }: { stamps: number; choose(name: string): void }) {
  return (
    <details className="chart-stamps">
      <summary>
        <PixelIcon name="stamp" /> High Street · {stampCount(stamps)}/{stampStops.length}
      </summary>
      <div role="group" aria-label="High Street stamps">
        {stampStops.map(({ name, open }) => {
          if (!open || open === "lift") return null
          const visited = !!(stamps & stampFor(open))
          const label = name + (visited ? " · Stamped" : " · Stamp available")
          return (
            <button
              type="button" key={name} title={label} aria-label={"Pin " + label}
              data-visited={visited || undefined} onClick={(e) => {
                e.currentTarget.closest("details")!.open = false
                choose(name)
              }}
            >
              <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d={stampPaths[open]} />
              </svg>
            </button>
          )
        })}
      </div>
    </details>
  )
}

function findVehicle(room: WorldConnection, name: string, me?: Point) {
  if (!me || !vehicleEntries.some(([, pin]) => pin === name)) return
  let target: Point | undefined
  let distance = Infinity
  for (const car of room.state.cars.values()) {
    if (vehiclePins[car.kind] !== name || !availableCar(car)) continue
    const d = (car.x - me.x) ** 2 + (car.z - me.z) ** 2
    if (d < distance) {
      target = car
      distance = d
    }
  }
  return target
}

function initialFloor(room: WorldConnection, destination: string) {
  const pinned = mallDestinations.get(destination)
  if (pinned) return pinned.floor
  const me = room.state.players.get(room.sessionId)
  if (me && estateEdge(me.x, me.z) <= 0) return mallLevel(elevation(me.x, me.z) + me.lift)
  return 1
}

export function WorldMap({ ref, room, destination, onPin, stamps, lastPosition }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [initial] = useState(() => lastPosition?.current)
  const { view, zoom, setPosition, interaction } = useMapView(initial ?? undefined)
  const [floor, setFloor] = useState(() => initial?.floor ?? initialFloor(room, destination))
  useLayoutEffect(() => {
    if (lastPosition) lastPosition.current = { x: view.x, z: view.z, zoom: view.zoom, floor }
  }, [lastPosition, view, floor])
  const markers = useMemo(() => markersInView(view, floor), [view, floor])
  useImperativeHandle(ref, () => ({ canvas: canvas.current!, view, floor, markers }), [view, floor, markers])
  const me = room.state.players.get(room.sessionId)
  const mall = showsMall(view)
  const showStamps = !mall && view.zoom >= 2.5 && inView(view, centre, 150)
  const measure = useMemo(() => labelMeasure("750 12px"), [])
  const labels = useMemo(() => {
    const reserved = [
      { x: 0, y: 0, width: 38, height: 55 },
      { x: 0, y: view.height - 40, width: 104, height: 40 },
    ]
    if (mall || showStamps) {
      const width = Math.min(view.width, mall ? 362 : 199)
      reserved.push({ x: view.width - width, y: 0, width, height: 56 })
    }
    if (me) {
      const { x, y } = screenPoint(view, me)
      reserved.push({ x: x - 12, y: y - 12, width: 24, height: 24 })
    }
    return detailLabels(view, markers, destination, measure, reserved)
  }, [view, markers, destination, measure, mall, showStamps, me])

  const focus = useCallback((point: Point, level: number) => {
    setPosition(camera(point, level))
  }, [setPosition])
  const locate = useCallback((pin: string) => {
    const place = placesByName.get(pin)
    if (place) {
      if (place.floor !== undefined) setFloor(place.floor)
      focus(place, Math.max(place.floor !== undefined ? 7 : 3, place.minZoom * 1.4))
    } else {
      const vehicle = findVehicle(room, pin, me)
      if (vehicle) focus(vehicle, 8)
    }
  }, [focus, room, me])

  return (
    <section aria-label="Island map" className="island-chart">
      <div className="chart-window">
        <div
          className="chart-surface"
          tabIndex={0}
          role="group"
          aria-label="Drag or use arrow keys to pan. Zoom with the wheel, a pinch or plus and minus."
          {...interaction}
        >
          <canvas
            ref={canvas}
            data-map="island"
            aria-busy="true"
            data-zoom={view.zoom}
            data-center-x={view.x}
            data-center-z={view.z}
            data-scale={view.scale}
            data-mall-floor={floor}
            data-destination={destination}
            aria-label="Whole island, players and landmarks"
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              const tap = { x: e.clientX - box.left, y: e.clientY - box.top }
              const name = pickMarker(view, floor, markers, tap)
              if (name) onPin(name)
            }}
            onDoubleClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              const x = e.clientX - box.left, y = e.clientY - box.top
              focus(worldPoint(view, { x, y }), view.zoom * 2)
            }}
          />
          <span className="chart-loading" role="status">Drawing terrain…</span>
          {view.zoom < 1.1 && view.width > 1 && (
            <Regions view={view} focus={(region, level) => {
              // The region buttons disappear when zooming in. Keep the
              // arrow keys and Home on the chart after a keyboard choice.
              interaction.ref.current?.focus({ preventScroll: true })
              focus(region, level)
            }} />
          )}
          {labels.map(({ x, y, width, height, marker }) => {
            const { name, kind, specialty } = marker.destination
            const bit = stampBits.get(name)
            const stamped = bit && !!(bit & stamps)
            return (
              <button
                className="place-label"
                key={name}
                type="button"
                style={{ left: x, top: y, width, height }}
                data-kind={kind}
                data-stamped={stamped || undefined}
                aria-label={"Pin " + name}
                aria-pressed={name === destination}
                title={[name, specialty, bit && (stamped ? "Stamped" : "Stamp available")].filter(Boolean).join(" · ")}
                onClick={() => onPin(name)}
              >
                {name}
              </button>
            )
          })}
        </div>
        <div className="chart-north" aria-hidden="true">N</div>
        {mall && (
          <div className="chart-decks" role="group" aria-label="Mall floor">
            {floorNames.map((name, i) => (
              <button
                type="button" key={name} title={floorTitles[i]} aria-pressed={i === floor}
                data-pin={mallDestinations.get(destination)?.floor === i || undefined}
                onClick={() => setFloor(i)}
              >
                {name}
              </button>
            ))}
          </div>
        )}
        {showStamps && <HighStreet stamps={stamps} choose={(name) => { locate(name); onPin(name) }} />}
      </div>
      <div className="chart-tools">
        <PinPicker room={room} destination={destination} inVehicle={!!me?.car} onPin={onPin} locate={locate} />
        <div className="chart-zoom" role="group" aria-label="Map controls">
          <button type="button" aria-label="Center on me" title="Center on me" onClick={() => me && focus(me, Math.max(view.zoom, 6))}>
            <MapIcon name="locate" />
          </button>
          <button type="button" aria-label="Zoom out" title="Zoom out (−)" disabled={view.zoom <= 1} onClick={() => zoom(1 / 1.65)}>
            <MapIcon name="minus" />
          </button>
          <span>{Math.round(view.zoom * 10) / 10}×</span>
          <button type="button" aria-label="Zoom in" title="Zoom in (+)" disabled={view.zoom >= maxZoom} onClick={() => zoom(1.65)}>
            <MapIcon name="plus" />
          </button>
          <button type="button" aria-label="Whole island" title="Whole island (Home)" onClick={() => setPosition(overview)}>
            <PixelIcon name="fullscreen" />
          </button>
        </div>
      </div>
    </section>
  )
}
