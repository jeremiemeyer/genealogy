import { Fragment, useState } from "react"
import { Avatar } from "../components/Avatar"
import { TargetIcon, TreeIcon, PinIcon } from "../components/icons"
import * as LifeTimeline from "../components/LifeTimeline"
import * as LinkStatus from "../components/LinkStatus"
import * as Proof from "../components/Proof"
import * as Sheet from "../components/Sheet"
import { Thumb } from "../components/Thumb"
import type { Doubt, LifeLine, Reference, Relative } from "../data/types"
import {
  childOf,
  documentId,
  DOCUMENTS,
  pendingLink,
  documentsOf,
  eventsAt,
  fullName,
  isOutOfScope,
  kinship,
  lifeOf,
  lifeYears,
  METHOD,
  person,
  PLACES,
  proofOf,
  weakestLink,
} from "../data"
import { useI18n } from "../i18n"
import { centerOn, goTo, openDocument, openPerson, type View } from "../lib/route"

type PersonTab = "facts" | "life" | "link" | "family" | "missing"

export function PersonSheet({ number, view, center }: { number: number; view: View; center: number }) {
  const { t, text, date } = useI18n()
  const [tab, setTab] = useState<PersonTab>("facts")
  const p = person(number)!
  const child = number > 1 ? person(childOf(number)) : undefined
  const [father, mother] = [2 * number, 2 * number + 1]
  const proof = proofOf(number)
  const documents = documentsOf(number)
  const life = lifeOf(number, text, date)
  const pending = pendingLink(number)
  const relation = child ? (p.sex === "M" ? t.fatherOf : t.motherOf)(fullName(child)) : ""
  return (
    <>
      <Sheet.Compact>
        <Avatar number={number} size={30} />
        <Sheet.CompactName>{fullName(p)}</Sheet.CompactName>
      </Sheet.Compact>
      <Sheet.Header>
        <Avatar number={number} size={76} />
        <Sheet.Heads>
          <Sheet.Title>{fullName(p)}</Sheet.Title>
          <Sheet.Subtitle>
            {kinship(t, number)} · {lifeYears(t, number)} ·{" "}
            <span style={{ whiteSpace: "nowrap" }}>
              {t.number} {number}
            </span>
          </Sheet.Subtitle>
        </Sheet.Heads>
      </Sheet.Header>

      {view !== "tree" && (
        <Sheet.Actions>
          <Sheet.Action primary onClick={() => goTo("tree", { type: "person", number })}>
            <TreeIcon />
            {t.showInTree}
          </Sheet.Action>
        </Sheet.Actions>
      )}
      {view === "tree" && number !== center && (
        <Sheet.Actions>
          <Sheet.Action onClick={() => centerOn(number)}>
            <TargetIcon />
            {t.putInCenter}
          </Sheet.Action>
        </Sheet.Actions>
      )}

      {p.also?.map(n => (
        <Sheet.Note key={n}>{t.alsoAncestor(kinship(t, n), fullName(person(childOf(n))!))}</Sheet.Note>
      ))}

      {p.onlineTrees && (
        <Sheet.Note>
          {t.onlineTreeWarning}
          {p.onlineTrees.map((r, i) => (
            <Sheet.Detail key={i}>
              <Sheet.SourcePage href={r.url}>{text(r.cite)}</Sheet.SourcePage>
              {r.about && <> · {text(r.about)}</>}
            </Sheet.Detail>
          ))}
        </Sheet.Note>
      )}

      {child && p.link && (
        <Sheet.Callout>
          <LinkStatus.Root>
            <LinkStatus.Point link={p.link} />
            <span>
              {relation}
              <Sheet.Detail>
                <LinkStatus.Text link={p.link} />
              </Sheet.Detail>
            </span>
          </LinkStatus.Root>
          {proof && !proof.settled && (
            <Proof.Pips score={proof.total} max={proof.max} label={t.proof.outOf(proof.total, proof.max)} />
          )}
        </Sheet.Callout>
      )}

      {pending !== undefined && (
        <Sheet.Note>
          {t.pending.link(fullName(person(pending)!), fullName(person(childOf(pending))!))}
          <Sheet.Detail>
            {t.pending.awaits} {text(person(pending)!.awaits!)}
          </Sheet.Detail>
        </Sheet.Note>
      )}

      <Sheet.TabsRoot value={tab} onValueChange={(v: PersonTab) => setTab(v)}>
        <Sheet.TabList>
          <Sheet.Tab value="facts">{t.tabs.facts}</Sheet.Tab>
          {p.life && <Sheet.Tab value="life">{t.tabs.life}</Sheet.Tab>}
          {proof && (
            <Sheet.Tab value="link">
              {t.tabs.link}
              {!proof.settled && (
                <Sheet.Count>
                  {proof.total}/{proof.max}
                </Sheet.Count>
              )}
            </Sheet.Tab>
          )}
          <Sheet.Tab value="family">{t.tabs.family}</Sheet.Tab>
          {!p.life && !!p.missing?.length && (
            <Sheet.Tab value="missing">
              {t.tabs.missing}
              <Sheet.Count>{p.missing.length}</Sheet.Count>
            </Sheet.Tab>
          )}
        </Sheet.TabList>

        <Sheet.TabPanel value="facts">
          {p.doubts?.map((d, i) => (
            <DoubtBox key={i} doubt={d} />
          ))}
          {documents.length > 0 && (
            <Sheet.Section>
              <Sheet.Heading detail={t.documentCount(documents.length)}>{t.views.documents}</Sheet.Heading>
              <Sheet.Strip>
                {documents.map(d => (
                  <Thumb key={documentId(d)} document={d} height={132} />
                ))}
              </Sheet.Strip>
            </Sheet.Section>
          )}

          {life.entries.length > 0 && (
            <Sheet.Section>
              <Sheet.Heading>{t.lifeEvents}</Sheet.Heading>
              <LifeTimeline.Root>
                {life.entries.map(({ event: [day, title, place, , source], facts, document }, i) => {
                  const sources = [...new Set([text(source), ...facts.map(f => text(f[2]))])]
                  return (
                    <LifeTimeline.Event key={i}>
                      <LifeTimeline.Body>
                        <LifeTimeline.Date>
                          {date(day)}
                          {place && ` · ${place}`}
                        </LifeTimeline.Date>
                        <LifeTimeline.Title>{text(title)}</LifeTimeline.Title>
                        {facts.map(([label, value], j) => (
                          <Fragment key={j}>
                            {/* "Birth" says nothing more than "Birth of …"; "First marriage" does. */}
                            {!text(title).toLowerCase().startsWith(text(label).toLowerCase()) && (
                              <LifeTimeline.Label>{text(label)}</LifeTimeline.Label>
                            )}
                            <LifeTimeline.Text>{text(value)}</LifeTimeline.Text>
                          </Fragment>
                        ))}
                        <LifeTimeline.Sources>
                          {sources.map(line => (
                            <LifeTimeline.Source key={line}>{line}</LifeTimeline.Source>
                          ))}
                        </LifeTimeline.Sources>
                      </LifeTimeline.Body>
                      {document && (
                        <LifeTimeline.Media>
                          <Thumb document={document} height={64} />
                        </LifeTimeline.Media>
                      )}
                    </LifeTimeline.Event>
                  )
                })}
              </LifeTimeline.Root>
            </Sheet.Section>
          )}

          {life.rest.length > 0 && (
            <Sheet.Section>
              {(documents.length > 0 || life.entries.length > 0) && <Sheet.Heading>{t.otherFacts}</Sheet.Heading>}
              <Sheet.Facts>
                {life.rest.map(([label, value, source], i) => (
                  <Sheet.Fact key={i}>
                    <Sheet.Label>{text(label)}</Sheet.Label>
                    <Sheet.Value>{text(value)}</Sheet.Value>
                    <Sheet.Source>{text(source)}</Sheet.Source>
                  </Sheet.Fact>
                ))}
              </Sheet.Facts>
            </Sheet.Section>
          )}
          {p.facts.length === 0 && life.entries.length === 0 && (
            <Sheet.Facts>
              <Sheet.EmptyRow>{t.nothingElse}</Sheet.EmptyRow>
            </Sheet.Facts>
          )}
        </Sheet.TabPanel>

        {p.life && (
          <Sheet.TabPanel value="life">
            <LifeLines title={t.life.proven} detail={t.life.provenDetail} lines={p.life.proven} />
            <LifeLines title={t.life.times} detail={t.life.timesDetail} lines={p.life.times} />
            <LifeLines title={t.life.unknown} lines={p.life.unknown} />
            {!!p.missing?.length && (
              <Sheet.Section>
                <Sheet.Heading>{t.life.toFind}</Sheet.Heading>
                <Sheet.MissingList>
                  {p.missing.map((m, i) => (
                    <Sheet.MissingItem key={i}>{text(m)}</Sheet.MissingItem>
                  ))}
                </Sheet.MissingList>
              </Sheet.Section>
            )}
          </Sheet.TabPanel>
        )}

        {proof && (
          <Sheet.TabPanel value="link">
            <LinkProof number={number} relation={relation} />
          </Sheet.TabPanel>
        )}

        <Sheet.TabPanel value="family">
          <Sheet.Section>
            <Sheet.Heading>{t.parents}</Sheet.Heading>
            <Sheet.Rows>
              {person(father) ? (
                <PersonRow number={father} />
              ) : (
                <Sheet.EmptyRow>{isOutOfScope(father) ? t.fatherOutOfScope : t.fatherToBeFound}</Sheet.EmptyRow>
              )}
              {person(mother) ? (
                <PersonRow number={mother} />
              ) : (
                <Sheet.EmptyRow>{isOutOfScope(mother) ? t.motherOutOfScope : t.motherToBeFound}</Sheet.EmptyRow>
              )}
            </Sheet.Rows>
          </Sheet.Section>
          {child && (
            <Sheet.Section>
              <Sheet.Heading>{t.childInTree}</Sheet.Heading>
              <Sheet.Rows>
                <PersonRow number={childOf(number)} />
              </Sheet.Rows>
            </Sheet.Section>
          )}
          <Relatives title={t.siblings} list={p.siblings} />
          <Relatives title={t.otherChildren} list={p.children} />
        </Sheet.TabPanel>

        {!p.life && !!p.missing?.length && (
          <Sheet.TabPanel value="missing">
            <Sheet.MissingList>
              {p.missing.map((m, i) => (
                <Sheet.MissingItem key={i}>{text(m)}</Sheet.MissingItem>
              ))}
            </Sheet.MissingList>
          </Sheet.TabPanel>
        )}
      </Sheet.TabsRoot>
    </>
  )
}

