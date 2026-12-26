import { Dialog } from "@base-ui/react/dialog"
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react"
import { useI18n } from "../i18n"
import { originOf, setAway } from "../lib/flight"
import { COMPACT, MOBILE, reducedMotion, useMedia } from "../lib/media"
import { Stage, type Box } from "../lib/stage"
import { heldFingers } from "../lib/fingers"
import { wheelHandler } from "../lib/wheel"
import { BackIcon, ChevronIcon, CloseIcon, InfoIcon, MinusIcon, PlusIcon, TargetIcon } from "./icons"
import * as ScrollArea from "./ScrollArea"
import * as Tip from "./Tip"
import s from "./Viewer.module.css"

type State = {
  stage: Stage
  panel: boolean
  setPanel: (open: boolean) => void
  /** The marks of the page on screen, as the picture gave them. */
  marks: { current: Mark[] }
  /** The mark being read: the picture has moved to it. */
  active: number | null
  /** Shows a mark and moves the picture to it; null goes back to the whole picture. */
  activate: (index: number | null) => void
  /** The mark under the pointer or with the focus, on the picture or in the panel. */
  hot: number | null
  setHot: (index: number | null) => void
  /** Whether the marks are drawn on the picture. */
  marked: boolean
  setMarked: (on: boolean) => void
  /** A mark to show as soon as the next page is ready. */
  wanted: { current: number | null }
  close: () => void
}
/** A part of the picture worth pointing at. */
export type Mark = {
  box: Box
  label: string
  /** What is written there, word for word. */
  read?: string
}
const Context = createContext<State | null>(null)
export const useViewer = () => use(Context)!

const PANEL_WIDTH = 408

/**
 * Full screen and dark, to read an archive. The picture flies out of its thumbnail when the viewer opens
 * and back into it when it closes; everything else fades around it.
 */
