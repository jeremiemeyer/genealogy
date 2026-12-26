import * as Checklist from "../components/Checklist"
import * as Page from "../components/Page"
import { TODO } from "../data"
import { useI18n } from "../i18n"

export function TodoView() {
  const { t, text } = useI18n()
  if (!TODO.length) {
    return <Page.Empty title={t.views.todo}>{t.empty.todo}</Page.Empty>
  }
  return (
    <Page.Narrow>
      <Page.Title>{t.views.todo}</Page.Title>
      <Checklist.Root>
        {TODO.map(([who, what, detail], i) => (
          <Checklist.Item key={i}>
            <Checklist.Rank>{i + 1}</Checklist.Rank>
            <Checklist.Body>
              <Checklist.Title>{text(what)}</Checklist.Title>
              <Checklist.Text>{text(detail)}</Checklist.Text>
              <Checklist.Note>{who}</Checklist.Note>
            </Checklist.Body>
          </Checklist.Item>
        ))}
      </Checklist.Root>
    </Page.Narrow>
  )
}