/** The evidence gathered for the link to the child: score, each criterion, and the weakest link of the branch. */
function LinkProof({ number, relation }: { number: number; relation: string }) {
  const { t, text, date } = useI18n()
  const proof = proofOf(number)!
  const weakest = weakestLink(number)
  const weakestChild = weakest && person(childOf(weakest.number))
  return (
    <>
      <Proof.Summary>
        <div>
          <Sheet.Label>{t.proof.title}</Sheet.Label>
          <Sheet.Value>{relation}</Sheet.Value>
        </div>
        {proof.settled ? (
          <Proof.Settled>{text(proof.source.label)}</Proof.Settled>
        ) : (
          <Proof.Total score={proof.total} max={proof.max} />
        )}
      </Proof.Summary>
      <Sheet.Note>{text(person(number)!.proof!.note)}</Sheet.Note>
      {!proof.settled && <Proof.Criteria result={proof} />}
      <Proof.Rules>
        {proof.settled && <p>{text(proof.source.meaning)}</p>}
        {!proof.settled && <p>{text(METHOD.rules.bonuses)}</p>}
        {!proof.settled && <p>{text(METHOD.rules.notProbability)}</p>}
        <p>{t.proof.method(METHOD.version, date(METHOD.date))}</p>
      </Proof.Rules>

      {weakest && weakestChild && (
        <Sheet.Section>
          <Sheet.Heading detail={`${weakest.score} / ${proof.max}`}>{t.proof.weakest}</Sheet.Heading>
          <Sheet.Detail>{text(METHOD.rules.branch)}</Sheet.Detail>
          <Sheet.Rows>
            {weakest.number === number ? (
              <Sheet.EmptyRow>{t.proof.isWeakest}</Sheet.EmptyRow>
            ) : (
              <Sheet.LinkRow media={<Avatar number={weakest.number} />} onClick={() => openPerson(weakest.number)}>
                {fullName(person(weakest.number)!)}
                <Sheet.Detail>
                  {(person(weakest.number)!.sex === "M" ? t.fatherOf : t.motherOf)(fullName(weakestChild))}
                </Sheet.Detail>
              </Sheet.LinkRow>
            )}
          </Sheet.Rows>
        </Sheet.Section>
      )}
    </>
  )
}

