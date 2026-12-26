import { Switch as BaseSwitch } from "@base-ui/react/switch"
import type { ComponentProps } from "react"
import * as Tip from "./Tip"
import s from "./Pill.module.css"

const cx = (...c: (string | undefined)[]) => c.filter(Boolean).join(" ")

/** Light capsule on the background: base of the header, the navigation and the controls. */
export function Root({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx(s.pill, className)} {...props} />
}
export function Button({ className, ...props }: ComponentProps<"button">) {
  return <button type="button" className={cx(s.button, className)} {...props} />
}
export function IconButton({
  className,
  "aria-label": name,
  ...props
}: ComponentProps<"button"> & { "aria-label": string }) {
  return (
    <Tip.On text={name}>
      <button type="button" aria-label={name} className={cx(s.button, s.icon, className)} {...props} />
    </Tip.On>
  )
}
/** On or off, on its own: not to be read as a choice between two neighbors. */
export function Switch({ children, ...props }: ComponentProps<typeof BaseSwitch.Root>) {
  return (
    <label className={cx(s.button, s.switch)}>
      {children}
      <BaseSwitch.Root className={s.track} {...props}>
        <BaseSwitch.Thumb className={s.thumb} />
      </BaseSwitch.Root>
    </label>
  )
}
