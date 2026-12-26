import { animate, motionValue, type AnimationPlaybackControls } from "motion"
import { reducedMotion } from "./media"

export type Target = {
  x: number
  y: number
  k: number
}
export type Inset = {
  top: number
  right: number
  bottom: number
  left: number
}
export type Box = [x: number, y: number, width: number, height: number]

/** No overshoot: the picture is being read, it must land and stay. */
const SPRING = { type: "spring", duration: 0.42, bounce: 0 } as const

/**
 * Pans and zooms a picture with one CSS transform, written straight to the element.
 * Every move is a spring that starts from where the picture is now, so it can be
 * interrupted at any time: grab it while it flies and it follows the hand.
 */
export class Stage {
  frame: HTMLElement | null = null
  layer: HTMLElement | null = null
  level: HTMLElement | null = null
  /** Called after every move of the picture. */
  onChange: (() => void) | null = null
  size = { w: 0, h: 0 }
  inset: Inset = { top: 0, right: 0, bottom: 0, left: 0 }
  /** True while the picture is at its resting place: it then follows the panel and the window. */
  fitted = true
  private x = motionValue(0)
  private y = motionValue(0)
  private k = motionValue(1)
  private running: AnimationPlaybackControls[] = []
  private rest = 0

  constructor() {
    for (const value of [this.x, this.y, this.k]) {
      value.on("change", this.paint)
    }
  }

  private paint = () => {
    if (!this.layer) {
      return
    }
    const k = this.k.get()
    this.layer.style.transform = `translate3d(${this.x.get()}px, ${this.y.get()}px, 0) scale(${k})`
    // While it moves, the browser may stretch the picture it already has: cheap, but as blurry as the size it started from.
    // At rest it must paint again at the size on screen, or the words of a mark stay blurry with the page.
    this.layer.style.willChange = "transform"
    clearTimeout(this.rest)
    this.rest = window.setTimeout(() => this.layer?.style.removeProperty("will-change"), 120)
    // Only read by the mark, to keep its outline one pixel wide at any zoom.
    this.layer.style.setProperty("--k", String(k))
    if (this.level && this.size.w) {
      this.level.textContent = `${Math.round((k / this.fit().k) * 100)} %`
    }
    this.onChange?.()
  }
  refresh() {
    this.paint()
  }

  private area() {
    const w = this.frame?.clientWidth ?? innerWidth
    const h = this.frame?.clientHeight ?? innerHeight
    const { top, right, bottom, left } = this.inset
    return { x: left, y: top, w: Math.max(40, w - left - right), h: Math.max(40, h - top - bottom) }
  }
  /** Whole picture, centred in the free area. */
  fit(): Target {
    const a = this.area()
    const k = Math.min(a.w / this.size.w, a.h / this.size.h)
    return { k, x: a.x + (a.w - this.size.w * k) / 2, y: a.y + (a.h - this.size.h * k) / 2 }
  }
  /** Exactly over an element of the page: where the picture flies from, and back to. */
  over(element: Element): Target {
    const r = element.getBoundingClientRect()
    const f = this.frame?.getBoundingClientRect()
    return { x: r.left - (f?.left ?? 0), y: r.top - (f?.top ?? 0), k: r.width / this.size.w }
  }
  /** A part of the picture, with some air around it. */
  around([bx, by, bw, bh]: Box, room = 0): Target {
    const whole = this.area()
    // `room` is kept free under the part, for the text shown there.
    const a = { ...whole, h: Math.max(whole.h - room, whole.h / 2) }
    const fit = this.fit().k
    const k = Math.min(
      Math.max(fit, Math.min((a.w * 0.7) / (bw * this.size.w), (a.h * 0.5) / (bh * this.size.h))),
      fit * 3.5,
    )
    return { k, x: a.x + a.w / 2 - (bx + bw / 2) * this.size.w * k, y: a.y + a.h / 2 - (by + bh / 2) * this.size.h * k }
  }

  private current(): Target {
    return { x: this.x.get(), y: this.y.get(), k: this.k.get() }
  }
  stop() {
    this.running.forEach(a => a.stop())
    this.running = []
  }
  set(target: Target) {
    this.stop()
    this.x.set(target.x)
    this.y.set(target.y)
    this.k.set(target.k)
    this.paint()
  }
  /** Springs to the target from the current position and speed. Resolves when it has landed, or was interrupted. */
  glide(target: Target): Promise<void> {
    if (reducedMotion()) {
      this.set(target)
      return Promise.resolve()
    }
    this.stop()
    this.running = [
      animate(this.x, target.x, SPRING),
      animate(this.y, target.y, SPRING),
      animate(this.k, target.k, SPRING),
    ]
    return Promise.all(this.running.map(a => a.finished.catch(() => undefined))).then(() => undefined)
  }

  /** Keeps the middle of the free area on the picture, so it can't be lost off screen. */
  private clamped(t: Target): Target {
    const a = this.area()
    const fit = this.fit().k
    const k = Math.min(Math.max(t.k, fit * 0.5), Math.max(fit * 12, 4))
    const q = k / t.k
    const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2]
    let x = cx - (cx - t.x) * q
    let y = cy - (cy - t.y) * q
    if (q === 1) {
      ;[x, y] = [t.x, t.y]
    }
    x = Math.min(cx, Math.max(cx - this.size.w * k, x))
    y = Math.min(cy, Math.max(cy - this.size.h * k, y))
    return { x, y, k }
  }
  private zoomed(factor: number, px: number, py: number): Target {
    const c = this.current()
    const k = c.k * factor
    return this.clamped({ k, x: px - (px - c.x) * factor, y: py - (py - c.y) * factor })
  }
  private local(clientX: number, clientY: number) {
    const f = this.frame?.getBoundingClientRect()
    return [clientX - (f?.left ?? 0), clientY - (f?.top ?? 0)] as const
  }
  zoomAt(factor: number, clientX: number, clientY: number) {
    this.fitted = false
    this.set(this.zoomed(factor, ...this.local(clientX, clientY)))
  }
  zoomBy(factor: number) {
    this.fitted = false
    const a = this.area()
    return this.glide(this.zoomed(factor, a.x + a.w / 2, a.y + a.h / 2))
  }
  pan(dx: number, dy: number) {
    this.fitted = false
    const c = this.current()
    this.set(this.clamped({ ...c, x: c.x + dx, y: c.y + dy }))
  }
  reset() {
    this.fitted = true
    return this.glide(this.fit())
  }
  focus(box: Box, room = 0) {
    this.fitted = false
    return this.glide(this.around(box, room))
  }
  isZoomed() {
    return !this.fitted
  }
}