/** Its picture here, its page online, or only its name. */
function SourceName({ reference, label }: { reference: Reference; label: string }) {
  const target = reference.document === undefined ? undefined : DOCUMENTS[reference.document]
  if (target) {
    return <Sheet.SourceLink onClick={() => openDocument(documentId(target))}>{label}</Sheet.SourceLink>
  }
  return reference.url ? <Sheet.SourcePage href={reference.url}>{label}</Sheet.SourcePage> : label
}

/** Every source opens: its picture here when we hold it, otherwise its page online. */
function References({ list }: { list: Reference[] }) {
  const { text } = useI18n()
  return (
    <Sheet.Source>
      {list.map((r, i) => {
        return (
          <Fragment key={i}>
            {i > 0 && " ; "}
            <SourceName reference={r} label={text(r.cite)} />
          </Fragment>
        )
      })}
    </Sheet.Source>
  )
}

function DoubtBox({ doubt }: { doubt: Doubt }) {
  const { t, text } = useI18n()
  return (
    <Sheet.Doubt>
      <Sheet.Heading>{t.doubts.title}</Sheet.Heading>
      <Sheet.Question>{text(doubt.question)}</Sheet.Question>
      <Sheet.Facts>
        {doubt.says.map((line, i) => (
          <Sheet.Fact key={i}>
            <Sheet.Value>{text(line.text)}</Sheet.Value>
            <References list={line.sources} />
          </Sheet.Fact>
        ))}
      </Sheet.Facts>
      {doubt.check && (
        <>
          <Sheet.Label>{t.doubts.check}</Sheet.Label>
          <Sheet.CheckList>
            {doubt.check.map((c, i) => (
              <Sheet.MissingItem key={i}>{text(c)}</Sheet.MissingItem>
            ))}
          </Sheet.CheckList>
        </>
      )}
    </Sheet.Doubt>
  )
}

