import { Avatar } from "../components/Avatar"
import * as Page from "../components/Page"
import { Thumb } from "../components/Thumb"
import * as Timeline from "../components/Timeline"
import { documentOf, EVENTS, fullName, person, PLACES } from "../data"
import { useI18n } from "../i18n"
import { openPerson, openPlace } from "../lib/route"

const yearOf = (day: string) => Number(day.slice(0, 4))

export function TimelineView() {
  const { t, text, date } = useI18n()
  if (!EVENTS.length) {
    return <Page.Empty title={t.views.timeline}>{t.empty.timeline}</Page.Empty>
  }
  return (
    <Page.Timeline>
      <h1 className="sr">{t.views.timeline}</h1>
      <Timeline.Root>
        {EVENTS.map((event, i) => {
          const [day, title, place, people, source] = event
          const previous = EVENTS[i - 1]
          const record = documentOf(event)
          return (
            <Timeline.Entry key={i} gap={previous ? yearOf(day) - yearOf(previous[0]) : 0}>
              <Timeline.Year>{previous && yearOf(previous[0]) === yearOf(day) ? null : yearOf(day)}</Timeline.Year>
              <Timeline.Body>
                <Timeline.Title>{text(title)}</Timeline.Title>
                <Timeline.Text>
                  {date(day)}
                  {place && (
                    <>
                      ,{" "}
                      {place in PLACES ? (
                        <Timeline.Link onClick={() => openPlace(place)}>{place}</Timeline.Link>
                      ) : (
                        place
                      )}
                    </>
                  )}
                </Timeline.Text>
                <Timeline.Source>
                  {t.source} {text(source)}
                </Timeline.Source>
                <Timeline.People>
                  {people.map(n => (
                    <Timeline.Person key={n} media={<Avatar number={n} size={28} />} onClick={() => openPerson(n)}>
                      {fullName(person(n)!)}
                    </Timeline.Person>
                  ))}
                </Timeline.People>
              </Timeline.Body>
              <Timeline.Media>{record && <Thumb document={record} height={150} />}</Timeline.Media>
            </Timeline.Entry>
          )
        })}
      </Timeline.Root>
    </Page.Timeline>
  )
}
