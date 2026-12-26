import type { ReactNode } from "react"
import s from "./Checklist.module.css"

/** Numbered steps: a large serif rank, then what to do and how. */
export function Root({ children }: { children: ReactNode }) {
  return (
    <ol className={s.list} data-divided="">
      {children}
    </ol>
  )
}
export function Item({ children }: { children: ReactNode }) {
  return <li className={s.item}>{children}</li>
}
export function Rank({ children }: { children: ReactNode }) {
  return <div className={s.rank}>{children}</div>
}
export function Body({ children }: { children: ReactNode }) {
  return <div className={s.body}>{children}</div>
}
export function Title({ children }: { children: ReactNode }) {
  return <h2 className={s.title}>{children}</h2>
}
export function Text({ children }: { children: ReactNode }) {
  return <p className={s.text}>{children}</p>
}
export function Note({ children }: { children: ReactNode }) {
  return <p className={s.note}>{children}</p>
}
