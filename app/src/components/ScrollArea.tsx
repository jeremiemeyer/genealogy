import { ScrollArea } from "@base-ui/react/scroll-area"
import s from "./ScrollArea.module.css"

const withClass = (own: string | undefined, extra?: string) => (extra ? `${own} ${extra}` : own)

/** Fills its flex or positioned parent, and never grows taller than it. */
export function Root({ className, ...props }: Omit<ScrollArea.Root.Props, "className"> & { className?: string }) {
  return <ScrollArea.Root className={withClass(s.root, className)} {...props} />
}
/** `className` styles the part that scrolls: height, scroll padding, fading edges. */
export function Viewport({
  className,
  children,
  ...props
}: Omit<ScrollArea.Viewport.Props, "className"> & { className?: string }) {
  return (
    <ScrollArea.Viewport className={withClass(s.viewport, className)} {...props}>
      {/* Base UI lets the content grow sideways; here it always wraps. */}
      <ScrollArea.Content style={{ minWidth: 0 }}>{children}</ScrollArea.Content>
    </ScrollArea.Viewport>
  )
}
/** `className` places the bar, for example away from a header laid over the content. */
export function Bar({ className, orientation }: { className?: string; orientation?: "horizontal" | "vertical" }) {
  return (
    <ScrollArea.Scrollbar orientation={orientation} className={withClass(s.bar, className)}>
      <ScrollArea.Thumb className={s.thumb} />
    </ScrollArea.Scrollbar>
  )
}
