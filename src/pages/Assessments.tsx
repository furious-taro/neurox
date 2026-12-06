import { ArrowDown, ArrowRight, ArrowUp, Minus } from 'lucide-react'
import { ASSESSMENTS, ASSESSMENT_LENGTH, assessmentItems } from '../engine/assessments'
import { XP_ASSESSMENT } from '../engine/progression'
import { actions, useAppState } from '../store/store'
import { dateShort } from '../lib/format'
import { Card, LinkButton, Note, PageHeader } from '../components/ui'
import { LineChart } from '../components/charts'
import { Focus, SetFlow } from '../components/SetFlow'

const DISCLAIMER = 'These are informal self-assessments built from NEUROX exercises. They are not clinical IQ tests, have not been normed against a population, and cannot diagnose anything. The useful comparison is with your own earlier attempts.'

export function Assessments() {
  const s = useAppState()
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Assessments" title="Measure a skill" lead={`Each assessment is ${ASSESSMENT_LENGTH} exercises that climb from easy to very hard, with no feedback until the end. Harder items are worth more. Retake one after a few weeks of training and compare.`} />
      <div className="mb-8"><Note>{DISCLAIMER}</Note></div>
      <ul className="grid gap-4 md:grid-cols-2">
        {ASSESSMENTS.map((a) => {
          const past = s.assessments.filter((x) => x.id === a.id)
          const last = past[past.length - 1], prev = past[past.length - 2]
          const best = past.length ? Math.max(...past.map((p) => p.score)) : null
          const delta = last && prev ? last.score - prev.score : null
          return (
            <li key={a.id}>
              <Card className="flex h-full flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div><h2 className="text-lg font-semibold">{a.name}</h2><p className="mt-1 text-sm leading-relaxed text-mut">{a.blurb}</p></div>
                  {last && <div className="text-right"><p className="tnum text-3xl font-semibold leading-none">{last.score}</p><p className="mt-1 text-[0.65rem] uppercase tracking-wider text-dim">latest / 100</p></div>}
                </div>
                {past.length > 0 ? (
                  <>
                    <p className="tnum mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-mut">
                      <span>{past.length} attempt{past.length > 1 ? 's' : ''}</span><span>best {best}</span><span>last on {dateShort(last.at)}</span>
                      {delta !== null && <span className="inline-flex items-center gap-1 text-fg">{delta > 0 ? <ArrowUp size={12} className="text-ok" aria-hidden /> : delta < 0 ? <ArrowDown size={12} className="text-bad" aria-hidden /> : <Minus size={12} aria-hidden />}{delta > 0 ? '+' : ''}{delta} vs previous</span>}
                    </p>
                    {past.length > 1 && <div className="mt-3"><LineChart data={past.slice(-12).map((p, i) => ({ label: `#${past.length - Math.min(12, past.length) + i + 1}`, value: p.score }))} /></div>}
                  </>
                ) : <p className="mt-4 text-xs text-dim">Not taken yet. Your first attempt sets the baseline.</p>}
                <div className="mt-auto pt-5"><LinkButton to={`assess/${a.id}`} variant={past.length ? 'secondary' : 'primary'} size="sm">{past.length ? 'Retake' : 'Take assessment'}<ArrowRight size={14} aria-hidden /></LinkButton></div>
              </Card>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function AssessmentPage({ id }: { id: string }) {
  const s = useAppState()
  const def = ASSESSMENTS.find((a) => a.id === id)
  if (!def) return <Focus back="assess" backLabel="Assessments"><h1 className="text-2xl font-semibold">Assessment not found.</h1></Focus>
  const past = s.assessments.filter((x) => x.id === id)
  return (
    <SetFlow
      title={def.name}
      kicker="Assessment"
      back="assess"
      backLabel="Assessments"
      feedback={false}
      showDifficulty
      startLabel="Begin assessment"
      items={() => assessmentItems(def, Date.now() % 1e9)}
      intro={
        <>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-brand">Informal assessment</p>
          <h1 className="text-[2rem] font-semibold tracking-tight">{def.name}</h1>
          <p className="mt-2 max-w-xl leading-relaxed text-mut">{def.blurb}</p>
          <ul className="mt-5 max-w-xl list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-fg/90">
            <li>{ASSESSMENT_LENGTH} exercises, from difficulty 8 up to 96. The last ones are meant to be very hard.</li>
            <li>No feedback between items. Results and explanations are shown at the end.</li>
            <li>Allow about 10–15 minutes somewhere quiet, and do it in one sitting.</li>
            <li>The same fixed difficulty ladder is used every time, so attempts are comparable. The items themselves are new.</li>
          </ul>
          {past.length > 0 && <p className="tnum mt-5 text-sm text-mut">Previous result: <span className="font-medium text-fg">{past[past.length - 1].score}</span> on {dateShort(past[past.length - 1].at)} · best {Math.max(...past.map((p) => p.score))}</p>}
          <div className="mt-6 max-w-xl"><Note>{DISCLAIMER}</Note></div>
        </>
      }
      finish={(run) => {
        const out = actions.completeAssessment(id, run.map((r) => r.item), run.map((r) => r.result))
        const highest = Math.max(0, ...run.filter((r) => r.result.correct).map((r) => r.ex.difficulty))
        const delta = out.previous === null ? null : out.score - out.previous
        return {
          headline: (
            <div className="card p-6 text-center sm:p-8">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-brand">{def.name} · result</p>
              <p className="tnum mt-3 text-[4rem] font-semibold leading-none tracking-tight">{out.score}<span className="text-xl font-normal text-mut"> / 100</span></p>
              <p className="mt-2 text-sm text-mut">Training performance score, weighted by item difficulty · <span className="text-[#9db9ff]">+{XP_ASSESSMENT} XP</span></p>
              <p className="mx-auto mt-4 max-w-lg text-[0.95rem] leading-relaxed text-fg/90" aria-live="polite">
                {delta === null ? 'This is your baseline. Retake the assessment after a period of training to see how you have changed.' : delta > 0 ? `Up ${delta} points on your previous attempt (${out.previous}).` : delta < 0 ? `Down ${-delta} points on your previous attempt (${out.previous}). Single results vary — look at the trend over several attempts.` : `The same as your previous attempt (${out.previous}).`}
                {out.best !== null && out.score > out.best && ' A new personal best.'} Hardest item solved: difficulty {highest}.
              </p>
              <p className="mx-auto mt-4 max-w-lg text-xs leading-relaxed text-dim">Not an IQ score and not a clinical measurement.</p>
            </div>
          ),
          actions: <LinkButton to="assess">All assessments</LinkButton>,
        }
      }}
    />
  )
}
