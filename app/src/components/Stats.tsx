import type { ComponentProps, ReactNode } from "react"
import * as Options from "./Options"
import s from "./Stats.module.css"

export function Switch(props: ComponentProps<typeof Options.Switch>) {
  return (
    <div className={s.switch}>
      <Options.Switch {...props} />
    </div>
  )
}
export function Tiles({ children }: { children: ReactNode }) {
  return <dl className={s.tiles}>{children}</dl>
}
export function Tile({ value, label }: { value: number; label: string }) {
  return (
    <div className={s.tile}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
export function Columns({ children }: { children: ReactNode }) {
  return <div className={s.columns}>{children}</div>
}
export function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className={s.section}>
      <h2>{title}</h2>
      {text && <p className={s.text}>{text}</p>}
      {children}
    </section>
  )
}
export function Note({ children }: { children: ReactNode }) {
  return <p className={s.note}>{children}</p>
}

/** One whole, split into its parts. The legend under it gives the numbers. */
export function Segments({ parts }: { parts: { level: string; n: number; label: string }[] }) {
  return (
    <div className={s.segments} role="img" aria-label={parts.map(p => `${p.label} : ${p.n}`).join(", ")}>
      {parts.map(p => p.n > 0 && <i key={p.level} data-level={p.level} style={{ flexGrow: p.n }} />)}
    </div>
  )
}
export function Legend({ children }: { children: ReactNode }) {
  return <ul className={s.legend}>{children}</ul>
}
export function LegendRow({
  level,
  value,
  name,
  children,
}: {
  level: string
  value: number
  name: string
  children: ReactNode
}) {
  return (
    <li>
      <i data-level={level} />
      <div>
        <strong>{value}</strong> {name}
        <p>{children}</p>
      </div>
    </li>
  )
}

export function Bars({ children }: { children: ReactNode }) {
  return <div className={s.bars}>{children}</div>
}
type RowProps = {
  name: string
  value: ReactNode
  detail?: string
  label?: string
} & Omit<ComponentProps<"button">, "name" | "value">
/** A name, its number, and a thin bar underneath when there is something to compare. A button only when it leads somewhere. */
export function Row({ name, value, detail, label, children, onClick, ...props }: RowProps) {
  const content = (
    <>
      <span className={s.name}>{name}</span>
      <span className={s.value}>{value}</span>
      {detail && <span className="sr">{detail}</span>}
      {children && <span className={s.track}>{children}</span>}
    </>
  )
  return onClick ? (
    <button type="button" className={s.row} aria-label={label} onClick={onClick} {...props}>
      {content}
    </button>
  ) : (
    <div className={s.row} {...(props as ComponentProps<"div">)}>
      {content}
    </div>
  )
}
export function Part({ share, level, color }: { share: number; level?: string; color?: string }) {
  return <i data-level={level} style={{ width: `${share * 100}%`, background: color }} />
}
