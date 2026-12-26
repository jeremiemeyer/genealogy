/** Zoom per pixel of wheel or trackpad. */
const SENSITIVITY = 0.004

type Handlers = {
  /** `factor` above 1 zooms in. */
  zoom: (factor: number, x: number, y: number) => void
  /** How far the drawing moves, in pixels. */
  pan: (dx: number, dy: number) => void
}

/**
 * As in Figma: two fingers or the wheel move, a pinch zooms,
 * and so does scrolling with Option or ⌘ held.
 */
export function wheelHandler({ zoom, pan }: Handlers) {
  let zooming = false
  let last = -Infinity
  return (e: WheelEvent) => {
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 16 : 1
    // A key pressed while the trackpad is still coasting must not turn the end of a move into a zoom.
    if (e.timeStamp - last > 120) {
      zooming = e.altKey || e.metaKey
    }
    // Let go on the way: back to moving at once, never stuck in zoom.
    else {
      zooming &&= e.altKey || e.metaKey
    }
    last = e.timeStamp
    // The browser tells a trackpad pinch as a wheel with Ctrl held.
    if (zooming || e.ctrlKey) {
      const delta = Math.max(-100, Math.min(100, (e.deltaY || e.deltaX) * unit))
      return zoom(Math.exp(-delta * SENSITIVITY), e.clientX, e.clientY)
    }
    const sideways = e.shiftKey && !e.deltaX
    pan(-(sideways ? e.deltaY : e.deltaX) * unit, sideways ? 0 : -e.deltaY * unit)
  }
}
