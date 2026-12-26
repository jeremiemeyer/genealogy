import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react"
import {
  absoluteFrom,
  birthYear,
  childOf,
  fullName,
  generation,
  kinship,
  lifeYears,
  linkScore,
  MAX_SCORE,
  pendingLink,
  person,
  proofOf,
  relativeTo,
  tint,
  yearRange,
} from "../data"
import type { Person } from "../data/types"
import { useI18n, type I18n } from "../i18n"
import { textWidth, useFontsReady } from "../lib/media"
import { centerOn, openPerson } from "../lib/route"
import { Surface, useCanvas, type Frame, type Painter, type Writer, type Zone } from "./Canvas"
import s from "./FanChart.module.css"

/** A half disc opening to the top, or a full one: the father's side above, the mother's side below. */
export type Shape = "fan" | "circle"

const CENTER = 64
/** The first rings carry text along the arc; after them, text runs along the radius and rings are deeper. */
const LAYOUTS = {
  fan: { from: -Math.PI, sweep: Math.PI, arcRings: 2, arcThickness: 88, radialThickness: 204 },
  // Every cell is twice as wide as in the fan: more rings can bend their text, and the others need less depth.
  circle: { from: -Math.PI, sweep: 2 * Math.PI, arcRings: 4, arcThickness: 88, radialThickness: 150 },
} as const
const SERIF = '"Newsreader Variable", Georgia, serif'
const SANS = "-apple-system, BlinkMacSystemFont, Inter, system-ui, sans-serif"
/** A link outside the scoring: neither weak nor strong. */
export const SETTLED_FILL = "#e8e6dd"
const mix = (a: number[], b: number[], k: number) =>
  `rgb(${a.map((x, i) => Math.round(x * k + b[i]! * (1 - k))).join(" ")})`
/** Evidence gathered: one hue, deeper with every point. Never a red-to-green scale, it is not a verdict. */
export const proofFill = (score: number, max: number) => mix([134, 178, 140], [245, 244, 237], score / max)

const radius = (g: number, shape: Shape) => {
  const { arcRings, arcThickness, radialThickness } = LAYOUTS[shape]
  return CENTER + Math.min(g, arcRings) * arcThickness + Math.max(0, g - arcRings) * radialThickness
}
const polar = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as const

function angles(place: number, shape: Shape) {
  const g = generation(place)
  const { from, sweep } = LAYOUTS[shape]
  const step = sweep / 2 ** g
  const a0 = from + step * (place - 2 ** g)
  return { g, step, a0, a1: a0 + step, middle: a0 + step / 2, r0: radius(g - 1, shape), r1: radius(g, shape) }
}

/** The box around a cell. */
function boundsOf(place: number, shape: Shape): Zone {
  if (place === 1) {
    return { left: -CENTER, top: -CENTER, right: CENTER, bottom: CENTER }
  }
  const { a0, step, r0, r1 } = angles(place, shape)
  const points = Array.from({ length: 9 }, (_, i) => a0 + (step * i) / 8).flatMap(a => [polar(r0, a), polar(r1, a)])
  const [xs, ys] = [points.map(q => q[0]), points.map(q => q[1])]
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }
}

/** A whole disc is too small to read at once: the first look is on the closest generations, the size of the screen. */
const HOME_RINGS = 5
export function homeFrame(places: number[], shape: Shape): Frame {
  const whole = fanFrame(places, shape)
  if (shape === "fan") {
    return whole
  }
  const r = radius(Math.min(HOME_RINGS, Math.max(...places.map(generation), 1)), shape) + 12
  return whole.w <= 2 * r ? whole : { x: -r, y: -r, w: 2 * r, h: 2 * r }
}

