import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl"
import { useEffect, useState } from "react"
import * as Legend from "../components/Legend"
import * as Page from "../components/Page"
import * as PlaceMap from "../components/PlaceMap"
import * as Sheet from "../components/Sheet"
import { eventsAt, PLACE_NAMES, PLACES, placesWithoutCoordinates } from "../data"
import { useI18n } from "../i18n"
import { groupPlaces, type Group } from "../lib/grouping"
import { CITY_LAYER, cityName, mapStyle } from "../lib/mapStyle"
import { MOBILE, reducedMotion, useMedia } from "../lib/media"
import { openPlace } from "../lib/route"
import s from "../components/PlaceMap.module.css"

const position = (name: string): PlaceMap.Position => [PLACES[name]![1], PLACES[name]![0]]
const eventCount = (name: string) => eventsAt(name).length
/** One name per pin, and how many other places it stands for. */
const labelOf = ([first, ...others]: string[]) => (others.length ? `${first} +${others.length}` : first!)

export function PlacesView({ selected }: { selected: string | null }) {
  const { language, t } = useI18n()
  const mobile = useMedia(MOBILE)
  const [initialStyle] = useState(() => mapStyle(PLACE_NAMES, language))
  const [positions] = useState(() => PLACE_NAMES.map(position))
  const padding = mobile
    ? { top: 90, bottom: 130, left: 40, right: 140 }
    : { top: 100, bottom: 110, left: 200, right: 200 }
  return (
    <>
      <h1 className="sr">{t.views.places}</h1>
      <PlaceMap.Root mapStyle={initialStyle} positions={positions} padding={padding} title={t.mapLabel}>
        <CityNames />
        <Pins selected={selected} />
        <Notice />
        <PlaceMap.Zoom />
      </PlaceMap.Root>
      <Legend.Root>
        <Legend.Row symbol={<i className={s.pill}>2</i>}>{t.legendEvents}</Legend.Row>
        <Legend.Row symbol={<i className={s.pill} data-mentioned="" />}>{t.legendMentioned}</Legend.Row>
        <Legend.Row symbol={<b className={s.more}>+3</b>}>{t.legendGroup}</Legend.Row>
        {placesWithoutCoordinates.length > 0 && (
          <Legend.Row symbol={null}>{t.withoutCoordinates(placesWithoutCoordinates.join(", "))}</Legend.Row>
        )}
      </Legend.Root>
    </>
  )
}

/** Puts the cities of the basemap in the current language. */
function CityNames() {
  const { map } = PlaceMap.usePlaceMap()
  const { language } = useI18n()
  useEffect(() => {
    if (!map) {
      return
    }
    const apply = () => map.setLayoutProperty(CITY_LAYER, "text-field", cityName(language))
    if (map.getLayer(CITY_LAYER)) {
      apply()
    } else {
      map.once("style.load", apply)
    }
    return () => void map.off("style.load", apply)
  }, [map, language])
  return null
}

const ANCHORS = { right: "left", left: "right", bottom: "top", top: "bottom" } as const
/** Tells the basemap which room our labels take, so that it doesn't write a city underneath. */
function reserveRoom(map: MapLibre, groups: Group[]) {
  void map.getSource<GeoJSONSource>("reserve")?.setData({
    type: "FeatureCollection",
    features: groups.map(({ names, side }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: position(names[0]!) },
      properties: { text: side ? labelOf(names) : "", anchor: ANCHORS[side ?? "right"] },
    })),
  })
}

function Pins({ selected }: { selected: string | null }) {
  const { map } = PlaceMap.usePlaceMap()
  const { t, count } = useI18n()
  const mobile = useMedia(MOBILE)
  const [groups, setGroups] = useState<Group[]>([])

  useEffect(() => {
    if (!map) {
      return
    }
    let previous = ""
    const compute = () => {
      const next = groupPlaces(
        PLACE_NAMES.map(name => {
          const { x, y } = map.project(position(name))
          return { name, weight: eventCount(name), x, y }
        }),
        labelOf,
        selected,
      )
      const key = JSON.stringify(next)
      if (key !== previous) {
        setGroups(next)
        reserveRoom(map, next)
      }
      previous = key
    }
    compute()
    const restart = () => {
      previous = ""
      compute()
    }
    map.once("styledata", restart)
    map.on("zoom", compute)
    map.on("resize", compute)
    return () => {
      map.off("styledata", restart)
      map.off("zoom", compute)
      map.off("resize", compute)
    }
  }, [map, selected])

  // The selected place stays visible next to its sheet.
  useEffect(() => {
    if (!map || !selected) {
      return
    }
    const { x, y } = map.project(position(selected))
    const { clientWidth: w, clientHeight: h } = map.getContainer()
    const right = mobile ? w - 30 : w - 540
    const bottom = mobile ? h * 0.13 : h - 90
    if (x > 30 && x < right && y > 90 && y < bottom) {
      return
    }
    map.easeTo({
      center: position(selected),
      offset: mobile ? [0, -h * 0.38] : [-250, 0],
      duration: reducedMotion() ? 0 : 400,
    })
  }, [map, selected, mobile])

  if (!map) {
    return null
  }
  return groups.map(({ names, side }) => {
    const [first] = names as [string]
    const zoomIn = () => {
      const lngs = names.map(n => position(n)[0])
      const lats = names.map(n => position(n)[1])
      map.fitBounds([Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)], {
        padding: mobile ? { top: 110, bottom: 140, left: 60, right: 130 } : 220,
        maxZoom: 13.5,
        duration: reducedMotion() ? 0 : 600,
      })
    }
    const group = names.length > 1
    const events = names.reduce((sum, name) => sum + eventCount(name), 0)
    // The selected place opens its own sheet even while it stands for others.
    const open = group && selected !== first ? zoomIn : () => openPlace(first)
    return (
      <PlaceMap.Pin key={first} position={position(first)} raised={selected === first}>
        <PlaceMap.Point
          data-group={group ? "" : undefined}
          data-mentioned={events ? undefined : ""}
          aria-pressed={selected === first}
          aria-label={
            group
              ? t.zoomOn(names.join(", "))
              : `${first}, ${events ? count(events, t.eventCount) : t.mentionedPlace.toLowerCase()}`
          }
          onClick={open}
        >
          {events || null}
        </PlaceMap.Point>
        {/* Same action as the pin: only the pin is reachable by keyboard. */}
        <PlaceMap.Label
          side={side}
          data-place={first}
          data-selected={selected === first ? "" : undefined}
          onClick={open}
        >
          {first}
          {group && <PlaceMap.More>+{names.length - 1}</PlaceMap.More>}
        </PlaceMap.Label>
      </PlaceMap.Pin>
    )
  })
}

function Notice() {
  const { state } = PlaceMap.usePlaceMap()
  const { t } = useI18n()
  if (state === "no-basemap") {
    return <PlaceMap.Notice>{t.noBasemap}</PlaceMap.Notice>
  }
  if (state !== "unsupported") {
    return null
  }
  return (
    <Page.Scroll>
      <Page.Narrow>
        <Page.Title>{t.views.places}</Page.Title>
        <p>{t.noMap}</p>
        {PLACE_NAMES.map(name => (
          <Sheet.LinkRow key={name} onClick={() => openPlace(name)}>
            {name}
          </Sheet.LinkRow>
        ))}
      </Page.Narrow>
    </Page.Scroll>
  )
}
