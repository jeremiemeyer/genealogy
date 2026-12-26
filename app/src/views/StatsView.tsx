import * as Page from "../components/Page"
import * as Stats from "../components/Stats"
import * as Tip from "../components/Tip"
import {
  birthYear,
  deathYear,
  EVENTS,
  eventsAt,
  fullName,
  generation,
  IMAGE_DOCUMENTS,
  NUMBERS,
  PERSONS,
  pendingLink,
  person,
  PLACE_NAMES,
  tint,
} from "../data"
import { useI18n } from "../i18n"
import { showOnlineTrees, useOnlineTreesHidden } from "../lib/onlineTrees"
import { openPerson, openPlace } from "../lib/route"

/** How far a person is established: every link down to number 1, only their own, or nothing but an online tree. */
const LEVELS = ["proven", "pending", "onlineTree"] as const
type Level = (typeof LEVELS)[number]
const levelOf = (n: number): Level => {
  if (person(n)!.link === "onlineTree") {
    return "onlineTree"
  }
  return pendingLink(n) ? "pending" : "proven"
}

const tally = <T,>(values: T[]) => {
  const counts = new Map<T, number>()
  for (const v of values) {
    counts.set(v, (counts.get(v) ?? 0) + 1)
  }
  return [...counts].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
}
/** Every given name, once per person. Of "A or B", only the first counts. */
const givenNames = (firstName: string) => [
  ...new Set(
    firstName
      .replace(/ ou \S+/g, "")
      .split(/[\s-]+/)
      .filter(Boolean),
  ),
]

