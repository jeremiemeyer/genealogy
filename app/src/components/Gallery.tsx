import type { ReactNode } from "react"
import s from "./Gallery.module.css"

/** Sheets of paper laid on a calm grid, each at its own proportions. */
export function Root({ children }: { children: ReactNode }) {
  return <ul className={s.gallery}>{children}</ul>
}
export function Item({ children }: { children: ReactNode }) {
  return <li className={s.item}>{children}</li>
}
export function Paper({ children }: { children: ReactNode }) {
  return <div className={s.paper}>{children}</div>
}
export function Caption({ children }: { children: ReactNode }) {
  return <div className={s.caption}>{children}</div>
}
export function Title({ children }: { children: ReactNode }) {
  return <h2 className={s.title}>{children}</h2>
}
export function Detail({ children }: { children: ReactNode }) {
  return <p className={s.detail}>{children}</p>
}
