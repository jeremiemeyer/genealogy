import { useSyncExternalStore } from "react"

export function useMedia(query: string) {
  return useSyncExternalStore(
    f => {
      const m = matchMedia(query)
      m.addEventListener("change", f)
      return () => m.removeEventListener("change", f)
    },
    () => matchMedia(query).matches,
  )
}
export const MOBILE = "(max-width: 700px)"
/** Too narrow or too low for the legend and every control to sit beside the tree: a phone, upright or on its side. */
export const COMPACT = "(max-width: 700px), (max-height: 500px)"
/** Too narrow for the choices of the tree to sit in the bottom bar, next to the navigation. */
export const TIGHT = "(max-width: 1240px), (max-height: 500px)"
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

let context: CanvasRenderingContext2D | null = null
/** Widths already measured: the tree asks for the same few hundred texts at every drawing. Emptied when the serif arrives. */
const widths = new Map<string, number>()
/** Width of a text in pixels, to fit names into cells and to place labels. */
export function textWidth(text: string, fontFamily: string) {
  context ??= document.createElement("canvas").getContext("2d")
  if (!context) {
    return text.length * 8
  }
  const key = `${fontFamily}\n${text}`
  let width = widths.get(key)
  if (width === undefined) {
    context.font = fontFamily
    if (widths.size > 6000) {
      widths.clear()
    }
    widths.set(key, (width = context.measureText(text).width))
  }
  return width
}

const SERIF = '"Newsreader Variable"'
const fontsListeners = new Set<() => void>()
let fontsReady = false
if (typeof document !== "undefined" && "fonts" in document) {
  void Promise.all([document.fonts.load(`16px ${SERIF}`), document.fonts.load(`italic 16px ${SERIF}`)])
    .catch(() => undefined)
    .then(() => {
      fontsReady = true
      widths.clear()
      fontsListeners.forEach(f => f())
    })
}
/** True once the serif is loaded: texts measured before that must be measured again. */
export const useFontsReady = () =>
  useSyncExternalStore(
    f => {
      fontsListeners.add(f)
      return () => void fontsListeners.delete(f)
    },
    () => fontsReady,
  )