/** The cells that exist, not the whole disc, so an uneven tree still fills the screen. */
export function fanFrame(places: number[], shape: Shape): Frame {
  let [x0, y0, x1, y1] = [-CENTER, -CENTER, CENTER, CENTER]
  for (const place of places) {
    const b = boundsOf(place, shape)
    x0 = Math.min(x0, b.left)
    y0 = Math.min(y0, b.top)
    x1 = Math.max(x1, b.right)
    y1 = Math.max(y1, b.bottom)
  }
  const [w, h] = [x1 - x0, y1 - y0]
  // Room for the header above and the navigation below.
  return shape === "fan"
    ? { x: x0 - w * 0.04, y: y0 - h * 0.14, w: w * 1.08, h: h * 1.34 }
    : { x: x0 - w * 0.03, y: y0 - h * 0.12, w: w * 1.06, h: h * 1.34 }
}

/** Who is under a point of the drawing, by place: straight from the angle and the distance, no search. */
function placeAt(x: number, y: number, shape: Shape): number | undefined {
  const r = Math.hypot(x, y)
  if (r <= CENTER) {
    return 1
  }
  let g = 1
  while (g < 40 && r > radius(g, shape)) {
    g++
  }
  const { from, sweep } = LAYOUTS[shape]
  const turn = (Math.atan2(y, x) - from + 4 * Math.PI) % (2 * Math.PI)
  return turn >= sweep ? undefined : 2 ** g + Math.floor((turn / sweep) * 2 ** g)
}

/* ---------- Drawing ---------- */

/** A line of text, ready to be placed. Sizes are in units of the drawing. */
type Line = {
  text: string
  size: number
  font: "serif" | "sans"
  color: string
  y: number
}
/** A line measured once and for all: painting it again only draws. */
type Run = {
  text: string
  font: string
  color: string
  x: number
  letters?: { text: string; x: number; y: number; cos: number; sin: number; half: number }[]
}
type Ready = {
  size: number
  y: number
  width: number
  shift: number
  runs: Run[]
}
/** The status point: read as part of the line it opens, like a bullet. */
type Mark = {
  x: number
  y: number
  r: number
}
type Drawn = {
  number: number
  path: Path2D
  bounds: Zone
  fill: string
  alpha: number
  textAlpha: number
  unproven: boolean
  /** Runs one after the other on the same line, centered together. */
  lines: Ready[]
  /** Text along the arc: the radius and the angle of its middle. Otherwise text along the radius. */
  arc?: { r: number; middle: number; flipped: boolean }
  straight?: { x: number; y: number; angle: number }
  point?: { x: number; y: number; r: number; link: string | undefined }
}

const INK = "#1f201c"
const BACKGROUND = "#f7f6f1"
const CARD = "#fdfcf9"
type PointStyle = {
  fill: string
  stroke?: string
  dash?: number[]
}
const POINTS: Record<string, PointStyle> = {
  familyBook: { fill: "#c08a2b" },
  stated: { fill: CARD, stroke: "#8a8c82" },
  onlineTree: { fill: CARD, stroke: "#b4532a", dash: [2, 1.6] },
}
const RECORD: PointStyle = { fill: "#2f7d4f" }

const fontOf = (line: Pick<Line, "font" | "size">) => `${line.size}px ${line.font === "serif" ? SERIF : SANS}`
const measure = (text: string, size: number) => textWidth(text, `${size}px ${SERIF}`)
const firstGiven = (p: Person) => p.firstName.split(" ")[0]!
/** The surname is set smaller, so capitals don't shout. */
const SURNAME = 0.8
const NAME_COLOR = INK
const SURNAME_COLOR = "#3a3c34"
const DATES_COLOR = "#5f6158"

/**
 * Fits a name on one line of `width`. Every given name is kept as long as the text stays
 * above 82 % of its size; then only the first given name, then its initial.
 * The text can never be wider than its cell.
 */
function fitName(p: Person, width: number, size: number) {
  const forms = [p.firstName, firstGiven(p), `${p.firstName[0]}.`]
  const widthOf = (first: string) => measure(`${first} `, size) + measure(p.lastName, size * SURNAME) * 1.04
  const first = forms.find(f => widthOf(f) * 0.82 <= width) ?? forms.at(-1)!
  return { first, size: size * Math.min(1, width / widthOf(first)) }
}