function LifeLines({ title, detail, lines }: { title: string; detail?: string; lines: LifeLine[] }) {
  const { text } = useI18n()
  if (!lines.length) {
    return null
  }
  return (
    <Sheet.Section>
      <Sheet.Heading>{title}</Sheet.Heading>
      {detail && <Sheet.Detail>{detail}</Sheet.Detail>}
      <Sheet.Facts>
        {lines.map((line, i) => (
          <Sheet.Fact key={i}>
            <Sheet.Value>{text(line.text)}</Sheet.Value>
            <References list={line.sources} />
          </Sheet.Fact>
        ))}
      </Sheet.Facts>
    </Sheet.Section>
  )
}

/** Brothers, sisters and other children: they are not in the tree, so they do not open a sheet. */
function Relatives({ title, list }: { title: string; list?: Relative[] }) {
  const { t, text, date } = useI18n()
  if (!list?.length) {
    return null
  }
  return (
    <Sheet.Section>
      <Sheet.Heading>{title}</Sheet.Heading>
      <Sheet.Facts>
        {list.map((r, i) => {
          const days = [
            r.birth && (r.sex === "F" ? t.bornF : t.born)(date(r.birth)),
            r.death && (r.sex === "F" ? t.diedF : t.died)(date(r.death)),
          ]
            .filter(Boolean)
            .join(", ")
          return (
            <Sheet.Fact key={i}>
              <Sheet.Value>
                {r.firstName} {r.lastName}
              </Sheet.Value>
              {days && <Sheet.Label>{days}</Sheet.Label>}
              {r.note && <Sheet.Label>{text(r.note)}</Sheet.Label>}
              <References list={r.sources} />
            </Sheet.Fact>
          )
        })}
      </Sheet.Facts>
    </Sheet.Section>
  )
}

function PersonRow({ number }: { number: number }) {
  const { t } = useI18n()
  return (
    <Sheet.LinkRow media={<Avatar number={number} />} onClick={() => openPerson(number)}>
      {fullName(person(number)!)}
      <Sheet.Detail>
        {kinship(t, number)} · {lifeYears(t, number)}
      </Sheet.Detail>
    </Sheet.LinkRow>
  )
}

export function PlaceSheet({ name, view }: { name: string; view: View }) {
  const { t, text, date, count } = useI18n()
  const note = PLACES[name]![2]
  const events = eventsAt(name)
  const people = [...new Set(events.flatMap(e => e[3]))]
  const years = events.map(e => e[0].slice(0, 4))
  const span = [...new Set([years[0], years.at(-1)])].join(" – ")
  return (
    <>
      <Sheet.Heads>
        <Sheet.Eyebrow>{events.length ? t.views.places : t.mentionedPlace}</Sheet.Eyebrow>
        <Sheet.Title large>{name}</Sheet.Title>
        <Sheet.Subtitle>
          {events.length
            ? `${span} · ${count(people.length, t.personCount)} · ${count(events.length, t.eventCount)}`
            : t.legendMentioned}
        </Sheet.Subtitle>
      </Sheet.Heads>
      {view !== "places" && (
        <Sheet.Actions>
          <Sheet.Action primary onClick={() => goTo("places", { type: "place", name })}>
            <PinIcon />
            {t.seeOnMap}
          </Sheet.Action>
        </Sheet.Actions>
      )}
      {note && <Sheet.Note>{text(note)}</Sheet.Note>}
      {people.length > 0 && (
        <Sheet.Section>
          <Sheet.Heading>{t.peopleAndEvents}</Sheet.Heading>
          <Sheet.Rows>
            {people.map(n => (
              <Sheet.Group key={n}>
                <PersonRow number={n} />
                <Sheet.Facts indented>
                  {events
                    .filter(e => e[3].includes(n))
                    .map(([day, title, , , source], i) => (
                      <Sheet.Fact key={i}>
                        <Sheet.Label>{date(day)}</Sheet.Label>
                        <Sheet.Value>{text(title)}</Sheet.Value>
                        <Sheet.Source>{text(source)}</Sheet.Source>
                      </Sheet.Fact>
                    ))}
                </Sheet.Facts>
              </Sheet.Group>
            ))}
          </Sheet.Rows>
        </Sheet.Section>
      )}
    </>
  )
}