export function StatsView() {
  const { t, count } = useI18n()
  const hidden = useOnlineTreesHidden()
  const st = t.stats

  const ancestors = PERSONS.filter(n => n > 1)
  const levels = LEVELS.map(level => ({ level, n: ancestors.filter(a => levelOf(a) === level).length }))
  const oldest = ancestors
    .map(n => ({ n, year: Number(birthYear(person(n)!)) }))
    .filter(x => x.year)
    .sort((a, b) => a.year - b.year)
  const lives = ancestors
    .map(n => ({ n, age: Number(deathYear(person(n)!)) - Number(birthYear(person(n)!)) }))
    .filter(x => x.age >= 0)
    .sort((a, b) => b.age - a.age)
  const last = Math.max(...NUMBERS.map(generation))
  const generations = Array.from({ length: last }, (_, i) => i + 1).map(g => {
    // Places, not persons: an ancestor found twice fills two of them.
    const people = NUMBERS.filter(n => generation(n) === g)
    return {
      g,
      total: 2 ** g,
      people,
      parts: LEVELS.map(level => ({ level, n: people.filter(p => levelOf(p) === level).length })),
    }
  })
  const branches = [4, 5, 6, 7]
    .filter(b => person(b))
    .map(b => ({ b, n: ancestors.filter(a => generation(a) >= 2 && a >> (generation(a) - 2) === b).length }))
  const lastNames = tally(PERSONS.map(n => person(n)!.lastName)).slice(0, 10)
  const names = (sex: "M" | "F") =>
    tally(PERSONS.filter(n => person(n)!.sex === sex).flatMap(n => givenNames(person(n)!.firstName))).slice(0, 8)
  const places = PLACE_NAMES.map(name => [name, eventsAt(name).length] as const)
    .filter(([, n]) => n)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)

  return (
    <Page.Timeline>
      <Page.Title>{t.views.stats}</Page.Title>
      <Stats.Switch checked={!hidden} onCheckedChange={showOnlineTrees} hint={t.options.onlineTreesHint}>
        {t.onlineTrees}
      </Stats.Switch>

      <Stats.Tiles>
        <Stats.Tile value={PERSONS.length} label={st.people} />
        <Stats.Tile value={last} label={st.generations(person(1)!.firstName)} />
        <Stats.Tile value={IMAGE_DOCUMENTS.length} label={st.documents} />
        <Stats.Tile value={EVENTS.length} label={st.events} />
        <Stats.Tile value={PLACE_NAMES.length} label={st.places} />
        <Stats.Tile value={new Set(PERSONS.map(n => person(n)!.lastName)).size} label={st.lastNames} />
      </Stats.Tiles>

      <Stats.Section title={st.solidity} text={st.solidityText}>
        <Stats.Segments parts={levels.map(({ level, n }) => ({ level, n, label: st.levels[level].name }))} />
        <Stats.Legend>
          {levels.map(({ level, n }) => (
            <Stats.LegendRow key={level} level={level} value={n} name={st.levels[level].name}>
              {st.levels[level].text}
            </Stats.LegendRow>
          ))}
        </Stats.Legend>
      </Stats.Section>

      <Stats.Section title={st.byGeneration} text={st.byGenerationText}>
        <Stats.Bars>
          {generations.map(({ g, total, people, parts }) => {
            const detail = parts
              .filter(p => p.n)
              .map(p => `${st.levels[p.level].name} : ${p.n}`)
              .join(" · ")
            return (
              <Tip.On key={g} text={detail}>
                <Stats.Row name={st.generation(g)} value={`${people.length} / ${total}`} detail={detail}>
                  {parts.map(p => p.n > 0 && <Stats.Part key={p.level} level={p.level} share={p.n / total} />)}
                </Stats.Row>
              </Tip.On>
            )
          })}
        </Stats.Bars>
      </Stats.Section>

      <Stats.Columns>
        <Stats.Section title={st.branches}>
          <Stats.Bars>
            {branches.map(({ b, n }) => (
              <Stats.Row key={b} name={fullName(person(b)!)} value={n} onClick={() => openPerson(b)}>
                <Stats.Part share={n / Math.max(...branches.map(x => x.n))} color={tint(b)} />
              </Stats.Row>
            ))}
          </Stats.Bars>
        </Stats.Section>
        <Stats.Section title={st.records}>
          <Stats.Bars>
            {oldest[0] && (
              <Stats.Row
                name={`${st.oldest} : ${fullName(person(oldest[0].n)!)}`}
                value={oldest[0].year}
                onClick={() => openPerson(oldest[0]!.n)}
              />
            )}
            {lives[0] && (
              <Stats.Row
                name={`${st.longest} : ${fullName(person(lives[0].n)!)}`}
                value={st.years(lives[0].age)}
                onClick={() => openPerson(lives[0]!.n)}
              />
            )}
            {lives.length > 0 && (
              <Stats.Row
                name={st.average}
                value={st.years(Math.round(lives.reduce((sum, x) => sum + x.age, 0) / lives.length))}
              />
            )}
          </Stats.Bars>
          <Stats.Note>{st.averageNote(lives.length)}</Stats.Note>
        </Stats.Section>

        <Ranking title={st.topLastNames} rows={lastNames} />
        <Stats.Section title={st.topPlaces}>
          <Stats.Bars>
            {places.map(([name, n]) => (
              <Stats.Row
                key={name}
                name={name}
                value={n}
                label={`${name}, ${count(n, t.eventCount)}`}
                onClick={() => openPlace(name)}
              >
                <Stats.Part share={n / places[0]![1]} />
              </Stats.Row>
            ))}
          </Stats.Bars>
        </Stats.Section>
        <Ranking title={st.topMen} rows={names("M")} />
        <Ranking title={st.topWomen} rows={names("F")} />
      </Stats.Columns>
      <Stats.Note>{st.givenNote}</Stats.Note>
    </Page.Timeline>
  )
}

function Ranking({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <Stats.Section title={title}>
      <Stats.Bars>
        {rows.map(([name, n]) => (
          <Stats.Row key={name} name={name} value={n}>
            <Stats.Part share={n / rows[0]![1]} />
          </Stats.Row>
        ))}
      </Stats.Bars>
    </Stats.Section>
  )
}