/** Given name, surname, years, one under the other. */
function stacked(p: Person, width: number, size: number, detail: string): Line[][] {
  const first = [p.firstName, firstGiven(p)].find(f => measure(f, size) <= width) ?? firstGiven(p)
  const k = Math.min(1, width / Math.max(measure(first, size), measure(p.lastName, size * 0.66) * 1.1))
  return [
    [{ text: first, size: size * k, font: "serif", color: NAME_COLOR, y: -size * 0.42 }],
    [{ text: p.lastName, size: size * 0.66 * k, font: "serif", color: SURNAME_COLOR, y: size * 0.52 }],
    ...(detail
      ? [[{ text: detail, size: Math.min(11.5, size * 0.6), font: "sans", color: DATES_COLOR, y: size * 1.45 } as Line]]
      : []),
  ]
}

/** One line along the radius, and the years under it while the cell is tall enough. */
function inline(p: Person, width: number, height: number, detail: string): Line[][] {
  const twoLines = detail !== "" && height >= 24
  const base = twoLines ? Math.min(15.5, height / 2.9) : Math.min(15.5, height * 0.66)
  const { first, size } = fitName(p, width, base)
  const y = twoLines ? -size * 0.22 : size * 0.33
  return [
    [
      { text: `${first} `, size, font: "serif", color: NAME_COLOR, y },
      { text: p.lastName, size: size * SURNAME, font: "serif", color: SURNAME_COLOR, y },
    ],
    ...(twoLines
      ? [
          [
            {
              text: detail,
              size: Math.min(11.5, size * 0.78),
              font: "sans",
              color: DATES_COLOR,
              y: size * 0.95,
            } as Line,
          ],
        ]
      : []),
  ]
}

function outlineOf(place: number, shape: Shape) {
  const path = new Path2D()
  if (place === 1) {
    path.arc(0, 0, CENTER - 3, 0, 2 * Math.PI)
    return path
  }
  const { a0, a1, r0, r1 } = angles(place, shape)
  path.arc(0, 0, r1, a0, a1)
  path.arc(0, 0, r0, a1, a0, true)
  path.closePath()
  return path
}

/** `turn`: how far the whole drawing is turned on screen. */
function layOut(place: number, shape: Shape, turn: number) {
  const { g, step, middle, r0, r1 } = angles(place, shape)
  const isArc = g <= LAYOUTS[shape].arcRings
  const r = (r0 + r1) / 2
  const [x, y] = polar(r, middle)
  // Never upside down.
  const straight = { x, y, angle: middle + (Math.cos(middle + turn) < -1e-9 ? Math.PI : 0) }
  return {
    g,
    isArc,
    arc: isArc ? { r, middle, flipped: Math.sin(middle + turn) > 1e-9 } : undefined,
    straight: isArc ? undefined : straight,
    /** Room for the text, along its reading direction and across it. */
    width: isArc ? Math.min(r * step - 22, 260) : r1 - r0 - (shape === "circle" ? 26 : 32),
    height: isArc ? r1 - r0 : r0 * step,
  }
}

type Options = {
  center: number
  shape: Shape
  proof: boolean
  t: I18n["t"]
  turn: number
}

/** Size of the text on the first rings. */
const ARC_TEXT: Record<number, number> = { 1: 20, 2: 17 }

