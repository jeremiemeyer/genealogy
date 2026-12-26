import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react"
import { reducedMotion } from "../lib/media"
import * as ZoomControls from "./ZoomControls"
import { heldFingers } from "../lib/fingers"
import { wheelHandler } from "../lib/wheel"
import s from "./Canvas.module.css"

export type Frame = {
  x: number
  y: number
  w: number
  h: number
}
export type Zone = {
  left: number
  top: number
  right: number
  bottom: number
}
/**
 * What a painter needs: the context already in drawing units, the part of the drawing on screen, and pixels per unit.
 * `turn` is how far the drawing is turned as far as the text is concerned, so that no name ends upside down.
 */
export type Scene = {
  ctx: CanvasRenderingContext2D
  view: Zone
  k: number
  turn: number
}
export type Painter = (scene: Scene) => void
/** Paints the text, and stops now and then so that it can be spread over several frames. */
export type Writer = (scene: Scene) => Generator<void>

/** How fast a throw dies out, in ms: the same feel as scrolling a page on a phone. */
const GLIDE = 325
/** Under this speed (px/ms) a release is a stop, not a throw. */
const THROW = 0.08
/** More pixels than this per point can't be seen, and cost a phone time and battery. */
const DENSEST = 3

/** Text is written again once the view has rested this long (ms), */
const REST = 90
/** or on the way, when it got this much blurrier, or when this part of the screen has none yet. */
const BLUR = 1.7
const BARE = 0.22
/** Text is written a little past the edges of the screen, as far as this many pixels allow. */
const TEXT_PIXELS = 8e6

/** Size, in pixels, of the page that holds the text of the whole drawing. */
const BACK_PIXELS = 6e6

/** Two fingers must turn this much (radians) before the drawing does: a plain pinch never turns it. */
const TWIST = 0.17
/** Let go this close to straight, it goes back to straight. */
const STRAIGHT = 0.14
/** Between −π and π. */
const shortest = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const rotated = (x: number, y: number, a: number) =>
  [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] as const
/** The four corners of a rectangle around 0. */
const corners = (x: number, y: number) =>
  [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y],
  ] as const

type Page = {
  canvas: HTMLCanvasElement
  view: Frame
  margin: number
  turn: number
}

/**
 * Drives the drawing without going through React, on two layers.
 * Shapes are painted again for every frame of a move: cheap, and always sharp.
 * Slanted text is what costs: hundreds of names take several frames on a phone. So during a move the
 * page of text already written follows as a picture, and a new one is written behind it,
 * a few names per frame, then takes its place.
 * Where that page has nothing, when zooming out for example, the text comes from the back page:
 * the whole drawing, written once.
 */
class Controller {
  canvas: HTMLCanvasElement | null = null
  surface: HTMLElement | null = null
  painter: Painter | null = null
  writer: Writer | null = null
  /** The page of text on screen, and the one being written. */
  pages: [Page, Page] | null = null
  private writing = 0
  private back: { canvas: HTMLCanvasElement; zone: Frame; turn: number } | null = null
  /** How far the drawing is turned around the middle of the screen, clockwise, in radians. */
  private turn = 0
  private backTimer = 0
  private backFrame = 0
  private rest = 0
  touched = false
  size = { w: innerWidth, h: innerHeight }
  /** Shows the zoom level, written without going through React. */
  level: HTMLElement | null = null
  private animation = 0
  private frame = 0
  private view: Frame
  constructor(
    private base: Frame,
    private whole: Frame,
  ) {
    this.view = { ...base }
  }

