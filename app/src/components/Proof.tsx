import type { ReactNode } from "react"
import type { Score, ScoredCriterion } from "../data/scoring"
import { useI18n } from "../i18n"
import s from "./Proof.module.css"

/** One dot per possible point, filled up to the score. Read as "3 out of 6", never as a percentage. */
export function Pips({ score, max, label }: { score: number; max: number; label: string }) {
  return (
    <span className={s.pips} role="img" aria-label={label}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} data-on={i < score ? "" : undefined} />
      ))}
    </span>
  )
}

export function Total({ score, max }: { score: number; max: number }) {
  return (
    <span className={s.total} aria-hidden="true">
      {score}
      <small> / {max}</small>
    </span>
  )
}
/** In place of a total, for a link outside the scoring. */
export function Settled({ children }: { children: ReactNode }) {
  return <span className={s.settled}>{children}</span>
}
export function Summary({ children }: { children: ReactNode }) {
  return <div className={s.summary}>{children}</div>
}
export function List({ children }: { children: ReactNode }) {
  return (
    <ul className={s.list} data-divided="">
      {children}
    </ul>
  )
}

type State = "met" | "missing" | "penalty" | "clear" | "idle"
/** Drawn on a 20 px grid, every sign centred on 10,10. */
function Mark({ state }: { state: State }) {
  return (
    <svg className={s.mark} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r={state === "met" || state === "penalty" ? 10 : 9.25} />
      {state === "met" && <path d="M5.75 10.25 8.6 13.1 14.25 6.9" />}
      {state === "penalty" && <path d="M6 10h8" />}
    </svg>
  )
}
/** A criterion explains itself: its name, what it means, whether it is met, and its points. */
export function Item({
  state,
  label,
  meaning,
  status,
  points,
}: {
  state: State
  label: string
  meaning: string
  status: string
  points?: string
}) {
  return (
    <li className={s.item} data-state={state}>
      <Mark state={state} />
      <div className={s.texts}>
        <div className={s.label}>{label}</div>
        <div className={s.meaning}>{meaning}</div>
        <div className={s.status}>{status}</div>
      </div>
      {points && <span className={s.points}>{points}</span>}
    </li>
  )
}

/** The source of the link, then every criterion of the method, in the order of the method. */
export function Criteria({ result }: { result: Score }) {
  const { t, text } = useI18n()
  const stateOf = (c: ScoredCriterion): { state: State; status: string } => {
    if (c.points < 0) {
      return c.observed ? { state: "penalty", status: t.proof.open } : { state: "clear", status: t.proof.none }
    }
    if (c.counted) {
      return { state: "met", status: t.proof.met }
    }
    if (c.observed) {
      return { state: "idle", status: t.proof.notCounted }
    }
    return { state: "missing", status: t.proof.missing }
  }
  return (
    <List>
      <Item
        state={result.source.points > 0 ? "met" : "missing"}
        label={text(result.source.label)}
        meaning={text(result.source.meaning)}
        status={result.written ? t.proof.written : t.proof.notWritten}
        points={t.proof.points(result.source.points)}
      />
      {result.criteria.map(c => {
        const { state, status } = stateOf(c)
        return (
          <Item
            key={c.key}
            state={state}
            label={text(c.label)}
            meaning={text(c.meaning)}
            status={status}
            points={c.counted ? t.proof.points(c.points) : undefined}
          />
        )
      })}
    </List>
  )
}
export function Rules({ children }: { children: ReactNode }) {
  return <div className={s.rules}>{children}</div>
}