function drawnCell(number: number, { center, shape, proof, t, turn }: Options): Drawn {
  const place = relativeTo(center, number)!
  const p = person(number)!
  const { g, isArc, arc, straight, width, height } = layOut(place, shape, turn)
  const score = linkScore(number)
  const settled = proofOf(number)?.settled
  const years = birthYear(p) || yearRange(t, p) !== t.datesToBeFound ? yearRange(t, p) : ""
  const evidence = score === undefined ? "" : `${score}/${MAX_SCORE}`
  const detail = proof ? evidence : years
  const pending = pendingLink(number, center) !== undefined
  const roomy = isArc || (shape === "circle" && height >= 50)
  const lines = roomy ? stacked(p, width, isArc ? (ARC_TEXT[g] ?? 15.5) : 16, detail) : inline(p, width, height, detail)
  const evidenceFill = settled ? SETTLED_FILL : proofFill(score ?? 0, MAX_SCORE)
  const paleness = pending ? 0.24 : Math.max(0.62, 1 - (g - 1) * 0.07)
  const last = lines.at(-1)!
  const mark = proof ? undefined : markOf(last)
  return {
    number,
    path: outlineOf(place, shape),
    bounds: boundsOf(place, shape),
    fill: proof ? evidenceFill : tint(place),
    alpha: proof ? 1 : paleness,
    // The branch waits for a record: still readable, but visibly not settled.
    textAlpha: pending && !proof ? 0.62 : 1,
    unproven: proof && !score && !settled,
    lines: lines.map(line => ready(line, arc, line === last ? mark?.room : 0)),
    ...(arc && { arc }),
    ...(straight && { straight }),
    ...(mark && { point: { ...placed(mark, arc, straight), r: mark.r, link: p.link } }),
  }
}

function drawnCenter(center: number, turn: number): Drawn {
  const p = person(center)!
  const room = 2 * CENTER - 26
  const first = center === 1 ? p.firstName : firstGiven(p)
  const fit = (text: string, size: number) => size * Math.min(1, room / measure(text, size))
  return {
    number: center,
    path: outlineOf(1, "fan"),
    bounds: boundsOf(1, "fan"),
    fill: CARD,
    alpha: 1,
    textAlpha: 1,
    unproven: false,
    lines: [
      [{ text: first, size: fit(first, 19), font: "serif", color: NAME_COLOR, y: center === 1 ? 2 : -7 }],
      ...(center > 1
        ? [
            [
              {
                text: p.lastName,
                size: fit(p.lastName, 12.5) * 0.95,
                font: "serif",
                color: SURNAME_COLOR,
                y: 9,
              } as Line,
            ],
          ]
        : []),
      [{ text: birthYear(p) ?? "", size: 11.5, font: "sans", color: DATES_COLOR, y: center === 1 ? 20 : 26 } as Line],
    ].map(line => ready(line as Line[], undefined)),
    straight: { x: 0, y: 0, angle: -turn },
  }
}

/** Text smaller than this on screen (px) can't be read: a quiet bar stands for it, as in a design tool. */
const LEGIBLE = 1.5
/** Names and letters written in one frame. */
const PIECES = 60

/** The point in front of a line: always the last one, so the dates when they are known. `room` is what it takes from the line. */
function markOf(line: Line[]): Mark & { room: number } {
  const { size, font, y } = line[0]!
  const r = size * (font === "sans" ? 0.31 : 0.25)
  const room = 2 * r + size * (font === "sans" ? 0.45 : 0.28)
  const width = line.reduce((sum, run) => sum + textWidth(run.text, fontOf(run)), 0)
  // At mid-height of the digits, or of the small letters of a name.
  return { x: -(width + room) / 2 + r, y: y - size * (font === "sans" ? 0.36 : 0.26), r, room }
}
/** From the line to the drawing. */
function placed({ x, y }: Mark, arc: Drawn["arc"], straight: Drawn["straight"]) {
  if (arc) {
    const at = arc.r + (arc.flipped ? y : -y)
    const [px, py] = polar(at, arc.middle + ((arc.flipped ? -1 : 1) * x) / at)
    return { x: px, y: py }
  }
  const [cos, sin] = [Math.cos(straight!.angle), Math.sin(straight!.angle)]
  return { x: straight!.x + x * cos - y * sin, y: straight!.y + x * sin + y * cos }
}

