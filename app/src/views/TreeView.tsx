import { useEffect, useMemo } from "react"
import * as Canvas from "../components/Canvas"
import { BackIcon } from "../components/icons"
import * as FanChart from "../components/FanChart"
import * as Legend from "../components/Legend"
import { LanguageSwitch } from "../components/LanguageSwitch"
import * as LinkStatus from "../components/LinkStatus"
import * as Options from "../components/Options"
import * as Pill from "../components/Pill"
import { ShapeSwitch } from "../components/ShapeSwitch"
import * as ZoomControls from "../components/ZoomControls"
import { fullName, generation, isOutOfScope, NUMBERS, MAX_SCORE, METHOD, person, relativeTo } from "../data"
import { useI18n } from "../i18n"
import { COMPACT, MOBILE, TIGHT, useMedia } from "../lib/media"
import { showOnlineTrees, useOnlineTreesHidden } from "../lib/onlineTrees"
import { centerOn, previousCenter } from "../lib/route"
import { proofShown, treeShape } from "../lib/preference"

/** Who is around the person in the middle, by their number in the whole tree. */
function around(center: number) {
  const people = NUMBERS.filter(n => relativeTo(center, n) !== undefined)
  const last = Math.max(generation(center) + (center === 1 ? 4 : 1), ...people.map(generation))
  return {
    ancestors: people.filter(n => n !== center),
    /** Both parents of each known person, when they are missing and within the scope. */
    toFind: people
      .flatMap(n => [2 * n, 2 * n + 1])
      .filter(n => !person(n) && !isOutOfScope(n) && generation(n) <= last),
  }
}

export function TreeView({ center, selected }: { center: number; selected: number | null }) {
  const { t, text } = useI18n()
  const onlineTreesHidden = useOnlineTreesHidden()
  /** On a phone the legend leaves the tree for a sheet, behind one button; in a narrow window the choices do too. */
  const compact = useMedia(COMPACT)
  const tight = useMedia(TIGHT)
  const mobile = useMedia(MOBILE)
  /** Always the whole disc on a phone, where half a disc is unreadable. Elsewhere it is a choice. */
  const chosen = treeShape.use()
  const shape = compact ? "circle" : chosen
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- the whole tree is swapped when the online trees come or go
  const { ancestors, toFind } = useMemo(() => around(center), [center, onlineTreesHidden])
  const [frame, whole] = useMemo(() => {
    const places = [...ancestors, ...toFind].map(n => relativeTo(center, n)!)
    const whole = FanChart.fanFrame(places, shape)
    const home = FanChart.homeFrame(places, shape)
    return [home.w === whole.w ? whole : home, whole]
  }, [ancestors, toFind, center, shape])
  /** Off by default: the tree stays calm, the evidence is one click away. */
  const proof = proofShown.use() === "shown"
  const setProof = (on: boolean) => proofShown.set(on ? "shown" : "hidden")
  const legend = proof ? (
    <>
      <Legend.Title>{t.proof.legend}</Legend.Title>
      <Legend.Scale max={MAX_SCORE} fill={FanChart.proofFill} />
      {METHOD.settled?.map(source => (
        <Legend.Row key={source} symbol={<Legend.Swatch color={FanChart.SETTLED_FILL} />}>
          {text(METHOD.source.values[source]!.label)}
        </Legend.Row>
      ))}
      <Legend.Row>{text(METHOD.rules.notProbability)}</Legend.Row>
    </>
  ) : (
    <>
      {LinkStatus.LINKS.map(link => (
        <Legend.Row key={link} symbol={<LinkStatus.Point link={link} />}>
          {t.links[link].short}
        </Legend.Row>
      ))}
      <Legend.Row symbol={<Legend.Swatch color="#f3f1ea" />}>{t.pending.legend}</Legend.Row>
    </>
  )
  /** One step back, to whoever was in the middle before; and straight home when that is someone else. */
  const previous = person(previousCenter()) ? previousCenter() : 1
  const back = center > 1 && (
    <>
      <Pill.Button onClick={() => centerOn(previous)}>
        <BackIcon />
        {t.backTo(previous === 1 ? person(1)!.firstName : fullName(person(previous)!))}
      </Pill.Button>
      {previous !== 1 && <Pill.Button onClick={() => centerOn(1)}>{person(1)!.firstName}</Pill.Button>}
    </>
  )
  return (
    <Canvas.Root frame={frame} whole={whole}>
      <h1 className="sr">{t.views.tree}</h1>
      {!compact && <Legend.Root card={shape === "circle"}>{legend}</Legend.Root>}
      <FanChart.Root
        center={center}
        shape={shape}
        proof={proof}
        ancestors={ancestors}
        toFind={toFind}
        selected={selected}
      />
      <Follow selected={selected} center={center} shape={shape} />
      {back && <ZoomControls.Above>{back}</ZoomControls.Above>}
      <Canvas.Zoom>
        {tight ? (
          <Options.Root
            title={t.options.title}
            label={t.options.open}
            changed={[
              ...(proof ? [t.options.proofShown] : []),
              ...(onlineTreesHidden ? [t.options.onlineTreesHidden] : []),
            ]}
          >
            {!compact && <ShapeSwitch shape={shape} wide />}
            <Options.List>
              <Options.Switch
                checked={!onlineTreesHidden}
                onCheckedChange={showOnlineTrees}
                hint={t.options.onlineTreesHint}
              >
                {t.onlineTrees}
              </Options.Switch>
              <Options.Switch checked={proof} onCheckedChange={setProof} hint={t.options.proofHint}>
                {t.proof.toggle}
              </Options.Switch>
              {mobile && (
                <Options.Row label={t.language}>
                  <LanguageSwitch />
                </Options.Row>
              )}
            </Options.List>
            {compact && (
              <Options.Section title={t.legend}>
                <Legend.Inline>{legend}</Legend.Inline>
              </Options.Section>
            )}
          </Options.Root>
        ) : (
          <>
            <ShapeSwitch shape={shape} />
            <ZoomControls.Group>
              <Pill.Switch checked={!onlineTreesHidden} onCheckedChange={showOnlineTrees}>
                {t.onlineTrees}
              </Pill.Switch>
            </ZoomControls.Group>
            <ZoomControls.Group>
              <Pill.Button aria-pressed={proof} onClick={() => setProof(!proof)}>
                {t.proof.toggle}
              </Pill.Button>
            </ZoomControls.Group>
          </>
        )}
      </Canvas.Zoom>
    </Canvas.Root>
  )
}

/** Keeps the selected person visible next to their sheet. */
function Follow({ selected, center, shape }: { selected: number | null; center: number; shape: FanChart.Shape }) {
  const reveal = FanChart.useReveal(center, shape)
  const mobile = useMedia(MOBILE)
  useEffect(() => {
    if (selected === null || mobile) {
      return
    }
    // Waits long enough for a double click: the drawing must not move between the two.
    const timer = setTimeout(
      () => reveal(selected, { left: 24, top: 84, right: innerWidth - 520, bottom: innerHeight - 90 }),
      280,
    )
    return () => clearTimeout(timer)
  }, [selected, mobile, reveal])
  return null
}