export function Root({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const [stage] = useState(() => new Stage())
  const mobile = useMedia(MOBILE)
  /** A phone on its side: as wide as a small window, but with hardly any height. */
  const low = useMedia("(max-height: 500px)")
  const [panel, setPanel] = useState(() => !matchMedia(COMPACT).matches)
  const marks = useRef<Mark[]>([])
  const wanted = useRef<number | null>(null)
  const [active, setActive] = useState<number | null>(null)
  const [hot, setHot] = useState<number | null>(null)
  const [marked, setMarked] = useState(true)
  const activate = (index: number | null) => {
    const mark = index === null ? undefined : marks.current[index]
    setActive(mark ? index : null)
    // Room for the words of the mark, shown under it: about 34 characters a line.
    const room = mark?.read ? Math.min(240, 64 + Math.ceil(mark.read.length / 34) * 24) : 0
    void (mark ? stage.focus(mark.box, room) : stage.reset())
  }
  // Focus goes to the viewer itself, not to its first button: no tooltip opens by itself, and Escape closes at once.
  const popup = useRef<HTMLDivElement>(null)
  const isOpen = useRef(open)
  isOpen.current = open
  // The dialog stays in place while the picture travels back: it only closes once the picture has landed.
  // This holds for every way out, the back button of the browser included, where no event can be held back.
  const [shown, setShown] = useState(open)
  if (open && !shown) {
    setShown(true)
  }
  const leaving = shown && !open

  // Room kept free around the picture: the bars, the caption and the panel.
  useLayoutEffect(() => {
    const beside = panel ? PANEL_WIDTH + 14 : 0
    if (mobile) {
      stage.inset = { top: 72, right: 12, bottom: panel ? Math.round(innerHeight * 0.5) + 12 : 150, left: 12 }
    } else if (low) {
      stage.inset = { top: 68, right: 76 + beside, bottom: 64, left: 76 }
    } else {
      stage.inset = { top: 84, right: 92 + beside, bottom: 128, left: 92 }
    }
    if (stage.size.w && stage.fitted && isOpen.current) {
      void stage.glide(stage.fit())
    }
  }, [stage, mobile, low, panel])

  useEffect(() => {
    if (open) {
      // Reopened while it was leaving: the picture turns round from where it is.
      if (stage.layer?.isConnected && stage.size.w) {
        stage.layer.removeAttribute("data-fading")
        stage.fitted = true
        void stage.glide(stage.fit())
      }
      return
    }
    setActive(null)
    // The closing is ours: the picture goes back to its thumbnail, then the dialog is removed.
    let current = true
    void leave(stage).then(() => {
      // Reopened meanwhile: the opening has taken over.
      if (!current || isOpen.current) {
        return
      }
      setAway(null)
      setShown(false)
    })
    return () => void (current = false)
  }, [open, stage])

  useEffect(() => {
    if (!open) {
      return
    }
    const onResize = () => stage.fitted && stage.size.w && stage.set(stage.fit())
    addEventListener("resize", onResize)
    return () => removeEventListener("resize", onResize)
  }, [open, stage])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).matches("input, textarea")) {
      return
    }
    if (e.key === "+" || e.key === "=") {
      void stage.zoomBy(1.4)
    } else if (e.key === "-") {
      void stage.zoomBy(1 / 1.4)
    } else if (e.key === "0") {
      activate(null)
    } else if (e.key === "i") {
      setPanel(!panel)
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && marks.current.length) {
      // From one mark to the next; left and right stay for the documents.
      const count = marks.current.length
      const step = e.key === "ArrowDown" ? 1 : -1
      const start = step > 0 ? 0 : count - 1
      activate(active === null ? start : (active + step + count) % count)
    } else {
      return
    }
    e.preventDefault()
  }

  return (
    <Context
      value={{
        stage,
        panel,
        setPanel,
        marks,
        active,
        activate,
        hot,
        setHot,
        marked,
        setMarked,
        wanted,
        close: onClose,
      }}
    >
      <Dialog.Root open={shown} onOpenChange={o => !o && onClose()}>
        <Dialog.Portal>
          <Dialog.Popup
            ref={popup}
            initialFocus={popup}
            className={s.viewer}
            data-leaving={leaving ? "" : undefined}
            data-panel={panel ? "" : undefined}
            style={{ "--panel": `${PANEL_WIDTH}px` } as CSSProperties}
            onKeyDown={onKeyDown}
          >
            <div className={s.backdrop} />
            {children}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </Context>
  )
}

/** The document whose thumbnail the picture can fly back to; null when the page on screen is not the one of the thumbnail. */
let currentId: string | null = null
/** Back into the thumbnail when it is on screen; otherwise the picture just fades with the rest. */
async function leave(stage: Stage) {
  const origin = currentId && stage.size.w && !reducedMotion() ? originOf(currentId) : null
  if (origin) {
    stage.layer?.removeAttribute("data-fading")
    // Never left waiting on an animation that was cut short.
    await Promise.race([stage.glide(stage.over(origin)), new Promise(resolve => setTimeout(resolve, 700))])
  } else {
    stage.layer?.setAttribute("data-fading", "")
    await new Promise(resolve => setTimeout(resolve, 200))
  }
}