/** Measures a line, and for a bent one, places every letter along the ring. `room` is kept free in front of it. */
function ready(line: Line[], arc: Drawn["arc"], room = 0): Ready {
  const { size, y } = line[0]!
  const width = line.reduce((sum, run) => sum + textWidth(run.text, fontOf(run)), 0)
  let x = (room - width) / 2
  const runs = line.map(run => {
    const font = fontOf(run)
    const placed: Run = { text: run.text, font, color: run.color, x }
    if (arc) {
      const at = arc.r + (arc.flipped ? y : -y)
      const way = arc.flipped ? -1 : 1
      let before = 0
      placed.letters = Array.from(run.text, (text, i) => {
        // Measured from the start of the word, so that kerning is kept.
        const after = textWidth(run.text.slice(0, i + 1), font)
        const angle = arc.middle + (way * (x + (before + after) / 2)) / at
        const turn = angle + (way * Math.PI) / 2
        const letter = {
          text,
          x: at * Math.cos(angle),
          y: at * Math.sin(angle),
          cos: Math.cos(turn),
          sin: Math.sin(turn),
          half: (after - before) / 2,
        }
        before = after
        return letter
      }).filter(l => l.text !== " ")
    }
    x += textWidth(run.text, font)
    return placed
  })
  return { size, y, width, shift: room / 2, runs }
}

/** `m` is the transform that puts the drawing on screen; setting it whole is much cheaper than saving and restoring. */
function drawText(ctx: CanvasRenderingContext2D, cell: Drawn, k: number, m: DOMMatrix) {
  const place = (x: number, y: number, cos: number, sin: number) => {
    const [a, b] = [m.a * cos - m.b * sin, m.a * sin + m.b * cos]
    ctx.setTransform(a, b, -b, a, m.a * x - m.b * y + m.e, m.b * x + m.a * y + m.f)
  }
  const { straight, arc } = cell
  if (straight) {
    place(straight.x, straight.y, Math.cos(straight.angle), Math.sin(straight.angle))
  }
  for (const { size, y, width, shift, runs } of cell.lines) {
    if (size * k < 0.7) {
      continue
    }
    if (size * k < LEGIBLE) {
      ctx.globalAlpha = cell.textAlpha * 0.2
      if (arc) {
        const at = arc.r + (arc.flipped ? y - size * 0.3 : -y + size * 0.3)
        ctx.lineWidth = size * 0.45
        ctx.strokeStyle = INK
        ctx.beginPath()
        const middle = arc.middle + ((arc.flipped ? -1 : 1) * shift) / at
        ctx.arc(0, 0, at, middle - width / 2 / at, middle + width / 2 / at)
        ctx.stroke()
      } else {
        ctx.fillStyle = INK
        ctx.fillRect(shift - width / 2, y - size * 0.52, width, size * 0.45)
      }
      continue
    }
    ctx.globalAlpha = cell.textAlpha
    for (const run of runs) {
      ctx.font = run.font
      ctx.fillStyle = run.color
      if (!run.letters) {
        ctx.fillText(run.text, run.x, y)
        continue
      }
      for (const l of run.letters) {
        place(l.x, l.y, l.cos, l.sin)
        ctx.fillText(l.text, -l.half, 0)
      }
      ctx.setTransform(m)
    }
  }
  ctx.setTransform(m)
}

function drawPoint(ctx: CanvasRenderingContext2D, { x, y, r, link }: NonNullable<Drawn["point"]>, k: number) {
  if (r * k < 0.45) {
    return
  }
  const style = POINTS[link ?? ""] ?? RECORD
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fillStyle = style.fill
  ctx.fill()
  if (!style.stroke) {
    return
  }
  ctx.lineWidth = Math.min(1.5, r * 0.5)
  ctx.setLineDash(style.dash ?? [])
  ctx.strokeStyle = style.stroke
  ctx.stroke()
  ctx.setLineDash([])
}

const isVisible = (a: Zone, b: Zone) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom

/** The missing parents: one path for all the outlines, and "to find" where there is room for it. */
type Missing = {
  path: Path2D
  labels: { x: number; y: number; angle: number; size: number }[]
}
function missingCells(numbers: number[], { center, shape, t, turn }: Options): Missing {
  const path = new Path2D()
  const labels: Missing["labels"] = []
  for (const number of numbers) {
    const place = relativeTo(center, number)!
    path.addPath(outlineOf(place, shape))
    const { straight, arc, width, height } = layOut(place, shape, turn)
    const size = Math.min(11.5, height * 0.5, (width / textWidth(t.toBeFound, `11.5px ${SANS}`)) * 11.5)
    const spot = straight ?? {
      x: arc!.r * Math.cos(arc!.middle),
      y: arc!.r * Math.sin(arc!.middle),
      angle: arc!.middle + (arc!.flipped ? -Math.PI / 2 : Math.PI / 2),
    }
    if (size >= 3) {
      labels.push({ ...spot, size })
    }
  }
  return { path, labels }
}

