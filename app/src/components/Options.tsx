import { Drawer } from "@base-ui/react/drawer"
import { Switch as BaseSwitch } from "@base-ui/react/switch"
import type { ComponentProps, ReactNode } from "react"
import { useI18n } from "../i18n"
import { CloseIcon } from "./icons"
import s from "./Options.module.css"

type RootProps = {
  title: string
  /** What the button opens, for a screen reader. */
  label: string
  /** The choices that differ from the usual view, in words. The button carries a dot while there is one. */
  changed: string[]
  children: ReactNode
}

/**
 * Where a small screen keeps what does not fit beside the tree: one button, and a sheet that rises from the bottom.
 * It closes when pulled down, on a tap outside or with Escape, and gives the focus back to its button.
 */
export function Root({ title, label, changed, children }: RootProps) {
  const { t } = useI18n()
  return (
    <Drawer.Root swipeDirection="down">
      <Drawer.Trigger className={s.trigger} aria-label={changed.length ? `${label} (${changed.join(", ")})` : label}>
        {title}
        {changed.length > 0 && <i className={s.dot} />}
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className={s.backdrop} />
        <Drawer.Viewport className={s.frame}>
          <Drawer.Popup className={s.sheet}>
            <div className={s.grip} aria-hidden="true" />
            <div className={s.header}>
              <Drawer.Title className={s.title}>{title}</Drawer.Title>
              <Drawer.Close className={s.close} aria-label={t.options.close}>
                <CloseIcon />
              </Drawer.Close>
            </div>
            <Drawer.Content className={s.content}>{children}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

export function List({ children }: { children: ReactNode }) {
  return (
    <div className={s.list} data-divided="">
      {children}
    </div>
  )
}
/** A whole row to tap, with its switch at the end. */
export function Switch({ children, hint, ...props }: ComponentProps<typeof BaseSwitch.Root> & { hint?: ReactNode }) {
  return (
    <label className={s.row}>
      <span className={s.texts}>
        <span className={s.name}>{children}</span>
        {hint && <span className={s.hint}>{hint}</span>}
      </span>
      <BaseSwitch.Root className={s.track} {...props}>
        <BaseSwitch.Thumb className={s.thumb} />
      </BaseSwitch.Root>
    </label>
  )
}
/** A choice with its own control at the end. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={s.row}>
      <span className={`${s.texts} ${s.name}`}>{label}</span>
      {children}
    </div>
  )
}
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={s.section}>
      <h3 className={s.heading}>{title}</h3>
      {children}
    </section>
  )
}
