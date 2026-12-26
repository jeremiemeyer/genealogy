import {
  AttributionControl,
  LngLatBounds,
  Map as MapLibre,
  Marker,
  setWorkerUrl,
  type PaddingOptions,
  type StyleSpecification,
} from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"
import { createContext, use, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { reducedMotion } from "../lib/media"
import * as ZoomControls from "./ZoomControls"
import type { Side } from "../lib/grouping"
import s from "./PlaceMap.module.css"

setWorkerUrl(workerUrl)

export type Position = [longitude: number, latitude: number]
export type State = "waiting" | "ready" | "no-basemap" | "unsupported"

type MapContext = {
  map: MapLibre | null
  state: State
  fitAll: () => void
}
const Context = createContext<MapContext | null>(null)
export const usePlaceMap = () => use(Context)!

type RootProps = {
  /** Read when the map opens. */
  mapStyle: StyleSpecification
  positions: Position[]
  padding: PaddingOptions
  title: string
  children: ReactNode
}

export function Root({ mapStyle, positions, padding, title, children }: RootProps) {
  const frame = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibre | null>(null)
  const [state, setState] = useState<State>("waiting")
  const start = useRef({ mapStyle, positions, padding })
  start.current = { mapStyle, positions, padding }

  const options = () => ({ padding: start.current.padding, maxZoom: 11 })
  /** A tree without any place yet: Western Europe. */
  const bounds = () =>
    start.current.positions.length
      ? start.current.positions.reduce((b, p) => b.extend(p), new LngLatBounds())
      : new LngLatBounds([-10, 36, 20, 58])

  useEffect(() => {
    let instance: MapLibre
    let moved = false
    try {
      instance = new MapLibre({
        container: frame.current!,
        style: start.current.mapStyle,
        bounds: bounds(),
        fitBoundsOptions: options(),
        minZoom: 2,
        maxZoom: 14,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: false,
      })
    } catch {
      setState("unsupported")
      return
    }
    instance.touchZoomRotate.disableRotation()
    instance.keyboard.disableRotation()
    instance.addControl(new AttributionControl({ compact: false }), "bottom-left")
    let received = false
    instance.on("error", () => !received && setState("no-basemap"))
    instance.on("sourcedata", e => {
      // Only basemap tiles count, not our own points.
      if (received || !e.tile || e.sourceId !== "ofm") {
        return
      }
      received = true
      setState("ready")
    })
    instance.on("movestart", e => void (e.originalEvent && (moved = true)))
    instance.on("resize", () => !moved && instance.fitBounds(bounds(), { ...options(), animate: false }))
    setMap(instance)
    return () => {
      setMap(null)
      instance.remove()
    }
  }, [])

  useEffect(() => map?.getCanvas().setAttribute("aria-label", title), [map, title])

  const fitAll = () => map?.fitBounds(bounds(), { ...options(), duration: reducedMotion() ? 0 : 500 })
  return (
    <Context value={{ map, state, fitAll }}>
      <div ref={frame} className={s.map} hidden={state === "unsupported"} />
      {children}
    </Context>
  )
}

/** Places its children at a real coordinate on the map. */
export function Pin({
  position: [lng, lat],
  raised,
  children,
}: {
  position: Position
  raised?: boolean
  children: ReactNode
}) {
  const { map } = usePlaceMap()
  const [element] = useState(() => document.createElement("div"))
  useEffect(() => {
    if (!map) {
      return
    }
    const marker = new Marker({ element }).setLngLat([lng, lat]).addTo(map)
    return () => void marker.remove()
  }, [map, element, lng, lat])
  useEffect(() => void (element.style.zIndex = raised ? "2" : ""), [element, raised])
  return createPortal(<div className={s.pin}>{children}</div>, element)
}
export function Point(props: ComponentProps<"button">) {
  return <button type="button" className={s.point} {...props} />
}
/** Without a side, the name waits for the pointer or the focus. */
export function Label({ side, ...props }: ComponentProps<"button"> & { side?: Side }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      className={s.label}
      data-side={side ?? "right"}
      data-waiting={side ? undefined : ""}
      {...props}
    />
  )
}
export function More({ children }: { children: ReactNode }) {
  return <span className={s.more}>{children}</span>
}

export function Zoom() {
  const { map, state, fitAll } = usePlaceMap()
  if (state === "unsupported") {
    return null
  }
  const duration = () => ({ duration: reducedMotion() ? 0 : 240 })
  return (
    <ZoomControls.Root>
      <ZoomControls.Group>
        <ZoomControls.ZoomOut onClick={() => map?.zoomOut(duration())} />
        <ZoomControls.ZoomIn onClick={() => map?.zoomIn(duration())} />
      </ZoomControls.Group>
      <ZoomControls.Recenter onClick={fitAll} />
    </ZoomControls.Root>
  )
}
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className={s.notice}>
      {children}
    </div>
  )
}
