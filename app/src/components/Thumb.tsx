import { useState, type CSSProperties } from "react"
import { coverOf, documentId, thumbUrl } from "../data"
import type { Document } from "../data/types"
import { useI18n } from "../i18n"
import { rememberOrigin, useIsAway } from "../lib/flight"
import { openDocument } from "../lib/route"
import s from "./Thumb.module.css"

/**
 * A document as a sheet of paper, at its own proportions. Opens the viewer, which flies out of it.
 * Without an image yet, a dashed outline says so: nothing is made up.
 */
export function Thumb({ document: d, height, className }: { document: Document; height?: number; className?: string }) {
  const { t, text } = useI18n()
  const id = documentId(d)
  const away = useIsAway(id)
  const [missing, setMissing] = useState(false)
  const style = height ? ({ "--thumb-height": `${height}px` } as CSSProperties) : undefined
  const cover = coverOf(d)
  if (!cover || missing) {
    return (
      <span className={`${s.none} ${className ?? ""}`} style={style}>
        {cover ? t.imageNotFound : t.noImage}
      </span>
    )
  }
  return (
    <button
      type="button"
      className={`${s.thumb} ${className ?? ""}`}
      style={style}
      data-document-thumb={id}
      data-away={away ? "" : undefined}
      aria-label={`${t.enlarge} ${text(d.title)}`}
      onClick={e => {
        rememberOrigin(e.currentTarget)
        openDocument(id)
      }}
    >
      <img
        src={thumbUrl(cover)}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setMissing(true)}
      />
    </button>
  )
}
