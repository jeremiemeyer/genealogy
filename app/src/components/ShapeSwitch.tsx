import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { useI18n } from "../i18n"
import { treeShape, type TreeShape } from "../lib/preference"
import { FullDiscIcon, HalfDiscIcon } from "./icons"
import * as Tip from "./Tip"
import s from "./ShapeSwitch.module.css"

const SHAPES: { shape: TreeShape; Icon: typeof HalfDiscIcon }[] = [
  { shape: "fan", Icon: HalfDiscIcon },
  { shape: "circle", Icon: FullDiscIcon },
]

/** Half disc or whole disc. Two icons among the controls; with their names, as wide as the sheet, when `wide`. */
export function ShapeSwitch({ shape, wide }: { shape: TreeShape; wide?: boolean }) {
  const { t } = useI18n()
  return (
    <ToggleGroup
      value={[shape]}
      onValueChange={([next]) => next && treeShape.set(next as TreeShape)}
      aria-label={t.shape.label}
      className={s.group}
      data-wide={wide ? "" : undefined}
    >
      {SHAPES.map(({ shape, Icon }) =>
        wide ? (
          <Toggle key={shape} value={shape} className={s.choice}>
            <Icon />
            {t.shape[shape]}
          </Toggle>
        ) : (
          <Tip.On key={shape} text={t.shape[shape]}>
            <Toggle value={shape} aria-label={t.shape[shape]} className={s.choice}>
              <Icon />
            </Toggle>
          </Tip.On>
        ),
      )}
    </ToggleGroup>
  )
}
