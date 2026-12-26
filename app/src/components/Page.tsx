import type { ReactNode } from "react"
import * as ScrollArea from "./ScrollArea"
import s from "./Page.module.css"

/** The content fades under the header and the navigation while scrolling. */
export function Scroll({ children }: { children: ReactNode }) {
  return (
    <ScrollArea.Root className={s.scrollArea}>
      <ScrollArea.Viewport className={s.fading}>{children}</ScrollArea.Viewport>
      <ScrollArea.Bar className={s.scrollbar} />
    </ScrollArea.Root>
  )
}
export function Narrow({ children }: { children: ReactNode }) {
  return (
    <div className={s.page}>
      <div className={s.narrow}>{children}</div>
    </div>
  )
}
export function Timeline({ children }: { children: ReactNode }) {
  return (
    <div className={s.page}>
      <div className={s.timeline}>{children}</div>
    </div>
  )
}
export function Wide({ children }: { children: ReactNode }) {
  return (
    <div className={s.page}>
      <div className={s.wide}>{children}</div>
    </div>
  )
}
export function Title({ children }: { children: ReactNode }) {
  return <h1 className={s.title}>{children}</h1>
}
/** A view with nothing to show yet: what will come here. */
export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Narrow>
      <Title>{title}</Title>
      <p className={s.empty}>{children}</p>
    </Narrow>
  )
}
