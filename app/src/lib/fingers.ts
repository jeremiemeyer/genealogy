export type Finger = {
  x: number
  y: number
}

/**
 * The fingers (or the mouse) held on an element, at most two.
 * A phone does not always say that a finger left: a system gesture, a notification or a menu can swallow it.
 * That finger then stayed for ever, and the next one alone was taken for a pinch. So the list is checked
 * against what the browser says is really on the glass, each time it says it.
 */
export function heldFingers(element: HTMLElement, signal: AbortSignal, onLost: () => void) {
  const held = new Map<number, Finger>()
  const keep = (count: number) => {
    if (held.size <= count) {
      return
    }
    for (const id of [...held.keys()].slice(0, held.size - count)) {
      held.delete(id)
    }
    onLost()
  }
  const o = { signal, capture: true, passive: true }
  // The first finger of a new gesture: nobody else can be there.
  element.addEventListener("pointerdown", e => e.isPrimary && keep(0), o)
  element.addEventListener("pointermove", e => e.pointerType === "mouse" && !e.buttons && keep(0), o)
  for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"] as const) {
    addEventListener(type, e => keep(e.touches.length), o)
  }
  // The window only: caught on the way down, this would also fire for every element that loses the focus.
  addEventListener("blur", e => e.target === window && keep(0), o)
  document.addEventListener("visibilitychange", () => document.hidden && keep(0), o)
  return held
}
