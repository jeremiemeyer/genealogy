import type { ReactNode } from "react"
import { useI18n } from "../i18n"
import { FitIcon, MinusIcon, PlusIcon } from "./icons"
import * as Pill from "./Pill"
import s from "./ZoomControls.module.css"

/** Bottom right: optional extra controls, then "− 100 % +", then the fit button. */
export function Root({ children }: { children: ReactNode }) {
  return (
    <div role="group" aria-label={useI18n().t.zoom} className={s.controls}>
      {children}
    </div>
  )
}
/** The way back, on its own line above the others: a name can be long. */
export function Above({ children }: { children: ReactNode }) {
  return (
    <div className={s.above}>
      <Pill.Root>{children}</Pill.Root>
    </div>
  )
}
export function Group({ children }: { children: ReactNode }) {
  return (
    <div className={s.group}>
      <Pill.Root>{children}</Pill.Root>
    </div>
  )
}
type Action = { onClick: () => void }
export function ZoomIn(props: Action) {
  return (
    <Pill.IconButton aria-label={useI18n().t.zoomIn} {...props}>
      <PlusIcon />
    </Pill.IconButton>
  )
}
export function ZoomOut(props: Action) {
  return (
    <Pill.IconButton aria-label={useI18n().t.zoomOut} {...props}>
      <MinusIcon />
    </Pill.IconButton>
  )
}
/** Its text is written straight into the element while zooming, without rendering. */
export function Level({ ref }: { ref: (element: HTMLSpanElement | null) => void }) {
  return <span ref={ref} className={s.level} aria-hidden="true" />
}
export function Recenter(props: Action) {
  return (
    <Pill.Root>
      <Pill.IconButton aria-label={useI18n().t.recenter} {...props}>
        <FitIcon />
      </Pill.IconButton>
    </Pill.Root>
  )
}
