import { Drawer } from "@base-ui/react/drawer"
import { Tabs } from "@base-ui/react/tabs"
import { useEffect, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react"
import { useI18n } from "../i18n"
import { MOBILE, useMedia } from "../lib/media"
import { ChevronIcon, CloseIcon } from "./icons"
import * as ScrollArea from "./ScrollArea"
import s from "./Sheet.module.css"

type RootProps = {
  open: boolean
  onClose: () => void
  /** Changes with the subject: scrolls the sheet back to the top when going from one person to another. */
  subject: string
  children: ReactNode
}

/**
 * On a wide screen, a panel on the right that leaves the tree usable.
 * On a phone, a sheet that rises from the bottom and closes when pulled down.
 */
export function Root({ open, onClose, subject, children }: RootProps) {
  const mobile = useMedia(MOBILE)
  const { t } = useI18n()
  const viewport = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  /** Once the header has scrolled away, the compact header takes over. Written straight to the DOM: no render per scroll. */
  const follow = () => {
    const header = content.current?.querySelector("header")
    const top = viewport.current?.getBoundingClientRect().top ?? 0
    content.current?.toggleAttribute("data-scrolled", !!header && header.getBoundingClientRect().bottom < top + 50)
  }
  useEffect(() => {
    viewport.current?.scrollTo(0, 0)
    follow()
  }, [subject])
  // A fan cell is an SVG element, which Drawer can't find again: focus is given back to it here.
  const origin = useRef<Element | null>(null)
  useLayoutEffect(() => {
    if (open) {
      origin.current = document.activeElement
    }
  }, [open])
  const restoreFocus = (open: boolean) => {
    const active = document.activeElement
    const lost = active === document.body || active?.closest("[data-sheet]")
    if (!open && lost && origin.current instanceof SVGElement) {
      origin.current.focus({ preventScroll: true })
    }
  }
  return (
    <Drawer.Root
      open={open}
      onOpenChange={open => !open && onClose()}
      onOpenChangeComplete={restoreFocus}
      modal={mobile}
      disablePointerDismissal={!mobile}
      swipeDirection={mobile ? "down" : "right"}
    >
      <Drawer.Portal>
        {mobile && <Drawer.Backdrop className={s.backdrop} />}
        <Drawer.Viewport className={s.frame}>
          <Drawer.Popup className={s.sheet} data-sheet="">
            {mobile && <div className={s.grip} aria-hidden="true" />}
            <Drawer.Close className={s.close} aria-label={t.closeSheet}>
              <CloseIcon />
            </Drawer.Close>
            {/* Drawer.Content around the bar too: dragging it must not swipe the sheet away. */}
            <Drawer.Content render={<ScrollArea.Root className={s.scrollArea} />}>
              <ScrollArea.Viewport ref={viewport} className={s.vertical} onScroll={follow}>
                <div className={s.content} ref={content}>
                  {children}
                </div>
              </ScrollArea.Viewport>
              <ScrollArea.Bar className={s.scrollbar} />
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/** A small header that stays at the top once the full one has scrolled away. For the eye only: the title is read above. */
export function Compact({ children }: { children: ReactNode }) {
  return (
    <div className={s.compactAnchor} aria-hidden="true">
      <div className={s.compact}>
        <span className={s.compactRow}>{children}</span>
      </div>
    </div>
  )
}
export function CompactName({ children }: { children: ReactNode }) {
  return <span className={s.compactName}>{children}</span>
}
export function Header({ children }: { children: ReactNode }) {
  return <header className={s.header}>{children}</header>
}
export function Heads({ children }: { children: ReactNode }) {
  return <div className={s.heads}>{children}</div>
}
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className={s.eyebrow}>{children}</p>
}
export function Title({ children, large }: { children: ReactNode; large?: boolean }) {
  return (
    <Drawer.Title className={s.title} data-large={large ? "" : undefined}>
      {children}
    </Drawer.Title>
  )
}
export function Subtitle({ children }: { children: ReactNode }) {
  return <Drawer.Description className={s.subtitle}>{children}</Drawer.Description>
}
export function Callout({ children }: { children: ReactNode }) {
  return <div className={s.callout}>{children}</div>
}
export function CheckList({ children }: { children: ReactNode }) {
  return <ul>{children}</ul>
}
export function Doubt({ children }: { children: ReactNode }) {
  return <section className={s.doubt}>{children}</section>
}
export function Question({ children }: { children: ReactNode }) {
  return <p className={s.question}>{children}</p>
}
export function Note({ children }: { children: ReactNode }) {
  return <p className={s.note}>{children}</p>
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className={s.actions}>{children}</div>
}
export function Action({ primary, ...props }: ComponentProps<"button"> & { primary?: boolean }) {
  return <button type="button" className={s.action} data-primary={primary ? "" : undefined} {...props} />
}

/** Segmented tabs, as in the navigation: a light track and a white pill that slides. */
export function TabsRoot(props: Tabs.Root.Props) {
  return <Tabs.Root className={s.tabs} {...props} />
}
export function TabList({ children }: { children: ReactNode }) {
  return (
    <Tabs.List className={s.tabList}>
      {children}
      <Tabs.Indicator className={s.tabIndicator} />
    </Tabs.List>
  )
}
export function Tab(props: Tabs.Tab.Props) {
  return <Tabs.Tab className={s.tab} {...props} />
}
export function Count({ children }: { children: ReactNode }) {
  return <span className={s.count}>{children}</span>
}
export function TabPanel(props: Tabs.Panel.Props) {
  return <Tabs.Panel className={s.tabPanel} tabIndex={-1} {...props} />
}

export function Section({ children }: { children: ReactNode }) {
  return <section className={s.section}>{children}</section>
}
export function Heading({ children, detail }: { children: ReactNode; detail?: ReactNode }) {
  return (
    <div className={s.headingRow}>
      <h3 className={s.heading}>{children}</h3>
      {detail && <span className={s.headingDetail}>{detail}</span>}
    </div>
  )
}

export function Facts({ children, indented }: { children: ReactNode; indented?: boolean }) {
  return (
    <ul className={s.facts} data-divided="" data-indented={indented ? "" : undefined}>
      {children}
    </ul>
  )
}
export function Fact({ children }: { children: ReactNode }) {
  return <li className={s.fact}>{children}</li>
}
export function Label({ children }: { children: ReactNode }) {
  return <div className={s.label}>{children}</div>
}
export function Value({ children }: { children: ReactNode }) {
  return <div className={s.value}>{children}</div>
}
export function Source({ children }: { children: ReactNode }) {
  return (
    <div className={s.source}>
      {useI18n().t.source} {children}
    </div>
  )
}

export function SourceLink(props: ComponentProps<"button">) {
  return <button type="button" className={s.sourceLink} {...props} />
}
export function SourcePage({ children, ...props }: ComponentProps<"a">) {
  return (
    <a className={s.sourceLink} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  )
}
export function MissingList({ children }: { children: ReactNode }) {
  return <ul className={s.missingList}>{children}</ul>
}
export function MissingItem({ children }: { children: ReactNode }) {
  return <li className={s.missingItem}>{children}</li>
}

/** A row that leads somewhere: an optional avatar, two lines, a chevron. */
export function LinkRow({ children, media, ...props }: ComponentProps<"button"> & { media?: ReactNode }) {
  return (
    <button type="button" className={s.linkRow} {...props}>
      {media}
      <span className={s.rowText}>{children}</span>
      <ChevronIcon />
    </button>
  )
}
/** Rows of the same kind, one under the other. */
export function Rows({ children }: { children: ReactNode }) {
  return (
    <div className={s.rows} data-divided="">
      {children}
    </div>
  )
}
/** A row and what belongs to it, as one item of the list. */
export function Group({ children }: { children: ReactNode }) {
  return <div className={s.group}>{children}</div>
}
export function EmptyRow({ children }: { children: ReactNode }) {
  return <div className={s.emptyRow}>{children}</div>
}
export function Detail({ children }: { children: ReactNode }) {
  return <span className={s.detail}>{children}</span>
}

/** Thumbnails side by side, scrolling sideways when there are many. */
export function Strip({ children }: { children: ReactNode }) {
  return (
    <ScrollArea.Root className={s.strip}>
      <ScrollArea.Viewport>
        <div className={s.stripContent}>{children}</div>
      </ScrollArea.Viewport>
      <ScrollArea.Bar orientation="horizontal" />
    </ScrollArea.Root>
  )
}
