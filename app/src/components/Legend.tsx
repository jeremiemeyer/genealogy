import { Popover } from "@base-ui/react/popover"
import type { ReactNode } from "react"
import { useI18n } from "../i18n"
import { MOBILE, useMedia } from "../lib/media"
import s from "./Legend.module.css"

/** Laid over the view when there is room, behind a button on phones. `card`: on a background of its own, when the drawing runs under it. */
export function Root({ children, card }: { children: ReactNode; card?: boolean }) {
  const mobile = useMedia(MOBILE)
  const { t } = useI18n()
  if (!mobile) {
    return <List card={card}>{children}</List>
  }
  return (
    <Popover.Root>
      <Popover.Trigger className={s.button}>{t.legend}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} collisionPadding={16} className={s.position}>
          <Popover.Popup className={s.popup} aria-label={t.legend}>
            <List>{children}</List>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
function List({ children, card }: { children: ReactNode; card?: boolean }) {
  return (
    <ul className={s.legend} data-card={card ? "" : undefined}>
      {children}
    </ul>
  )
}
/** The same rows inside something else, a sheet for example: in the flow, at reading size. */
export function Inline({ children }: { children: ReactNode }) {
  return <ul className={s.inline}>{children}</ul>
}
/** `symbol` sits in a column of fixed width, in the middle of the first line of the text. */
export function Row({ symbol, children }: { symbol?: ReactNode; children: ReactNode }) {
  return (
    <li className={s.row}>
      {symbol !== undefined && (
        <span className={s.symbol} aria-hidden="true">
          {symbol}
        </span>
      )}
      <span>{children}</span>
    </li>
  )
}
export function Swatch({ color }: { color: string }) {
  return <i className={s.swatch} style={{ background: color }} />
}
export function Title({ children }: { children: ReactNode }) {
  return <li className={s.title}>{children}</li>
}
/** One swatch per possible score, with the same fill as the fan in evidence mode. */
export function Scale({ max, fill }: { max: number; fill: (score: number, max: number) => string }) {
  return (
    <li className={s.scale}>
      <span>0</span>
      {Array.from({ length: max + 1 }, (_, i) => (
        <i key={i} style={{ background: fill(i, max) }} />
      ))}
      <span>{max}</span>
    </li>
  )
}