  fitAll(base: Frame, whole: Frame) {
    this.base = base
    this.whole = whole
    this.prepare()
    if (this.touched) {
      return
    }
    this.stop()
    this.turn = 0
    this.apply({ ...base })
  }
  /** Returns false when the view ran into the edge of the drawing. */
  apply(v: Frame) {
    const { x, y, w, h } = this.whole
    // The center stays inside the drawing, so it can't be lost off screen.
    const cx = Math.min(x + w, Math.max(x, v.x + v.w / 2))
    const cy = Math.min(y + h, Math.max(y, v.y + v.h / 2))
    const free = cx === v.x + v.w / 2 && cy === v.y + v.h / 2
    this.view = { x: cx - v.w / 2, y: cy - v.h / 2, w: v.w, h: v.h }
    this.repaint()
    return free
  }
  /** One painting per frame, however many events came in. */
  repaint = () => {
    this.frame ||= requestAnimationFrame(this.paint)
  }
  paint = () => {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.showLevel()
    const { canvas, painter, size, view: v } = this
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx || !painter) {
      return
    }
    const density = Math.min(DENSEST, devicePixelRatio || 1)
    const [w, h] = [Math.round(size.w * density), Math.round(size.h * density)]
    // Writing the size, even the same one, throws the picture away.
    if (canvas.width !== w) {
      canvas.width = w
    }
    if (canvas.height !== h) {
      canvas.height = h
    }
    painter(this.scene(ctx, w, h, density, v, 0, this.pages?.[0].turn ?? 0))
    this.fill(ctx)
    this.follow()
  }
  /** Text from the back page, only where the page on screen does not reach. */
  private fill(ctx: CanvasRenderingContext2D) {
    const { back, pages, size, view: v } = this
    if (!back || !pages) {
      return
    }
    /** Corners of what a view shows, in the drawing. */
    const outline = (f: Frame, margin: number, turn: number) => {
      const k = this.scale(f)
      return corners((size.w * (0.5 + margin)) / k, (size.h * (0.5 + margin)) / k).map(([x, y]) => {
        const [dx, dy] = rotated(x, y, -turn)
        return [f.x + f.w / 2 + dx, f.y + f.h / 2 + dy] as const
      })
    }
    if (this.bare(pages[0]) <= 0) {
      return
    }
    ctx.save()
    ctx.globalAlpha = 1
    ctx.beginPath()
    for (const shape of [outline(v, 0, this.turn), outline(pages[0].view, pages[0].margin, pages[0].turn)]) {
      shape.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
    }
    ctx.clip("evenodd")
    ctx.imageSmoothingQuality = "medium"
    ctx.drawImage(back.canvas, back.zone.x, back.zone.y, back.zone.w, back.zone.h)
    ctx.restore()
  }
  /** How much of the screen a page of text leaves without any, at its worst corner, as a share of the screen. */
  private bare(page: Page) {
    const { size, view: v } = this
    const k = this.scale(page.view)
    const zoom = this.scale() / k
    const [cx, cy] = rotated(
      (v.x + v.w / 2 - page.view.x - page.view.w / 2) * k,
      (v.y + v.h / 2 - page.view.y - page.view.h / 2) * k,
      page.turn,
    )
    return Math.max(
      ...corners(size.w / 2 / zoom, size.h / 2 / zoom).map(([x, y]) => {
        const [dx, dy] = rotated(x, y, page.turn - this.turn)
        return Math.max(
          (Math.abs(cx + dx) / size.w - 0.5 - page.margin) * zoom,
          (Math.abs(cy + dy) / size.h - 0.5 - page.margin) * zoom,
        )
      }),
    )
  }
  /** Writes the back page again, once things are quiet. The former one stays meanwhile when only the angle changed. */
  prepare(keep = false) {
    if (!keep) {
      this.back = null
    }
    this.forget()
    this.backTimer = window.setTimeout(() => {
      const { writer, whole: zone, turn } = this
      if (!writer) {
        return
      }
      const canvas = document.createElement("canvas")
      const k = Math.min(2, Math.sqrt(BACK_PIXELS / (zone.w * zone.h)))
      canvas.width = Math.round(zone.w * k)
      canvas.height = Math.round(zone.h * k)
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        return
      }
      ctx.setTransform(k, 0, 0, k, -zone.x * k, -zone.y * k)
      const work = writer({
        ctx,
        k,
        turn,
        view: { left: zone.x, top: zone.y, right: zone.x + zone.w, bottom: zone.y + zone.h },
      })
      const step = () => {
        if (!work.next().done) {
          return void (this.backFrame = requestAnimationFrame(step))
        }
        this.back = { canvas, zone, turn }
        this.repaint()
      }
      step()
    }, 120)
  }
  forget() {
    clearTimeout(this.backTimer)
    cancelAnimationFrame(this.backFrame)
  }
  /** Clears a canvas and sets it up for a view, with some margin around the screen. */
  private scene(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    density: number,
    v: Frame,
    margin: number,
    turn: number,
  ): Scene {
    const { size } = this
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, w, h)
    const k = this.scale(v)
    const [cx, cy] = [v.x + v.w / 2, v.y + v.h / 2]
    const [cos, sin] = [Math.cos(this.turn) * k * density, Math.sin(this.turn) * k * density]
    ctx.setTransform(cos, sin, -sin, cos, w / 2 - cx * cos + cy * sin, h / 2 - cx * sin - cy * cos)
    const [x, y] = [(size.w * (0.5 + margin)) / k, (size.h * (0.5 + margin)) / k]
    // The upright box around a turned screen.
    const [c, n] = [Math.abs(Math.cos(this.turn)), Math.abs(Math.sin(this.turn))]
    const [bx, by] = [x * c + y * n, x * n + y * c]
    return { ctx, k, turn, view: { left: cx - bx, right: cx + bx, top: cy - by, bottom: cy + by } }
  }
  /** Moves the page of text along with the shapes, and has it written again when it is time. */
  private follow() {
    const page = this.pages?.[0]
    if (!page) {
      return
    }
    const { view: v, turn } = this
    const { view: d } = page
    if (d === v && page.turn === turn) {
      return
    }
    const k = this.scale()
    const zoom = k / this.scale(d)
    const [dx, dy] = rotated((d.x + d.w / 2 - v.x - v.w / 2) * k, (d.y + d.h / 2 - v.y - v.h / 2) * k, turn)
    page.canvas.style.transform = `translate(${dx}px, ${dy}px) rotate(${turn - page.turn}rad) scale(${zoom})`
    clearTimeout(this.rest)
    if (!this.writing && (zoom > BLUR || zoom < 1 / BLUR || this.bare(page) > BARE)) {
      this.write()
    } else {
      this.rest = window.setTimeout(() => this.write(), REST)
    }
  }
  /** Writes the text for the current view on the hidden page, then turns to it. */
  write(atOnce = false) {
    cancelAnimationFrame(this.writing)
    clearTimeout(this.rest)
    this.writing = 0
    const { pages, writer, size, view, turn: angle } = this
    if (!pages || !writer) {
      return
    }
    const page = pages[1]
    const ctx = page.canvas.getContext("2d")
    if (!ctx) {
      return
    }
    const density = Math.min(DENSEST, devicePixelRatio || 1)
    const pixels = size.w * size.h * density ** 2
    const margin = Math.min(0.3, Math.max(0, (Math.sqrt(TEXT_PIXELS / pixels) - 1) / 2))
    const [w, h] = [Math.round(size.w * density * (1 + 2 * margin)), Math.round(size.h * density * (1 + 2 * margin))]
    if (page.canvas.width !== w) {
      page.canvas.width = w
    }
    if (page.canvas.height !== h) {
      page.canvas.height = h
    }
    page.canvas.style.inset = `${-margin * size.h}px ${-margin * size.w}px`
    page.canvas.style.width = `${size.w * (1 + 2 * margin)}px`
    page.canvas.style.height = `${size.h * (1 + 2 * margin)}px`
    const work = writer(this.scene(ctx, w, h, density, view, margin, angle))
    const turn = () => {
      this.writing = 0
      page.view = view
      page.margin = margin
      page.turn = angle
      page.canvas.style.transform = ""
      page.canvas.style.opacity = "1"
      pages[0].canvas.style.opacity = "0"
      this.pages = [page, pages[0]]
      if (this.back && Math.abs(shortest(this.back.turn - angle)) > 0.01) {
        this.prepare(true)
      }
      // What the back page lent is not needed under the new one.
      this.paint()
    }
    if (atOnce) {
      while (!work.next().done) {}
      return turn()
    }
    const step = () => {
      if (work.next().done) {
        turn()
      } else {
        this.writing = requestAnimationFrame(step)
      }
    }
    this.writing = requestAnimationFrame(step)
  }
  showLevel() {
    if (this.level) {
      this.level.textContent = `${Math.round((this.base.w / this.view.w) * 100)} %`
    }
  }
  stop() {
    cancelAnimationFrame(this.animation)
  }
  private glideTo(target: Frame, turn = this.turn) {
    this.stop()
    const from = this.turn
    const angle = shortest(turn - from)
    if (reducedMotion()) {
      this.turn = turn
      return void this.apply(target)
    }
    const start = this.view
    const startTime = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - startTime) / 260))
      const k = 1 - (1 - p) ** 3
      const mix = (c: keyof Frame) => start[c] + (target[c] - start[c]) * k
      this.turn = p < 1 ? from + angle * k : turn
      this.apply({ x: mix("x"), y: mix("y"), w: mix("w"), h: mix("h") })
      if (p < 1) {
        this.animation = requestAnimationFrame(step)
      }
    }
    this.animation = requestAnimationFrame(step)
  }
  /** Goes on moving after the finger leaves, at the speed it had (px/ms), and slows down. */
  throwBy(vx: number, vy: number) {
    if (reducedMotion() || Math.hypot(vx, vy) < THROW) {
      return
    }
    this.stop()
    let last = performance.now()
    const step = (t: number) => {
      const dt = Math.max(0, t - last)
      last = t
      const decay = Math.exp(-dt / GLIDE)
      const [dx, dy] = [vx * GLIDE * (1 - decay), vy * GLIDE * (1 - decay)]
      vx *= decay
      vy *= decay
      if (this.pan(dx, dy) && Math.hypot(vx, vy) > 0.01) {
        this.animation = requestAnimationFrame(step)
      }
    }
    this.animation = requestAnimationFrame(step)
  }
  /** Pixels per unit of the drawing. */
  private scale(v = this.view) {
    return Math.min(this.size.w / v.w, this.size.h / v.h)
  }
  /** Drawing coordinates under a point of the screen. */
  point(cx: number, cy: number) {
    const { view: v, size } = this
    const k = this.scale()
    const r = this.surface?.getBoundingClientRect()
    const [x, y] = rotated((cx - (r?.left ?? 0) - size.w / 2) / k, (cy - (r?.top ?? 0) - size.h / 2) / k, -this.turn)
    return { x: v.x + v.w / 2 + x, y: v.y + v.h / 2 + y }
  }
  /** Turns the drawing around a point of the screen, which stays under the fingers. */
  turnAt(angle: number, cx: number, cy: number) {
    this.stop()
    this.touched = true
    const p = this.point(cx, cy)
    const v = this.view
    const [x, y] = rotated(p.x - v.x - v.w / 2, p.y - v.y - v.h / 2, -angle)
    this.turn = shortest(this.turn + angle)
    this.apply({ ...v, x: p.x - x - v.w / 2, y: p.y - y - v.h / 2 })
  }
  /** Almost straight when let go: straight. */
  straighten() {
    if (this.turn && Math.abs(this.turn) < STRAIGHT) {
      this.glideTo({ ...this.view }, 0)
    }
  }
  private zoomed(factor: number, p: { x: number; y: number }): Frame {
    const v = this.view
    const w = Math.min(Math.max(this.base.w, this.widthFor(this.whole)) * 1.6, Math.max(this.base.w / 24, v.w * factor))
    const q = w / v.w
    return { x: p.x - (p.x - v.x) * q, y: p.y - (p.y - v.y) * q, w, h: v.h * q }
  }
  zoomAt(factor: number, cx: number, cy: number) {
    this.stop()
    this.touched = true
    this.apply(this.zoomed(factor, this.point(cx, cy)))
  }
  zoomBy(factor: number) {
    this.touched = true
    this.glideTo(this.zoomed(factor, { x: this.view.x + this.view.w / 2, y: this.view.y + this.view.h / 2 }))
  }
  /** Zooms at a point of the screen, in one smooth move. */
  glideAt(factor: number, cx: number, cy: number) {
    this.touched = true
    this.glideTo(this.zoomed(factor, this.point(cx, cy)))
  }
  pan(dx: number, dy: number) {
    this.touched = true
    const k = this.scale()
    const [x, y] = rotated(dx / k, dy / k, -this.turn)
    return this.apply({ ...this.view, x: this.view.x - x, y: this.view.y - y })
  }
  /** Width of the view that shows a whole frame, whatever the shape of the screen: views keep the proportions of `base`. */
  private widthFor(f: Frame) {
    const { base, size } = this
    const k = Math.min(size.w / f.w, size.h / f.h)
    return (base.w * Math.min(size.w / base.w, size.h / base.h)) / k
  }
  showHome() {
    this.touched = false
    this.glideTo({ ...this.base }, 0)
  }
  showAll() {
    const { base, whole } = this
    if (whole === base) {
      return this.showHome()
    }
    this.touched = true
    const w = this.widthFor(whole)
    const h = (w * base.h) / base.w
    this.glideTo({ x: whole.x + whole.w / 2 - w / 2, y: whole.y + whole.h / 2 - h / 2, w, h }, 0)
  }
  /** Back to the first look; from there, to the whole drawing. */
  recenter() {
    const { base, view } = this
    const isHome =
      !this.turn && Math.abs(view.w / base.w - 1) < 0.01 && Math.hypot(view.x - base.x, view.y - base.y) < base.w * 0.01
    if (isHome) {
      this.showAll()
    } else {
      this.showHome()
    }
  }
  /** Pans just enough to bring a part of the drawing into the free area of the screen. */
  reveal(part: Zone, zone: Zone) {
    const { view: v, size, turn } = this
    const k = this.scale()
    const spots = [
      [part.left, part.top],
      [part.right, part.top],
      [part.right, part.bottom],
      [part.left, part.bottom],
    ].map(([x, y]) => rotated((x! - v.x - v.w / 2) * k, (y! - v.y - v.h / 2) * k, turn))
    const [xs, ys] = [spots.map(q => q[0] + size.w / 2), spots.map(q => q[1] + size.h / 2)]
    const gap = (a: number, b: number, min: number, max: number) => {
      if (b - a > max - min) {
        return (a + b - min - max) / 2
      }
      return a < min ? a - min : Math.max(0, b - max)
    }
    const dx = gap(Math.min(...xs), Math.max(...xs), zone.left, zone.right)
    const dy = gap(Math.min(...ys), Math.max(...ys), zone.top, zone.bottom)
    if (!dx && !dy) {
      return
    }
    const [x, y] = rotated(dx / k, dy / k, -turn)
    this.glideTo({ ...v, x: v.x + x, y: v.y + y })
  }
}

