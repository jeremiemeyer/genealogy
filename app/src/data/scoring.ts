import type { Criterion, Proof, Scoring } from "./types"

export type ScoredCriterion = {
  key: string
  /** Seen in the sources. */
  observed: boolean
  /** Observed, and allowed to count: a bonus needs a written source. */
  counted: boolean
} & Criterion
export type Score = {
  total: number
  max: number
  version: number
  source: Criterion & { key: string }
  /** False when the source is not a written one: the bonuses then count for nothing. */
  written: boolean
  /** True when the source is outside the scoring: the total then means nothing and must not be shown. */
  settled: boolean
  criteria: ScoredCriterion[]
}

/**
 * Evidence gathered for one parent-child link, from what was observed and one version of the method.
 * Pure: the points and the maximum only come from `scoring`. It is not a probability.
 */
export function score(proof: Proof, scoring: Scoring): Score {
  const source = { key: proof.source, ...scoring.source.values[proof.source]! }
  const written = scoring.written.includes(proof.source)
  const criteria = Object.entries(scoring.criteria).map(([key, criterion]) => {
    const observed = proof[key] === true
    return { key, ...criterion, observed, counted: observed && (criterion.points < 0 || written) }
  })
  const sum = source.points + criteria.reduce((total, c) => total + (c.counted ? c.points : 0), 0)
  const settled = scoring.settled?.includes(proof.source) ?? false
  return {
    total: Math.min(scoring.max, Math.max(0, sum)),
    max: scoring.max,
    version: scoring.version,
    source,
    written,
    settled,
    criteria,
  }
}

/**
 * A branch is worth its weakest link, never an average: the lowest score between this person and number 1.
 * On a tie, the link farthest from number 1. Undefined when no link on the way has a score.
 */
export function weakest(number: number, scoreOf: (number: number) => number | undefined) {
  let found: { number: number; score: number } | undefined
  for (let n = number; n > 1; n >>= 1) {
    const total = scoreOf(n)
    if (total !== undefined && (!found || total < found.score)) {
      found = { number: n, score: total }
    }
  }
  return found
}
