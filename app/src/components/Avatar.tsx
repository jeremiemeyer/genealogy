import { initials, person, tint } from "../data"
import s from "./Avatar.module.css"

/** Initials on the tint of the person's branch: there is no portrait to show. */
export function Avatar({ number, size = 40 }: { number: number; size?: number }) {
  const p = person(number)!
  return (
    <span
      className={s.avatar}
      style={{ width: size, height: size, fontSize: size * 0.42, background: tint(number) }}
      aria-hidden="true"
    >
      <span className={s.initials}>{initials(p)}</span>
    </span>
  )
}
/** Overlapping avatars, for the people of an event. */
export function Stack({ numbers, size = 28 }: { numbers: number[]; size?: number }) {
  return (
    <span className={s.stack}>
      {numbers.map(n => (
        <Avatar key={n} number={n} size={size} />
      ))}
    </span>
  )
}
