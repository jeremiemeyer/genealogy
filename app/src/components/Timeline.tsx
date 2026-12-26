import type { ComponentProps, CSSProperties, ReactNode } from "react"
import s from "./Timeline.module.css"

/** A rail with the years on its left and what happened on its right. */
export function Root({ children }: { children: ReactNode }) {
  return <ol className={s.timeline}>{children}</ol>
}
/** `gap` is the number of years since the previous entry: a long silence leaves more room. */
export function Entry({ gap = 0, children }: { gap?: number; children: ReactNode }) {
  return (
    <li className={s.entry} style={{ "--gap": Math.min(gap, 30) } as CSSProperties}>
      {children}
    </li>
  )
}
/** Shown once per year; the following entries of the same year only keep their dot. */
export function Year({ children }: { children?: ReactNode }) {
  return <div className={s.year}>{children}</div>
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
export function Source({ children }: { children: ReactNode }) {
  return <p className={s.source}>{children}</p>
}
export function People({ children }: { children: ReactNode }) {
  return <div className={s.people}>{children}</div>
}
export function Person({ media, ...props }: ComponentProps<"button"> & { media: ReactNode }) {
  return (
    <button type="button" className={s.person} {...props}>
      {media}
      <span>{props.children}</span>
    </button>
  )
}
export function Link(props: ComponentProps<"button">) {
  return <button type="button" className={s.link} {...props} />
}
export function Media({ children }: { children?: ReactNode }) {
  return <div className={s.media}>{children}</div>
}