const NO_MARKS: Mark[] = []
/** The picture, with pan and zoom: drag, two fingers, pinch, double click, and + − 0 on the keyboard. */
export function Picture({
  id,
  src,
  alt,
  marks = NO_MARKS,
  cover = true,
  children,
}: {
  id: string
  src: string
  alt: string
  marks?: Mark[]
  cover?: boolean
  children?: ReactNode
}) {
  const { t } = useI18n()
  const { stage, marks: shared, active, activate, hot, setHot, marked, wanted, close } = useViewer()
  shared.current = marks
  const reading = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  // Kept with its address: after a change of page, the size of the previous picture must not be used.
  const [loaded, setSize] = useState<{ src: string; size: { w: number; h: number } | "missing" } | null>(null)
  const size = loaded?.src === src ? loaded.size : null
  const entered = useRef(false)
  const toggle = useRef<(index: number) => void>(() => {})
  toggle.current = index => activate(active === index ? null : index)

  useEffect(() => {
    let alive = true
    const ready = (w: number, h: number) => alive && setSize({ src, size: { w, h } })
    // The thumbnail has already loaded this picture: its size is known at once, and the flight starts on the first frame.
    const origin = cover ? originOf(id) : null
    if (origin) {
      ready(origin.naturalWidth, origin.naturalHeight)
    } else {
      const image = new window.Image()
      image.onload = () => ready(image.naturalWidth, image.naturalHeight)
      image.onerror = () => alive && setSize({ src, size: "missing" })
      image.src = src
    }
    return () => void (alive = false)
  }, [id, src, cover])

  useLayoutEffect(() => {
    if (!size || size === "missing") {
      return
    }
    stage.frame = frame.current
    stage.layer = layer.current
    stage.size = size
    stage.fitted = true
    currentId = cover ? id : null
    const origin = entered.current ? null : originOf(id)
    entered.current = true
    setAway(id)
    if (origin) {
      stage.set(stage.over(origin))
      void stage.glide(stage.fit())
    } else {
      stage.set(stage.fit())
    }
    // A mark of this page was asked for from another page.
    if (wanted.current !== null) {
      const index = wanted.current
      wanted.current = null
      activate(index)
    }
    return () => stage.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, size, id, src])

  // The words of the active mark, in plain letters, under it; above when there is no room under. Never over it.
  useLayoutEffect(() => {
    const place = () => {
      const label = reading.current
      const zone = label?.parentElement?.querySelector<HTMLElement>('[data-zone][aria-pressed="true"]')
      const area = frame.current?.getBoundingClientRect()
      if (!label || !zone || !area) {
        return
      }
      const z = zone.getBoundingClientRect()
      const height = label.offsetHeight + 12
      const below = z.bottom + height <= area.bottom - stage.inset.bottom
      const above = z.top - height >= area.top + stage.inset.top
      label.dataset.side = below || !above ? "bottom" : "top"
    }
    stage.onChange = place
    place()
    return () => void (stage.onChange = null)
  }, [stage, active, size, marks])

  useEffect(() => {
    const element = frame.current
    if (!element || !size || size === "missing") {
      return
    }
    const abort = new AbortController()
    const o = { signal: abort.signal }
    const pointers = heldFingers(element, abort.signal, () => !pointers.size && delete element.dataset.dragging)
    let traveled = 0
    const gap = () => {
      const [a, b] = [...pointers.values()]
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest("button, a")) {
        return
      }
      stage.stop()
      if (!pointers.size) {
        traveled = 0
      }
      if (pointers.size < 2) {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        element.setPointerCapture(e.pointerId)
      }
    }
    const onMove = (e: PointerEvent) => {
      const before = pointers.get(e.pointerId)
      if (!before) {
        return
      }
      const [dx, dy] = [e.clientX - before.x, e.clientY - before.y]
      traveled += Math.hypot(dx, dy)
      if (traveled < 4 && pointers.size < 2) {
        return
      }
      element.dataset.dragging = ""
      const d0 = gap()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      stage.pan(dx / pointers.size, dy / pointers.size)
      const d1 = gap()
      if (d0 && d1) {
        const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }]
        stage.zoomAt(d1 / d0, (a.x + b.x) / 2, (a.y + b.y) / 2)
      }
    }
    const onUp = (e: PointerEvent) => {
      const held = pointers.delete(e.pointerId)
      if (!pointers.size) {
        delete element.dataset.dragging
      }
      // A plain click on the dark background, beside the picture, closes the viewer.
      if (!held || e.type !== "pointerup" || pointers.size || traveled >= 4) {
        return
      }
      const under = document.elementFromPoint(e.clientX, e.clientY)
      const zone = under?.closest<HTMLElement>("[data-zone]")
      // A click on a mark is a click on its line in the panel.
      if (zone) {
        toggle.current(Number(zone.dataset.zone))
      } else if (under === element) {
        close()
      }
    }
    const onWheel = wheelHandler({
      zoom: (factor, x, y) => stage.zoomAt(factor, x, y),
      pan: (dx, dy) => stage.pan(dx, dy),
    })
    const onDoubleClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("button, a")) {
        return
      }
      if ((e.target as HTMLElement).closest("[data-zone]")) {
        return
      }
      if (stage.isZoomed()) {
        activate(null)
      } else {
        stage.zoomAt(1, e.clientX, e.clientY)
        void stage.zoomBy(2.5)
      }
    }
    element.addEventListener("pointerdown", onDown, o)
    element.addEventListener("pointermove", onMove, o)
    element.addEventListener("pointerup", onUp, o)
    element.addEventListener("pointercancel", onUp, o)
    element.addEventListener("wheel", onWheel, { ...o, passive: false })
    element.addEventListener("dblclick", onDoubleClick, o)
    return () => abort.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, size, close])

  const activeMark = active === null ? undefined : marks[active]
  return (
    <div ref={frame} className={s.frame}>
      {size && size !== "missing" ? (
        <div ref={layer} className={s.layer} data-viewer-layer="" style={{ width: size.w, height: size.h }}>
          <img key={id} src={src} alt={alt} width={size.w} height={size.h} draggable={false} />
          {/* The largest first, so that a small mark inside a large one stays on top. */}
          {marks
            .map((mark, index) => ({ mark, index }))
            .sort((a, b) => b.mark.box[2] * b.mark.box[3] - a.mark.box[2] * a.mark.box[3])
            .map(({ mark: { box, label }, index }) => (
              <div
                key={index}
                role="button"
                tabIndex={marked || active === index ? 0 : -1}
                className={s.zone}
                data-zone={index}
                data-hot={hot === index ? "" : undefined}
                data-hidden={marked || active === index ? undefined : ""}
                aria-label={label}
                aria-pressed={active === index}
                style={{
                  left: `${box[0] * 100}%`,
                  top: `${box[1] * 100}%`,
                  width: `${box[2] * 100}%`,
                  height: `${box[3] * 100}%`,
                }}
                onPointerEnter={() => setHot(index)}
                onPointerLeave={() => setHot(null)}
                onFocus={() => setHot(index)}
                onBlur={() => setHot(null)}
                onKeyDown={e => {
                  if (e.key !== "Enter" && e.key !== " ") {
                    return
                  }
                  e.preventDefault()
                  toggle.current(index)
                }}
              />
            ))}
          {activeMark?.read && (
            <div
              ref={reading}
              className={s.reading}
              lang=""
              style={
                {
                  left: `${activeMark.box[0] * 100}%`,
                  top: `${(activeMark.box[1] + activeMark.box[3]) * 100}%`,
                  bottom: `${(1 - activeMark.box[1]) * 100}%`,
                  "--zone-width": activeMark.box[2] * size.w,
                } as CSSProperties
              }
            >
              <small>{t.viewer.read}</small>
              {activeMark.read}
            </div>
          )}
        </div>
      ) : (
        <div className={s.waiting}>{size ? t.imageNotFound : t.loading}</div>
      )}
      {children}
    </div>
  )
}

