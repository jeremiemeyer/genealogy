import { useMemo, useSyncExternalStore } from "react"
import { useOnlineTreesHidden } from "./onlineTrees"
import { documentId, IMAGE_DOCUMENTS, PEOPLE, PLACES, relativeTo } from "../data"

const ALL_VIEWS = ["tree", "documents", "timeline", "places", "stats", "todo"] as const
export type View = (typeof ALL_VIEWS)[number]
/** What is left to do stays on this machine: the site online has neither the tab nor its data. */
export const VIEWS: readonly View[] = import.meta.env.DEV ? ALL_VIEWS : ALL_VIEWS.filter(v => v !== "todo")
export type Selection = { type: "person"; number: number } | { type: "place"; name: string }
export type Route = {
  view: View
  /** The person in the middle of the tree. 1 unless chosen. */
  center: number
  /** Sheet on the right. */
  selection: Selection | null
  /** Document open in the viewer, above everything else. */
  document: string | null
}

/** The state lives in the address (#/tree/center/4/person/8/document/x.jpg), so going back and reloading keep it. */
function read(hash: string): Route {
  let parts: string[] = []
  try {
    parts = hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent)
  } catch {
    /* damaged address: default view */
  }
  const view = VIEWS.find(x => x === parts[0]) ?? "tree"
  let selection: Selection | null = null
  let rest = parts.slice(1)
  let center = 1
  if (rest[0] === "center") {
    if (Object.hasOwn(PEOPLE, rest[1] ?? "")) {
      center = Number(rest[1])
    }
    rest = rest.slice(2)
  }
  const [type, id = ""] = rest
  if (type === "person" && Object.hasOwn(PEOPLE, id)) {
    selection = { type, number: Number(id) }
  }
  if (type === "place" && Object.hasOwn(PLACES, id)) {
    selection = { type, name: id }
  }
  if (type === "person" || type === "place") {
    rest = rest.slice(2)
  }
  const document = rest[0] === "document" && IMAGE_DOCUMENTS.some(d => documentId(d) === rest[1]) ? rest[1]! : null
  return { view, center, selection, document }
}

const write = ({ view, center, selection, document }: Route) =>
  `#/${view}${center > 1 ? `/center/${center}` : ""}${selection ? `/${selection.type}/${encodeURIComponent(selection.type === "person" ? selection.number : selection.name)}` : ""}${document ? `/document/${encodeURIComponent(document)}` : ""}`

function go(route: Route, replace = false) {
  // Someone outside the fan on screen: back to the whole tree, where they are.
  const outside = route.selection?.type === "person" && relativeTo(route.center, route.selection.number) === undefined
  const hash = write(outside ? { ...route, center: 1 } : route)
  if (hash === location.hash) {
    return
  }
  if (replace) {
    location.replace(hash)
  } else {
    location.hash = hash
  }
}
const current = () => read(location.hash)

export const goTo = (view: View, selection: Selection | null = null) =>
  go({ view, center: current().center, selection, document: null })
/** Puts someone in the middle of the tree, with only their ancestors around. */
export const centerOn = (center: number) => go({ view: "tree", center, selection: null, document: null })
export const openSelection = (selection: Selection) => go({ ...current(), selection, document: null })
export const openPerson = (number: number) => openSelection({ type: "person", number })
export const openPlace = (name: string) => openSelection({ type: "place", name })
export const closeSelection = () => go({ ...current(), selection: null, document: null })
/** The sheet underneath stays where it is. `replace` goes from one document to the next without filling the history. */
export const openDocument = (id: string, replace = false) => go({ ...current(), document: id }, replace)
export const closeDocument = () => go({ ...current(), document: null })

/** Who has been in the middle, from the starting point to the person there now: the way back, one step at a time. */
let trail = [1]
let previous = 1
function follow() {
  const { center } = current()
  if (center === 1) {
    trail = [1]
  } else if (trail.at(-2) === center) {
    trail = trail.slice(0, -1)
  } else if (trail.at(-1) !== center) {
    trail = [...trail, center]
  }
  previous = trail.at(-2) ?? 1
}
follow()
// Before the listeners of the components, which read the result.
addEventListener("hashchange", follow)
/** The person who was in the middle before. */
export const previousCenter = () => previous

const subscribe = (listener: () => void) => {
  addEventListener("hashchange", listener)
  return () => removeEventListener("hashchange", listener)
}
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const hidden = useOnlineTreesHidden()
  // Read again when the online trees come or go: the person in the address may not be there any more.
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- the whole tree is swapped when the online trees come or go
  return useMemo(() => read(hash), [hash, hidden])
}
