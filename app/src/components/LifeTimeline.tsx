import type { ReactNode } from "react"
import { DocumentIcon } from "./icons"
import s from "./LifeTimeline.module.css"

/** The dated events of one life: a thin rail on the left, one hollow dot per event. */
export function Root({ children }: { children: ReactNode }) {
  return <ol className={s.timeline}>{children}</ol>
}
export function Event({ children }: { children: ReactNode }) {
  return <li className={s.event}>{children}</li>
}
export function Body({ children }: { children: ReactNode }) {
  return <div className={s.body}>{children}</div>
}
/** The day and the place, as the data gives them. */
export function Date({ children }: { children: ReactNode }) {
  return <p className={s.date}>{children}</p>
}
export function Title({ children }: { children: ReactNode }) {
  return <h4 className={s.title}>{children}</h4>
}
/** A qualifier kept from a fact, such as "First marriage". */
export function Label({ children }: { children: ReactNode }) {
  return <p className={s.label}>{children}</p>
}
export function Text({ children }: { children: ReactNode }) {
  return <p className={s.text}>{children}</p>
}
export function Sources({ children }: { children: ReactNode }) {
  return <ul className={s.sources}>{children}</ul>
}
export function Source({ children }: { children: ReactNode }) {
  return (
    <li className={s.source}>
      <DocumentIcon />
      <span>{children}</span>
    </li>
  )
}
/** The record of the event, when its image exists. */
export function Media({ children }: { children: ReactNode }) {
  return <div className={s.media}>{children}</div>
}
