import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, GraduationCap, Lightbulb, RotateCcw, X } from 'lucide-react'
import type { Exercise, ExerciseResult } from '../engine/types'
import { GEN_BY_ID, generate } from '../engine/generators'
import { CAT } from '../engine/categories'
import type { SessionItem } from '../engine/daily'
import { actions, getState, useStore } from '../store/store'
import { cx, secs } from '../lib/format'
import { Bar, Button, CAT_ICON, Pill } from './ui'
import { ChoiceView, NumericView } from './exercises/basic'
import { GridSeqView, LocateView, RunningView, SpanView, StreamView, WordsView } from './exercises/memory'
import { FluencyView, PickView, RapidView } from './exercises/speed'
import { Mark, useKey } from './exercises/shared'

export interface RunItem { item: SessionItem; ex: Exercise; result: ExerciseResult; xp: number }

function ExerciseView({ ex, locked, onDone }: { ex: Exercise; locked: boolean; onDone: (r: ExerciseResult) => void }) {
  switch (ex.kind) {
    case 'choice': return <ChoiceView ex={ex} locked={locked} onDone={onDone} />
    case 'numeric': return <NumericView ex={ex} locked={locked} onDone={onDone} />
    case 'span': return <SpanView ex={ex} locked={locked} onDone={onDone} />
    case 'gridseq': return <GridSeqView ex={ex} locked={locked} onDone={onDone} />
    case 'words': return <WordsView ex={ex} locked={locked} onDone={onDone} />
    case 'stream': return <StreamView ex={ex} locked={locked} onDone={onDone} />
    case 'locate': return <LocateView ex={ex} locked={locked} onDone={onDone} />
    case 'running': return <RunningView ex={ex} locked={locked} onDone={onDone} />
    case 'rapid': return <RapidView ex={ex} locked={locked} onDone={onDone} />
    case 'pick': return <PickView ex={ex} locked={locked} onDone={onDone} />
    case 'fluency': return <FluencyView ex={ex} locked={locked} onDone={onDone} />
  }
}

export function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  useKey(true, (e) => { if (e.key === 'Escape') onClose() })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="card w-full max-w-sm p-6 animate-pop" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  )
}

interface Props {
  title: string
  kicker?: string
  items: SessionItem[]
  seed: number
  /** false for assessments: answers are not revealed until the end. */
  feedback?: boolean
  onComplete: (run: RunItem[]) => void
  onExit: () => void
}