/* ---------- Component ---------- */

const DIRECTIONS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

/** The closest relative of `place` in the direction of an arrow key: a parent, the child, or the next one on the ring. */
function neighbor(place: number, key: string, { center, shape }: Pick<Options, "center" | "shape">) {
  const [dx, dy] = DIRECTIONS[key]!
  const exists = (q: number) => q > 0 && !!person(absoluteFrom(center, q))
  const candidates = [2 * place, 2 * place + 1, childOf(place)].filter(exists)
  for (const d of [-1, 1]) {
    for (let q = place + d; q > 0 && generation(q) === generation(place); q += d) {
      if (exists(q)) {
        candidates.push(q)
        break
      }
    }
  }
  const spot = (q: number) => {
    if (q === 1) {
      return [0, 0] as const
    }
    const { r0, r1, middle } = angles(q, shape)
    return polar((r0 + r1) / 2, middle)
  }
  const [x, y] = spot(place)
  let best: number | undefined
  let most = 0.35
  for (const q of candidates) {
    const [u, v] = [spot(q)[0] - x, spot(q)[1] - y]
    const match = (u * dx + v * dy) / Math.hypot(u, v)
    if (match > most) {
      ;[best, most] = [q, match]
    }
  }
  return best
}

type Props = {
  /** The person in the middle. */
  center: number
  shape: Shape
  proof?: boolean
  ancestors: number[]
  /** Missing parents, shown as empty cells. */
  toFind: number[]
  selected: number | null
}

