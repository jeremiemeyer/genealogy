import { Tabs } from "@base-ui/react/tabs"
import type { ReactNode } from "react"
import { useI18n } from "../i18n"
import type { View } from "../lib/route"
import * as Page from "./Page"
import s from "./Navigation.module.css"

export function Bar({ children }: { children: ReactNode }) {
  return (
    <Tabs.List className={s.bar} aria-label={useI18n().t.viewsLabel}>
      {children}
      <Tabs.Indicator className={s.indicator} />
    </Tabs.List>
  )
}
export function Tab({ view, children }: { view: View; children: ReactNode }) {
  return (
    <Tabs.Tab value={view} className={s.tab}>
      {children}
    </Tabs.Tab>
  )
}
export function Panel({ view, ...props }: Omit<Tabs.Panel.Props, "value"> & { view: View }) {
  return <Tabs.Panel value={view} className={s.panel} {...props} />
}
export function ScrollPanel({ view, children, ...props }: Omit<Tabs.Panel.Props, "value"> & { view: View }) {
  return (
    <Tabs.Panel value={view} className={s.panel} tabIndex={-1} {...props}>
      <Page.Scroll>{children}</Page.Scroll>
    </Tabs.Panel>
  )
}
