import { Tooltip } from "@base-ui/react/tooltip"
import type { ReactElement, ReactNode } from "react"
import s from "./Tip.module.css"

export const Provider = Tooltip.Provider

export function Content({ children, ...props }: Tooltip.Positioner.Props) {
  return (
    <Tooltip.Portal>
      <Tooltip.Positioner sideOffset={8} className={s.position} {...props}>
        <Tooltip.Popup className={s.tip}>{children}</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  )
}

/** Tooltip around a single element: <Tip.On text="…"><button/></Tip.On> */
export function On({ text, children }: { text: ReactNode; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Content>{text}</Content>
    </Tooltip.Root>
  )
}
