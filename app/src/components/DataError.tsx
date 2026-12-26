import { useI18n } from "../i18n"

/** Shown instead of the app when the database has a problem. Doesn't depend on the data. */
export function DataError({ errors }: { errors: string[] }) {
  const { t } = useI18n()
  return (
    <main role="alert" style={{ height: "100%", overflow: "auto", padding: "12vh 24px" }}>
      <div style={{ maxWidth: 640, margin: "auto" }}>
        <h1 style={{ fontSize: 34, marginBottom: 12 }}>{t.dataErrorTitle}</h1>
        <p>{t.dataErrorText}</p>
        <ul style={{ marginTop: 24 }}>
          {errors.map(error => (
            <li key={error} style={{ padding: "10px 0", borderTop: "1px solid var(--line)", overflowWrap: "anywhere" }}>
              {error}
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
