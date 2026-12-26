import type { ReactNode } from "react"
import type { Link } from "../data/types"
import { useI18n } from "../i18n"
import s from "./LinkStatus.module.css"

export const LINKS: Link[] = ["record", "familyBook", "stated", "onlineTree"]

export function Root({ children }: { children: ReactNode }) {
  return <span className={s.status}>{children}</span>
}
export function Point({ link }: { link: Link }) {
  return (
    <span className={s.pointLine}>
      <i className={s.point} data-link={link} aria-hidden="true" />
    </span>
  )
}
export function Text({ link }: { link: Link }) {
  return <span>{useI18n().t.links[link].long}</span>
}
