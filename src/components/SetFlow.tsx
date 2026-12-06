import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { SessionItem } from '../engine/daily'
import { navigate } from '../lib/router'
import { pct, secs } from '../lib/format'
import { Button, Logo } from './ui'
import { ReviewList, SessionRunner, type RunItem } from './SessionRunner'

export function Focus({ back, backLabel, children }: { back: string; backLabel: string; children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-16 pt-5 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <button type="button" onClick={() => navigate(back)} className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-mut hover:bg-s3 hover:text-fg"><ArrowLeft size={16} aria-hidden />{backLabel}</button>
        <Logo size={18} />
      </div>
      {children}
    </div>
  )
}

export interface Finish { headline: ReactNode; actions?: ReactNode }

interface Props {
  title: string
  kicker?: string
  back: string
  backLabel: string
  intro: ReactNode
  startLabel?: string
  /** Called at every start so each attempt gets a fresh set. */
  items: () => SessionItem[]
  feedback?: boolean
  /** Runs exactly once when the set is completed: record the outcome and describe it. */
  finish: (run: RunItem[]) => Finish
  /** Offer "Train again" on the results screen. */
  again?: string
  showDifficulty?: boolean
}

export function SetFlow({ title, kicker, back, backLabel, intro, startLabel = 'Start', items, feedback, finish, again, showDifficulty }: Props) {
  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro')
  const [attempt, setAttempt] = useState(0)
  const set = useRef<{ items: SessionItem[]; seed: number }>({ items: [], seed: 0 })
  const out = useRef<{ run: RunItem[]; fin: Finish } | null>(null)

  const start = () => {
    set.current = { items: items(), seed: (Date.now() % 2147483647) + attempt * 7 }
    out.current = null
    setAttempt((a) => a + 1)
    setPhase('run')
    window.scrollTo(0, 0)
  }

  if (phase === 'run') {
    return (
      <SessionRunner
        key={attempt}
        title={title}
        kicker={kicker}
        items={set.current.items}
        seed={set.current.seed}
        feedback={feedback}
        onExit={() => navigate(back)}
        onComplete={(run) => {
          if (!out.current) out.current = { run, fin: finish(run) }
          setPhase('done')
          window.scrollTo(0, 0)
        }}
      />
    )
  }
  if (phase === 'done' && out.current) {
    const { run, fin } = out.current
    const ok = run.filter((r) => r.result.correct).length
    const time = run.reduce((a, r) => a + r.result.timeMs, 0)
    const xp = run.reduce((a, r) => a + r.xp, 0)
    return (
      <Focus back={back} backLabel={backLabel}>
        <div className="animate-rise">
          {fin.headline}
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Correct', `${ok} / ${run.length}`], ['Accuracy', pct(ok / run.length)], ['Time on task', secs(time)], ['Exercise XP', `+${xp}`]].map(([k, v]) => (
              <div key={k} className="card p-4">
                <dt className="text-xs uppercase tracking-[0.12em] text-mut">{k}</dt>
                <dd className="tnum mt-1.5 text-xl font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {fin.actions}
            {again && <Button variant="secondary" onClick={start}>{again}</Button>}
          </div>
          <h2 className="mb-3 mt-10 text-[1.05rem] font-semibold">Review every exercise</h2>
          <p className="mb-4 text-sm text-mut">Open an item to read its explanation — reviewing mistakes is where most of the learning happens.</p>
          <ReviewList run={run} showDifficulty={showDifficulty} />
        </div>
      </Focus>
    )
  }
  return (
    <Focus back={back} backLabel={backLabel}>
      <div className="animate-rise">
        {intro}
        <Button size="lg" autoFocus className="mt-8" onClick={start}>{startLabel}<ArrowRight size={17} aria-hidden /></Button>
      </div>
    </Focus>
  )
}
