import { Avatar } from "../components/Avatar"
import { ExternalIcon } from "../components/icons"
import * as Viewer from "../components/Viewer"
import { Fragment, useState } from "react"
import { documentId, fullName, IMAGE_DOCUMENTS, imageUrl, kinship, lifeYears, pagesOf, person } from "../data"
import type { Document, Page } from "../data/types"
import { useI18n } from "../i18n"
import { openDocument, openPerson } from "../lib/route"

/** One document of the gallery, full screen, with what is known about it on the right. */
export function DocumentViewer({ document: d }: { document: Document }) {
  const { t, text } = useI18n()
  const { wanted, activate } = Viewer.useViewer()
  const id = documentId(d)
  const index = IMAGE_DOCUMENTS.indexOf(d)
  const total = IMAGE_DOCUMENTS.length
  const step = (by: number) => openDocument(documentId(IMAGE_DOCUMENTS[(index + by + total) % total]!), true)
  // A record can spread over several images: the page on screen starts again at the first with each document.
  const pages = pagesOf(d)
  const [at, setAt] = useState({ id, page: 0 })
  if (at.id !== id) {
    setAt({ id, page: 0 })
  }
  const number = at.id === id ? Math.min(at.page, pages.length - 1) : 0
  const page = pages[number]!
  const link = page.url ?? d.url
  const turn = (to: number, mark: number | null = null) => {
    activate(null)
    wanted.current = mark
    setAt({ id, page: to })
  }
  return (
    <>
      <Viewer.Picture
        id={id}
        src={imageUrl(page.image)}
        alt={text(d.title)}
        cover={number === 0}
        marks={page.highlights?.map(h => ({ box: h.box, label: text(h.label), read: h.read }))}
      >
        <Viewer.Caption>
          <Viewer.Title>{text(d.title)}</Viewer.Title>
          <Viewer.Reference>{text(page.ref)}</Viewer.Reference>
        </Viewer.Caption>
      </Viewer.Picture>
      <Viewer.Counter index={index + 1} total={total} />
      {pages.length > 1 && <Viewer.Pages index={number} total={pages.length} onChange={to => turn(to)} />}
      <Viewer.Actions>
        {link && (
          <Viewer.Link href={link} label={t.seeOnArchiveSite}>
            <ExternalIcon />
          </Viewer.Link>
        )}
        {page.highlights && <Viewer.MarksToggle />}
        <Viewer.PanelToggle />
        <Viewer.Close />
      </Viewer.Actions>
      {total > 1 && <Viewer.Browse onPrevious={() => step(-1)} onNext={() => step(1)} />}
      <Viewer.Zoom />
      <Information document={d} pages={pages} page={number} onTurn={turn} />
    </>
  )
}

/** Only what the database holds: a section without data is left out, never filled in. */
function Information({
  document: d,
  pages,
  page,
  onTurn,
}: {
  document: Document
  pages: Page[]
  page: number
  onTurn: (page: number, mark: number) => void
}) {
  const { t, text, date } = useI18n()
  const link = pages[page]?.url ?? d.url
  return (
    <Viewer.Panel key={documentId(d)}>
      {d.date && <Viewer.Eyebrow>{date(d.date)}</Viewer.Eyebrow>}
      <Viewer.Heading>{text(d.title)}</Viewer.Heading>
      <Viewer.Text>{text(d.note)}</Viewer.Text>
      {pages.some(p => p.highlights) && (
        <Viewer.Items>
          {pages.map((p, n) => (
            <Fragment key={n}>
              {pages.length > 1 && p.highlights && <Viewer.Group>{t.viewer.page(n + 1, pages.length)}</Viewer.Group>}
              {p.highlights?.map((h, i) => (
                // A mark of another page leads to that page.
                <Viewer.Highlight
                  key={i}
                  index={n === page ? i : undefined}
                  read={h.read}
                  onSelect={n === page ? undefined : () => onTurn(n, i)}
                >
                  {text(h.label)}
                </Viewer.Highlight>
              ))}
            </Fragment>
          ))}
        </Viewer.Items>
      )}
      {d.transcript && (
        <Viewer.Section>
          <Viewer.Label>{t.viewer.transcript}</Viewer.Label>
          <Viewer.Text>{text(d.transcript)}</Viewer.Text>
        </Viewer.Section>
      )}
      <Viewer.Section>
        <Viewer.Label>{t.viewer.source}</Viewer.Label>
        {pages.length > 1 ? (
          pages.map((p, n) => <Viewer.Text key={n}>{text(p.ref)}</Viewer.Text>)
        ) : (
          <Viewer.Text>{text(d.ref)}</Viewer.Text>
        )}
        {link && <Viewer.SourceLink href={link}>{t.seeOnArchiveSite}</Viewer.SourceLink>}
      </Viewer.Section>
      {d.people && (
        <Viewer.Section>
          <Viewer.Label>{t.viewer.people}</Viewer.Label>
          <Viewer.Items>
            {d.people.map(n => (
              <Viewer.Row key={n} media={<Avatar number={n} size={32} />} onClick={() => openPerson(n)}>
                {fullName(person(n)!)}
                <Viewer.Detail>
                  {kinship(t, n)} · {lifeYears(t, n)}
                </Viewer.Detail>
              </Viewer.Row>
            ))}
          </Viewer.Items>
        </Viewer.Section>
      )}
    </Viewer.Panel>
  )
}