/** Fades in once the picture has left its thumbnail, and out before it goes back. */
function Chrome({ className, ...props }: ComponentProps<"div">) {
  return <div className={`${s.chrome} ${className ?? ""}`} {...props} />
}

export function Counter({ index, total }: { index: number; total: number }) {
  const digits = Math.max(2, String(total).length)
  const pad = (n: number) => String(n).padStart(digits, "0")
  return (
    <Chrome className={s.counter}>
      {pad(index)}
      <span>/</span>
      {pad(total)}
    </Chrome>
  )
}

export function Actions({ children }: { children: ReactNode }) {
  return <Chrome className={s.actions}>{children}</Chrome>
}
function Round({ label, ...props }: ComponentProps<"button"> & { label: string }) {
  return (
    <Tip.On text={label}>
      <button type="button" className={s.round} aria-label={label} {...props} />
    </Tip.On>
  )
}
export function Link({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Tip.On text={label}>
      <a className={s.round} href={href} target="_blank" rel="noreferrer" aria-label={label}>
        {children}
      </a>
    </Tip.On>
  )
}
export function PanelToggle() {
  const { t } = useI18n()
  const { panel, setPanel } = useViewer()
  return (
    <Round label={t.viewer.information} aria-pressed={panel} onClick={() => setPanel(!panel)}>
      <InfoIcon />
    </Round>
  )
}
export function Close() {
  const { t } = useI18n()
  return (
    <Tip.On text={t.closeImage}>
      <Dialog.Close className={s.round} data-viewer-close="" aria-label={t.closeImage}>
        <CloseIcon />
      </Dialog.Close>
    </Tip.On>
  )
}