export function Root({ center, shape, proof = false, ancestors, toFind, selected }: Props) {
  const { t } = useI18n()
  const controller = useCanvas()
  const fonts = useFontsReady()
  const over = useRef<number | null>(null)
  /** The cell that has keyboard focus. */
  const [active, setActive] = useState<number | null>(null)
  const [hint, setHint] = useState<{ number: number; x: number; y: number } | null>(null)
  /** The last person clicked once. */
  const pressed = useRef(0)

  /** The cells for an angle of the drawing. The last two are kept: the text on screen, and the one being written. */
  const pictureAt = useMemo(() => {
    let kept: { turn: number; cells: Drawn[]; missing: Missing }[] = []
    return (turn: number) => {
      const known = kept.find(picture => picture.turn === turn)
      if (known) {
        return known
      }
      const options = { center, shape, proof, t, turn }
      const picture = {
        turn,
        cells: [...ancestors.map(n => drawnCell(n, options)), drawnCenter(center, turn)],
        missing: missingCells(toFind, options),
      }
      kept = [picture, ...kept].slice(0, 2)
      return picture
    }
    // Measured again once the serif is there.
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `fonts` changes when the serif has loaded
  }, [center, shape, proof, t, ancestors, toFind, fonts])

  const painter = useCallback<Painter>(
    ({ ctx, view, k, turn }) => {
      ctx.lineJoin = "round"
      const { cells, missing } = pictureAt(turn)
      ctx.lineWidth = 1 / k
      ctx.strokeStyle = "#d2d0c5"
      ctx.setLineDash([3 / k, 5 / k])
      ctx.stroke(missing.path)
      ctx.setLineDash([])
      const visible = cells.filter(c => isVisible(c.bounds, view))
      for (const cell of visible) {
        ctx.globalAlpha = cell.alpha
        ctx.fillStyle = cell.fill
        ctx.fill(cell.path)
        if (over.current === cell.number) {
          ctx.globalAlpha = 0.05
          ctx.fillStyle = INK
          ctx.fill(cell.path)
        }
        ctx.globalAlpha = 1
        const isCenter = cell.number === center
        ctx.lineWidth = (cell.unproven || isCenter ? 1 : Math.min(1.5, 0.5 + k * 4)) / k
        const edge = isCenter ? "#1f201c1f" : BACKGROUND
        ctx.strokeStyle = cell.unproven ? "#b9b8ab" : edge
        if (cell.unproven) {
          ctx.setLineDash([3 / k, 4 / k])
        }
        ctx.stroke(cell.path)
        if (cell.unproven) {
          ctx.setLineDash([])
        }
      }
      for (const cell of visible) {
        if (cell.point) {
          drawPoint(ctx, cell.point, k)
        }
      }
      // On top of the cells, so that neighbors don't cover it.
      for (const number of [active, selected]) {
        const place = number === null ? undefined : relativeTo(center, number)
        if (place === undefined) {
          continue
        }
        ctx.lineWidth = 2 / k
        ctx.strokeStyle = INK
        ctx.stroke(outlineOf(place, shape))
      }
    },
    [pictureAt, active, selected, center, shape],
  )

  const writer = useCallback<Writer>(
    function* ({ ctx, view, k, turn }) {
      const picture = pictureAt(turn)
      // A writing given up on the way may have left it centered.
      ctx.textAlign = "left"
      const m = ctx.getTransform()
      /** Pieces of text since the last pause. */
      let done = 0
      for (const cell of picture.cells) {
        if (!isVisible(cell.bounds, view)) {
          continue
        }
        drawText(ctx, cell, k, m)
        done += cell.lines.reduce(
          (sum, line) =>
            sum + (line.size * k < LEGIBLE ? 0 : line.runs.reduce((n, run) => n + (run.letters?.length ?? 1), 0)),
          0,
        )
        if (done > PIECES) {
          done = 0
          yield
        }
      }
      ctx.globalAlpha = 1
      ctx.textAlign = "center"
      for (const { x, y, angle, size } of picture.missing.labels) {
        if (size * k < LEGIBLE * 1.4 || x < view.left || x > view.right || y < view.top || y > view.bottom) {
          continue
        }
        ctx.translate(x, y)
        ctx.rotate(angle)
        ctx.fillStyle = "#8c8e84"
        ctx.font = `${size}px ${SANS}`
        ctx.fillText(t.toBeFound, 0, size * 0.35)
        ctx.setTransform(m)
        if (++done > PIECES) {
          done = 0
          yield
        }
      }
      ctx.textAlign = "left"
    },
    [pictureAt, t],
  )

  const numberAt = (e: { clientX: number; clientY: number }) => {
    const { x, y } = controller.point(e.clientX, e.clientY)
    const place = placeAt(x, y, shape)
    if (place === undefined) {
      return null
    }
    const number = absoluteFrom(center, place)
    return person(number) ? number : null
  }
  const hover = (number: number | null) => {
    if (over.current === number) {
      return
    }
    over.current = number
    controller.surface?.toggleAttribute("data-over", number !== null)
    controller.repaint()
  }
  const timer = useRef(0)
  const leave = () => {
    clearTimeout(timer.current)
    hover(null)
    setHint(null)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") {
      return
    }
    if (e.buttons) {
      return leave()
    }
    const number = numberAt(e)
    const changed = number !== over.current
    hover(number)
    if (number === null) {
      return leave()
    }
    if (e.altKey) {
      return setHint(null)
    }
    const next = { number, x: e.clientX, y: e.clientY }
    if (hint) {
      return setHint(next)
    }
    if (!changed && timer.current) {
      clearTimeout(timer.current)
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHint(next), 320)
  }
  const onClick = (e: MouseEvent) => {
    // A key press on one of the hidden buttons: they answer for themselves.
    if ((e.target as Element).closest("[data-number]")) {
      return
    }
    // The second click of a double click may land beside the first one, if the drawing moved meanwhile.
    if (e.detail > 1) {
      return void (e.detail === 2 && pressed.current && centerOn(pressed.current))
    }
    const number = numberAt(e)
    pressed.current = number ?? 0
    if (number === null) {
      return
    }
    leave()
    // So that closing the sheet gives the focus back to this person.
    controller.surface?.querySelector<HTMLElement>(`[data-number="${number}"]`)?.focus({ preventScroll: true })
    openPerson(number)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const button = (e.target as Element).closest("[data-number]")
    if (!button || !(e.key in DIRECTIONS)) {
      return
    }
    e.preventDefault()
    const next = neighbor(relativeTo(center, Number(button.getAttribute("data-number")))!, e.key, { center, shape })
    if (next) {
      controller.surface
        ?.querySelector<HTMLElement>(`[data-number="${absoluteFrom(center, next)}"]`)
        ?.focus({ preventScroll: true })
    }
  }
  const onFocus = (e: FocusEvent) => {
    const button = (e.target as Element).closest("[data-number]")
    if (!button?.matches(":focus-visible")) {
      return
    }
    const number = Number(button.getAttribute("data-number"))
    setActive(number)
    controller.reveal(boundsOf(relativeTo(center, number)!, shape), {
      left: 24,
      top: 84,
      right: innerWidth - 24,
      bottom: innerHeight - 90,
    })
  }

  return (
    <>
      <Surface
        painter={painter}
        writer={writer}
        role="group"
        aria-label={t.fanLabel}
        onPointerMove={onPointerMove}
        onPointerLeave={leave}
        onPointerDown={() => setHint(null)}
        onWheel={leave}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={() => setActive(null)}
      >
        <People center={center} ancestors={ancestors} />
      </Surface>
      {hint && person(hint.number) && <Hint {...hint} center={center} proof={proof} />}
    </>
  )
}

