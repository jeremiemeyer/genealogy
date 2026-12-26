import * as Gallery from "../components/Gallery"
import * as Page from "../components/Page"
import { Thumb } from "../components/Thumb"
import { documentId, DOCUMENTS, coverOf } from "../data"
import { useI18n } from "../i18n"
import { MOBILE, useMedia } from "../lib/media"

export function DocumentsView() {
  const { t, text } = useI18n()
  const mobile = useMedia(MOBILE)
  if (!DOCUMENTS.length) {
    return <Page.Empty title={t.views.documents}>{t.empty.documents}</Page.Empty>
  }
  return (
    <Page.Wide>
      <h1 className="sr">{t.views.documents}</h1>
      <Gallery.Root>
        {DOCUMENTS.map(d => (
          <Gallery.Item key={documentId(d)}>
            <Gallery.Paper>
              <Thumb document={d} height={mobile ? 150 : 250} />
            </Gallery.Paper>
            <Gallery.Caption>
              <Gallery.Title>{text(d.title)}</Gallery.Title>
              {/* Without an image there is no viewer to read these in. */}
              {!coverOf(d) && (
                <Gallery.Detail>
                  {text(d.ref)} · {text(d.note)}
                </Gallery.Detail>
              )}
            </Gallery.Caption>
          </Gallery.Item>
        ))}
      </Gallery.Root>
    </Page.Wide>
  )
}