/** Previous and next, on the sides of the picture and with the arrow keys. */
export function Browse({ onPrevious, onNext }: { onPrevious: () => void; onNext: () => void }) {
  const { t } = useI18n()
  const latest = useRef({ onPrevious, onNext })
  latest.current = { onPrevious, onNext }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).matches('input, textarea, [role="tab"]')) {
        return
      }
      if (e.key === "ArrowLeft") {
        latest.current.onPrevious()
      } else if (e.key === "ArrowRight") {
        latest.current.onNext()
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [])
  return (
    <>
      <Chrome className={s.previous}>
        <Round label={t.viewer.previous} onClick={onPrevious}>
          <BackIcon />
        </Round>
      </Chrome>
      <Chrome className={s.next}>
        <Round label={t.viewer.next} onClick={onNext}>
          <ChevronIcon />
        </Round>
      </Chrome>
    </>
  )
}

export function Caption({ children }: { children: ReactNode }) {
  return <Chrome className={s.caption}>{children}</Chrome>
}
export function Title({ children }: { children: ReactNode }) {
  return <Dialog.Title className={s.title}>{children}</Dialog.Title>
}
export function Reference({ children }: { children: ReactNode }) {
  return <Dialog.Description className={s.reference}>{children}</Dialog.Description>
}

export function Zoom() {
  const { t } = useI18n()
  const { stage, activate } = useViewer()
  return (
    <Chrome className={s.zoom} role="group" aria-label={t.zoom}>
      <button type="button" aria-label={t.zoomOut} onClick={() => void stage.zoomBy(1 / 1.4)}>
        <MinusIcon />
      </button>
      <Tip.On text={t.recenter}>
        <button
          type="button"
          className={s.level}
          aria-label={t.recenter}
          onClick={() => activate(null)}
          ref={element => {
            stage.level = element
            stage.refresh()
          }}
        />
      </Tip.On>
      <button type="button" aria-label={t.zoomIn} onClick={() => void stage.zoomBy(1.4)}>
        <PlusIcon />
      </button>
    </Chrome>
  )
}

/** What is known about the document, to the right of the picture. Slides in; the picture makes room. */
export function Panel({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const { panel } = useViewer()
  return (
    <aside className={s.panel} aria-label={t.viewer.information} inert={!panel}>
      <ScrollArea.Root className={s.panelScroll}>
        <ScrollArea.Viewport>
          <div className={s.panelContent}>{children}</div>
        </ScrollArea.Viewport>
        <ScrollArea.Bar className={s.panelBar} />
      </ScrollArea.Root>
    </aside>
  )
}
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className={s.eyebrow}>{children}</p>
}
export function Heading({ children }: { children: ReactNode }) {
  return <h2 className={s.heading}>{children}</h2>
}
export function Text({ children }: { children: ReactNode }) {
  return <p className={s.text}>{children}</p>
}
export function Section({ children }: { children: ReactNode }) {
  return <section className={s.section}>{children}</section>
}
export function Label({ children }: { children: ReactNode }) {
  return <h3 className={s.label}>{children}</h3>
}
export function Items({ children }: { children: ReactNode }) {
  return <ul className={s.items}>{children}</ul>
}

