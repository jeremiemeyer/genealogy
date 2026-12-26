import { textWidth } from "./media"

export type Point = {
  name: string
  weight: number
  x: number
  y: number
}
export type Side = "right" | "left" | "bottom" | "top"
/** `names[0]` is the main place: the pin stands exactly on it. No `side`: its name has no room, and shows on hover. */
export type Group = {
  names: string[]
  side?: Side
}

const NEARBY = 42
const LINE_HEIGHT = 22
export const LABEL_FONT = "500 13px -apple-system, system-ui, sans-serif"
type Box = [x0: number, y0: number, x1: number, y1: number]
const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

/**
 * The places with the most events keep their pin and take in the ones too close to them on screen.
 * A pin has one label at most, on a side where it covers nothing. `first` always keeps its own pin and its name.
 */
export function groupPlaces(points: Point[], label: (names: string[]) => string, first: string | null): Group[] {
  const pins: { point: Point; names: string[] }[] = []
  const rank = (p: Point) => (p.name === first ? Infinity : p.weight)
  for (const point of [...points].sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name))) {
    const near = pins
      .map(pin => ({ pin, distance: Math.hypot(pin.point.x - point.x, pin.point.y - point.y) }))
      .sort((a, b) => a.distance - b.distance)[0]
    if (near && near.distance < NEARBY) {
      near.pin.names.push(point.name)
    } else {
      pins.push({ point, names: [point.name] })
    }
  }
  const taken: Box[] = pins.map(({ point: { x, y } }) => [x - 17, y - 17, x + 17, y + 17])
  return pins.map(({ point: { name, x, y }, names }, i) => {
    const w = textWidth(label(names), LABEL_FONT) + 18
    const h = LINE_HEIGHT
    const attempts: [Side, Box][] = [
      ["right", [x + 18, y - h / 2, x + 18 + w, y + h / 2]],
      ["left", [x - 18 - w, y - h / 2, x - 18, y + h / 2]],
      ["bottom", [x - w / 2, y + 18, x + w / 2, y + 18 + h]],
      ["top", [x - w / 2, y - 18 - h, x + w / 2, y - 18]],
    ]
    const free =
      attempts.find(([, box]) => !taken.some((other, j) => j !== i && overlaps(box, other))) ??
      (name === first ? attempts[0] : undefined)
    if (free) {
      taken.push(free[1])
    }
    return { names, side: free?.[0] }
  })
}