export function SessionRunner({ title, kicker, items, seed, feedback = true, onComplete, onExit }: Props) {
  const [idx, setIdx] = useState(0)
  const [result, setResult] = useState<ExerciseResult | null>(null)
  const [xp, setXp] = useState(0)
  const [lessonOk, setLessonOk] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const run = useRef<RunItem[]>([])
  const answered = useRef(-1)
  const showLessons = useStore((s) => s.settings.lessons)
  const item = items[idx]
  const gen = GEN_BY_ID[item.gen]
  const cat = CAT[gen.category]
  const Icon = CAT_ICON[gen.category]

  const ex = useMemo(() => {
    const recent = new Set(getState().recent)
    return generate(item.gen, item.d, seed + idx * 1013, (sig) => recent.has(sig))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, seed])

  // The lesson is shown the first time a type is met (never during assessments).
  const needsLesson = useMemo(() => feedback && showLessons && !getState().gen[item.gen]?.seen, [idx]) // eslint-disable-line react-hooks/exhaustive-deps
  const inLesson = needsLesson && !lessonOk
  const headRef = useRef<HTMLHeadingElement>(null)
  // Announce the new task to screen readers, unless a control (Start button, answer field) already took focus.
  useEffect(() => { if (!document.activeElement || document.activeElement === document.body) headRef.current?.focus() }, [idx, inLesson])

  const advance = () => {
    if (idx + 1 >= items.length) onComplete(run.current)
    else { setIdx(idx + 1); setResult(null); setLessonOk(false) }
  }
  const handleDone = (r: ExerciseResult) => {
    if (answered.current === idx) return
    answered.current = idx
    const gained = actions.recordExercise({ gen: ex.gen, category: ex.category, difficulty: ex.difficulty, parMs: ex.parMs, signature: ex.signature }, r)
    run.current = [...run.current, { item, ex, result: r, xp: gained }]
    setXp((x) => x + gained)
    setResult(r)
    if (!feedback) setTimeout(advance, 350)
  }
  const last = run.current[run.current.length - 1]

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-10 pt-4 sm:px-6">
      <header className="sticky top-0 z-10 -mx-4 mb-6 bg-bg/85 px-4 pb-3 pt-2 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => (run.current.length && idx < items.length ? setLeaving(true) : onExit())} aria-label="Leave session" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-mut hover:bg-s3 hover:text-fg"><X size={18} /></button>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-sm font-medium">{kicker && <span className="text-mut">{kicker} · </span>}{title}</p>
              <p className="tnum shrink-0 text-xs text-mut">{idx + 1} / {items.length}{feedback && <span className="ml-2 text-[#9db9ff]">+{xp} XP</span>}</p>
            </div>
            <Bar className="mt-2" value={(idx + (result ? 1 : 0)) / items.length} label="Session progress" />
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col" key={idx}>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-s2 px-2.5 py-1 text-xs font-medium text-fg"><Icon size={13} style={{ color: cat.color }} aria-hidden />{cat.short}</span>
          <span className="text-sm text-mut">{gen.name}</span>
          {item.isNew && <Pill tone="brand">New type</Pill>}
          {item.review && <Pill tone="warn"><RotateCcw size={11} aria-hidden />Review</Pill>}
          <span className="tnum ml-auto text-xs text-dim" title="Difficulty on the 1–100 scale">Difficulty {ex.difficulty}</span>
        </div>

        {inLesson ? (
          <section className="card animate-rise p-6 sm:p-8">
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-brand"><GraduationCap size={15} aria-hidden />New exercise type</p>
            <h1 ref={headRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{gen.name}</h1>
            <p className="mt-1 text-sm text-mut">Trains: {gen.skill}</p>
            <div className="mt-6 space-y-4">
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wider text-mut">How it works</h2>
                <p className="mt-1.5 leading-relaxed">{gen.lesson.how}</p>
              </div>
              <div className="rounded-xl border border-brand/25 bg-brand/[0.06] p-4">
                <h2 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#9db9ff]"><Lightbulb size={14} aria-hidden />Strategy</h2>
                <p className="mt-1.5 leading-relaxed">{gen.lesson.tip}</p>
              </div>
            </div>
            <Button size="lg" autoFocus className="mt-7" onClick={() => { actions.markSeen(item.gen); setLessonOk(true) }}>Begin exercise<ArrowRight size={17} aria-hidden /></Button>
          </section>
        ) : (
          <section className="animate-rise">
            <h1 ref={headRef} tabIndex={-1} className="mb-7 text-center text-[1.2rem] font-medium leading-snug tracking-tight outline-none sm:text-[1.35rem]">{ex.instruction}</h1>
            <div className="flex justify-center"><ExerciseView ex={ex} locked={!!result} onDone={handleDone} /></div>

            {feedback && result && last && (
              <div aria-live="polite" className={cx('mt-8 animate-rise rounded-2xl border p-5 sm:p-6', result.correct ? 'border-ok/35 bg-ok/[0.06]' : 'border-bad/35 bg-bad/[0.06]')}>
                <div className="flex flex-wrap items-center gap-3">
                  <Mark ok={result.correct} className="!h-6 !w-6" />
                  <h2 className="text-lg font-semibold">{result.correct ? 'Correct' : 'Not quite'}</h2>
                  <span className="tnum ml-auto text-sm text-mut">{secs(result.timeMs)} · <span className="text-[#9db9ff]">+{last.xp} XP</span></span>
                </div>
                {result.detail && <p className="mt-3 text-[0.95rem] text-fg">{result.detail}</p>}
                <h3 className="mt-4 text-xs font-medium uppercase tracking-wider text-mut">Explanation</h3>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-fg/90">{ex.explanation}</p>
                {!result.correct && (
                  <p className="mt-3 flex gap-2 text-[0.9rem] leading-relaxed text-mut"><Lightbulb size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden /><span><span className="font-medium text-fg">Next time: </span>{gen.lesson.tip} This type will come back shortly, slightly easier.</span></p>
                )}
                <div className="mt-5 flex justify-end">
                  <Button size="lg" autoFocus onClick={advance}>{idx + 1 >= items.length ? 'See results' : 'Continue'}<ArrowRight size={17} aria-hidden /></Button>
                </div>
              </div>
            )}
            {!feedback && result && <p className="mt-6 text-center text-sm text-mut" aria-live="polite">Answer recorded.</p>}
          </section>
        )}
      </main>

      {leaving && (
        <Dialog title="Leave this session?" onClose={() => setLeaving(false)}>
          <p className="mt-2 text-sm leading-relaxed text-mut">Exercises you have already finished still count towards your statistics, but this set will not be scored as complete.</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={onExit}>Leave</Button>
            <Button autoFocus onClick={() => setLeaving(false)}>Keep going</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

/** Per-exercise breakdown used on every results screen. */
export function ReviewList({ run, showDifficulty }: { run: RunItem[]; showDifficulty?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line">
      {run.map((r, i) => {
        const g = GEN_BY_ID[r.ex.gen]
        return (
          <li key={i} className="bg-s1">
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-s2">
              <Mark ok={r.result.correct} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{g.name}</span>
                <span className="block text-xs text-mut">{CAT[g.category].short}{showDifficulty && ` · difficulty ${r.ex.difficulty}`}</span>
              </span>
              <span className="tnum text-xs text-mut">{secs(r.result.timeMs)}</span>
              <ChevronDown size={16} className={cx('text-dim transition-transform', open === i && 'rotate-180')} aria-hidden />
            </button>
            {open === i && (
              <div className="space-y-2 border-t border-line bg-s2/50 px-4 py-3 text-sm leading-relaxed">
                <p className="text-mut">{r.ex.instruction}</p>
                {r.result.detail && <p>{r.result.detail}</p>}
                <p className="text-fg/90">{r.ex.explanation}</p>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
