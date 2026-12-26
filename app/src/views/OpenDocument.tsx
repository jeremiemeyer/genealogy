import * as Viewer from "../components/Viewer"
import { documentId, IMAGE_DOCUMENTS } from "../data"
import { closeDocument } from "../lib/route"
import { DocumentViewer } from "./DocumentViewer"

/**
 * The viewer and the document it shows. On its own so that it is only downloaded when a document is first opened:
 * it brings the animation library with it, which nothing else uses.
 */
export function OpenDocument({ id, last }: { id: string | null; last: string | null }) {
  const d = IMAGE_DOCUMENTS.find(x => documentId(x) === last)
  return (
    <Viewer.Root open={id !== null} onClose={closeDocument}>
      {d && <DocumentViewer document={d} />}
    </Viewer.Root>
  )
}