const Context = createContext<Controller | null>(null)
export function useCanvas() {
  const controller = use(Context)
  if (!controller) {
    throw new Error("Canvas.* must be inside Canvas.Root")
  }
  return controller
}

/** `frame` is the first look, `whole` all there is to see. */
export function Root({ frame, whole = frame, children }: { frame: Frame; whole?: Frame; children: ReactNode }) {
  const controller = useRef<Controller>(null) as RefObject<Controller | null>
  controller.current ??= new Controller(frame, whole)
  useLayoutEffect(() => {
    controller.current!.touched = false
    controller.current!.fitAll(frame, whole)
  }, [frame, whole])
  return <Context value={controller.current}>{children}</Context>
}

type SafariGesture = {
  scale: number
  rotation: number
  clientX: number
  clientY: number
} & UIEvent

/** `children` are not drawn: they are what the keyboard and screen readers find in place of the picture. */
export function Surface({
  painter,
  writer,
  children,
  ...props
}: ComponentProps<"div"> & { painter: Painter; writer: Writer }) {
  const controller = useCanvas()
  const canvas = useRef<HTMLCanvasElement>(null)
  const pages = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)] as const
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    controller.painter = painter
    controller.paint()
  }, [controller, painter])
  useLayoutEffect(() => {
    controller.writer = writer
    controller.write(true)
    controller.prepare()
  }, [controller, writer])

  useLayoutEffect(() => {
    const surface = ref.current!
    controller.canvas = canvas.current
    controller.pages = pages.map(page => ({
      canvas: page.current!,
      view: { x: 0, y: 0, w: 1, h: 1 },
      margin: 0,
      turn: 0,
    })) as [Page, Page]
    controller.surface = surface
    const measure = () => {
      // Hidden behind another view: keep the last size.
      const [w, h] = [surface.clientWidth, surface.clientHeight]
      if (!w) {
        return
      }
      controller.size = { w, h }
      controller.paint()
      controller.write(true)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(surface)
    return () => {
      observer.disconnect()
      controller.stop()
      controller.forget()
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `pages` is a new list of the same two refs
  }, [controller])

  useEffect(() => {
    const surface = ref.current!
    const abortController = new AbortController()
    const o = { signal: abortController.signal }
    const pointers = heldFingers(surface, abortController.signal, () => {
      if (!pointers.size) {
        delete surface.dataset.dragging
      }
      trail = []
      twist = 0
      turning = false
    })
    /** How far the two fingers have turned, and whether the drawing follows. */
    let twist = 0
    let turning = false
    /** The last positions of a drag, to know its speed when it is let go. */
    let trail: { x: number; y: number; t: number }[] = []
    let traveled = 0
    let hasDragged = false
    let wasPinched = false
    /** From one finger to the other: how far, and in what direction. */
    const gap = () => {
      const [a, b] = [...pointers.values()]
      return a && b
        ? {
            d: Math.hypot(a.x - b.x, a.y - b.y),
            angle: Math.atan2(b.y - a.y, b.x - a.x),
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
          }
        : undefined
    }
    const press = (e: PointerEvent) => {
      if (e.button !== 0) {
        return
      }
      controller.stop()
      if (!pointers.size) {
        traveled = 0
        hasDragged = wasPinched = false
        trail = []
      }
      if (pointers.size < 2) {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      }
      if (pointers.size === 2) {
        wasPinched = true
        twist = 0
        turning = false
      }
    }
    const onMove = (e: PointerEvent) => {
      const before = pointers.get(e.pointerId)
      if (!before) {
        return
      }
      const dx = e.clientX - before.x
      const dy = e.clientY - before.y
      traveled += Math.hypot(dx, dy)
      // Under 5 px it is a shaky click, not a drag.
      if (!hasDragged && traveled < 5 && pointers.size < 2) {
        return
      }
      if (!hasDragged) {
        hasDragged = true
        for (const id of pointers.keys()) {
          surface.setPointerCapture(id)
        }
        surface.dataset.dragging = ""
      }
      const from = gap()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      controller.pan(dx / pointers.size, dy / pointers.size)
      trail.push({ x: e.clientX, y: e.clientY, t: performance.now() })
      if (trail.length > 12) {
        trail.shift()
      }
      const to = gap()
      if (!from?.d || !to?.d) {
        return
      }
      controller.zoomAt(from.d / to.d, to.x, to.y)
      const angle = shortest(to.angle - from.angle)
      twist += angle
      if (turning) {
        controller.turnAt(angle, to.x, to.y)
      } else {
        turning = Math.abs(twist) > TWIST
      }
    }
    const onRelease = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId) || pointers.size) {
        return
      }
      delete surface.dataset.dragging
      controller.straighten()
      if (!hasDragged || wasPinched || e.type === "pointercancel") {
        return
      }
      const now = performance.now()
      const recent = trail.filter(p => now - p.t < 90)
      const [first, last] = [recent[0], recent.at(-1)]
      if (first && last && last.t - first.t > 10) {
        controller.throwBy((last.x - first.x) / (last.t - first.t), (last.y - first.y) / (last.t - first.t))
      }
    }
    const onClickCapture = (e: MouseEvent) => {
      if (e.detail === 0 || (!hasDragged && !e.altKey)) {
        return
      }
      if (!hasDragged) {
        controller.glideAt(e.shiftKey ? 1.8 : 1 / 1.8, e.clientX, e.clientY)
      }
      e.stopPropagation()
      e.preventDefault()
      hasDragged = false
    }
    const onWheel = wheelHandler({
      zoom: (factor, x, y) => controller.zoomAt(1 / factor, x, y),
      pan: (dx, dy) => {
        controller.stop()
        controller.pan(dx, dy)
      },
    })
    // Option held: the pointer is a magnifying glass, a click zooms in, and out with Shift.
    const showKeys = (e: KeyboardEvent) => {
      if (e.key !== "Alt" && e.key !== "Shift") {
        return
      }
      if (e.altKey) {
        surface.dataset.zoom = e.shiftKey ? "out" : "in"
      } else {
        delete surface.dataset.zoom
      }
      // On Windows, Alt alone would open the menu of the browser.
      if (e.key === "Alt") {
        e.preventDefault()
      }
    }
    const hideKeys = () => void delete surface.dataset.zoom
    // Safari on a Mac tells a trackpad pinch with its own events. On a phone, the two fingers above already do it.
    let pinch = 1
    const onGesture = (event: Event) => {
      const e = event as SafariGesture
      e.preventDefault()
      if (pointers.size) {
        return
      }
      const angle = (e.rotation * Math.PI) / 180
      if (e.type === "gesturestart") {
        ;[pinch, twist, turning] = [1, 0, false]
        return
      }
      if (e.type === "gestureend") {
        return controller.straighten()
      }
      controller.zoomAt(pinch / e.scale, e.clientX, e.clientY)
      if (turning) {
        controller.turnAt(angle - twist, e.clientX, e.clientY)
      } else {
        turning = Math.abs(angle) > TWIST
      }
      ;[pinch, twist] = [e.scale, angle]
    }
    // The usual keys of an editor: ⌘+ and ⌘−, ⌘0 for the first look, Shift 1 for everything. Plain + − 0 work too.
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as Element
      if (e.altKey || !surface.clientWidth || target.closest?.('input, textarea, [role="dialog"]')) {
        return
      }
      if (e.key === "+" || e.key === "=") {
        controller.zoomBy(0.8)
      } else if (e.key === "-") {
        controller.zoomBy(1.25)
      } else if (e.code === "Digit0" || e.key === "0") {
        controller.showHome()
      } else if (e.code === "Digit1" && e.shiftKey && !e.metaKey) {
        controller.showAll()
      } else {
        return
      }
      e.preventDefault()
    }
    surface.addEventListener("pointerdown", press, o)
    surface.addEventListener("pointermove", onMove, o)
    // On window: a release outside the drawing (under the sheet, for example) counts too.
    addEventListener("pointerup", onRelease, o)
    addEventListener("pointercancel", onRelease, o)
    surface.addEventListener("click", onClickCapture, { ...o, capture: true })
    surface.addEventListener("wheel", onWheel, { ...o, passive: false })
    for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
      surface.addEventListener(type, onGesture, { ...o, passive: false })
    }
    addEventListener("keydown", onKey, o)
    addEventListener("keydown", showKeys, o)
    addEventListener("keyup", showKeys, o)
    addEventListener("blur", hideKeys, o)
    return () => abortController.abort()
  }, [controller])

  return (
    <div ref={ref} className={s.surface} {...props}>
      <canvas ref={canvas} className={s.drawing} aria-hidden="true" />
      {pages.map((page, i) => (
        <canvas key={i} ref={page} className={s.text} aria-hidden="true" />
      ))}
      {children}
    </div>
  )
}

export function Zoom({ children }: { children?: ReactNode }) {
  const controller = useCanvas()
  return (
    <ZoomControls.Root>
      {children}
      <ZoomControls.Group>
        <ZoomControls.ZoomOut onClick={() => controller.zoomBy(1 / 0.7)} />
        <ZoomControls.Level
          ref={element => {
            controller.level = element
            controller.showLevel()
          }}
        />
        <ZoomControls.ZoomIn onClick={() => controller.zoomBy(0.7)} />
      </ZoomControls.Group>
      <ZoomControls.Recenter onClick={() => controller.recenter()} />
    </ZoomControls.Root>
  )
}
