import { useSyncExternalStore } from "react"

/**
 * The image of the viewer flies out of a thumbnail and back into it.
 * While it is away, that thumbnail is hidden, so the picture is never seen twice.
 */
let away: string | null = null
const listeners = new Set<() => void>()

export function setAway(id: string | null) {
  if (away === id) {
    return
  }
  away = id
  listeners.forEach(listener => listener())
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const useIsAway = (id: string) => useSyncExternalStore(subscribe, () => away === id)

/** The thumbnail the viewer should fly from: the one that was clicked, else the first one on screen. */
let clicked: HTMLElement | null = null
export const rememberOrigin = (element: HTMLElement) => void (clicked = element)
export function originOf(id: string): HTMLImageElement | null {
  const all = [...document.querySelectorAll<HTMLElement>("[data-document-thumb]")].filter(
    e => e.dataset.documentThumb === id,
  )
  const element =
    (clicked && all.includes(clicked) ? clicked : undefined) ?? all.find(e => e.getClientRects().length > 0)
  const image = element?.querySelector("img")
  if (!image || !image.complete || !image.naturalWidth) {
    return null
  }
  const r = image.getBoundingClientRect()
  const visible = r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth
  return visible ? image : null
}