/**
 * A mark of the picture, as a line of the panel: the explanation first, then the words of the record.
 * Line and mark light up together; a click moves the picture to the mark, a second click goes back.
 * `onSelect` replaces the click, for a mark that is on another page.
 */
export function Highlight({
  index,
  read,
  onSelect,
  children,
}: {
  index?: number
  read?: string
  onSelect?: () => void
  children: ReactNode
}) {
  const { active, activate, hot, setHot } = useViewer()
  const here = index !== undefined
  const on = here && active === index
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (on) {
      button.current?.scrollIntoView({ block: "nearest" })
    }
  }, [on])
  const point = (index: number | null) => here && setHot(index)
  return (
    <li>
      <button
        ref={button}
        type="button"
        className={s.item}
        aria-pressed={on}
        data-hot={here && hot === index ? "" : undefined}
        onPointerEnter={() => point(index!)}
        onPointerLeave={() => point(null)}
        onFocus={() => point(index!)}
        onBlur={() => point(null)}
        onClick={() => (onSelect ? onSelect() : here && activate(on ? null : index))}
      >
        <TargetIcon />
        <span>
          {children}
          {read && (
            <q className={s.read} lang="">
              {read}
            </q>
          )}
        </span>
      </button>
    </li>
  )
}
/** Shows or hides the marks on the picture. */
export function MarksToggle() {
  const { t } = useI18n()
  const { marked, setMarked } = useViewer()
  return (
    <Round label={t.viewer.marks} aria-pressed={marked} onClick={() => setMarked(!marked)}>
      <TargetIcon />
    </Round>
  )
}
/** From one image of the record to the next, with the buttons or Page Up and Page Down. */
export function Pages({ index, total, onChange }: { index: number; total: number; onChange: (index: number) => void }) {
  const { t } = useI18n()
  const latest = useRef({ index, total, onChange })
  latest.current = { index, total, onChange }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { index, total, onChange } = latest.current
      if (e.key === "PageDown" && index < total - 1) {
        onChange(index + 1)
      } else if (e.key === "PageUp" && index > 0) {
        onChange(index - 1)
      } else {
        return
      }
      e.preventDefault()
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [])
  return (
    <Chrome className={s.pages} role="group" aria-label={t.viewer.page(index + 1, total)}>
      <button
        type="button"
        aria-label={t.viewer.previousPage}
        disabled={index === 0}
        onClick={() => onChange(index - 1)}
      >
        <BackIcon />
      </button>
      <span aria-hidden="true">{t.viewer.page(index + 1, total)}</span>
      <button
        type="button"
        aria-label={t.viewer.nextPage}
        disabled={index === total - 1}
        onClick={() => onChange(index + 1)}
      >
        <ChevronIcon />
      </button>
    </Chrome>
  )
}
/** A heading inside the list of marks, when the record has several pages. */
export function Group({ children }: { children: ReactNode }) {
  return <li className={s.group}>{children}</li>
}
export function Row({ media, children, ...props }: ComponentProps<"button"> & { media?: ReactNode }) {
  return (
    <li>
      <button type="button" className={s.item} data-row="" {...props}>
        {media}
        <span>{children}</span>
        <ChevronIcon />
      </button>
    </li>
  )
}
export function Detail({ children }: { children: ReactNode }) {
  return <small className={s.detail}>{children}</small>
}
export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={s.sourceLink} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}