/** The tree as a list of buttons, unseen: a drawing has nothing for the keyboard nor for a screen reader. */
const People = memo(function People({ center, ancestors }: { center: number; ancestors: number[] }) {
  const { t } = useI18n()
  return [center, ...ancestors].map(number => {
    const p = person(number)
    if (!p) {
      return null
    }
    const score = linkScore(number)
    return (
      <button
        key={number}
        type="button"
        className={s.person}
        data-number={number}
        onClick={() => openPerson(number)}
        aria-label={`${fullName(p)}, ${kinship(t, number).toLowerCase()}, ${lifeYears(t, number)}${p.link ? `, ${t.links[p.link].long.toLowerCase()}` : ""}${score === undefined ? "" : `, ${t.proof.outOf(score, MAX_SCORE)}`}`}
      />
    )
  })
})

/** Brings someone into the free area of the screen. */
export function useReveal(center: number, shape: Shape) {
  const controller = useCanvas()
  return useCallback(
    (number: number, zone: Zone) => {
      const place = relativeTo(center, number)
      if (place !== undefined) {
        controller.reveal(boundsOf(place, shape), zone)
      }
    },
    [controller, center, shape],
  )
}

/** Follows the mouse, and stays inside the window. */
function Hint({
  number,
  x,
  y,
  center,
  proof,
}: {
  number: number
  x: number
  y: number
  center: number
  proof: boolean
}) {
  const { t, text } = useI18n()
  const p = person(number)!
  const score = linkScore(number)
  const right = x > innerWidth / 2
  const below = y < 160
  return (
    <div
      className={s.hint}
      aria-hidden="true"
      style={{
        left: x,
        top: y,
        transform: `translate(${right ? "calc(-100% - 12px)" : "14px"}, ${below ? "18px" : "calc(-100% - 12px)"})`,
      }}
    >
      <strong>{fullName(p)}</strong>
      <small>
        {kinship(t, number)} · {lifeYears(t, number)}
      </small>
      {p.link && <small>{t.links[p.link].long}</small>}
      {pendingLink(number, center) !== undefined && <small>{t.pending.short}</small>}
      {proof && score !== undefined && <small>{t.proof.outOf(score, MAX_SCORE)}</small>}
      {proof && proofOf(number)?.settled && <small>{text(proofOf(number)!.source.label)}</small>}
    </div>
  )
}
