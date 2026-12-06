import { ArrowRight, Check, Flame } from 'lucide-react'
import { DAILIES } from '../engine/daily'
import { XP_DAILY, XP_DAILY_ALL, effectiveStreak, lastDays } from '../engine/progression'
import { dayKey } from '../store/state'
import { useAppState } from '../store/store'
import { cx } from '../lib/format'
import { Card, LinkButton, PageHeader, SectionTitle } from '../components/ui'
import { Ring } from '../components/charts'

export function Daily() {
  const s = useAppState()
  const now = Date.now()
  const today = s.days[dayKey(now)]
  const goal = s.settings.dailyGoal
  const streak = effectiveStreak(s, now)
  const days = lastDays(s, 14, now)
  const doneCount = today?.dailies.length ?? 0
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Daily training" title="Today's challenges" lead="Five short sets, new every day. The exercise types are fixed for the day; the exercises themselves are generated fresh, at your current level." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex items-center gap-5 p-6">
          <Ring value={(today?.done ?? 0) / goal} size={104} label="Daily goal">
            <span className="tnum text-2xl font-semibold leading-none">{today?.done ?? 0}</span>
            <span className="tnum text-xs text-mut">of {goal}</span>
          </Ring>
          <div>
            <h2 className="font-semibold">Daily goal</h2>
            <p className="mt-1 text-sm leading-relaxed text-mut">{today?.goalMet ? 'Goal met. Your streak is safe for today.' : `Complete ${Math.max(0, goal - (today?.done ?? 0))} more exercise${goal - (today?.done ?? 0) === 1 ? '' : 's'} — any kind counts.`}</p>
          </div>
        </Card>
        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-semibold"><Flame size={18} className={streak ? 'text-warn' : 'text-dim'} aria-hidden /><span className="tnum">{streak}-day streak</span></h2>
            <p className="tnum text-sm text-mut">Best: {s.streak.best} days</p>
          </div>
          <ol className="mt-4 grid grid-cols-7 gap-1.5 sm:grid-cols-14" aria-label="Last 14 days">
            {days.map((d) => {
              const met = s.days[d.key]?.goalMet
              return (
                <li key={d.key} className="flex flex-col items-center gap-1" aria-label={`${d.label}: ${d.done} exercises${met ? ', goal met' : ''}`}>
                  <span className={cx('tnum flex h-9 w-full items-center justify-center rounded-lg border text-xs', met ? 'border-brand/50 bg-brand/20 text-fg' : d.done ? 'border-line2 bg-s3 text-mut' : 'border-line text-dim')}>{met ? <Check size={14} aria-hidden /> : d.done || ''}</span>
                  <span className="text-[0.62rem] text-dim">{d.label.split(' ')[0]}</span>
                </li>
              )
            })}
          </ol>
          <p className="mt-3 text-xs text-dim">A day counts towards the streak when the daily goal is met. Change the goal in Settings.</p>
        </Card>
      </div>

      <div className="mt-10">
        <SectionTitle hint={`+${XP_DAILY} XP for each challenge, +${XP_DAILY_ALL} XP for completing all five in one day.`}>Challenges <span className="tnum ml-2 text-sm font-normal text-mut">{doneCount} / {DAILIES.length} done</span></SectionTitle>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DAILIES.map((d) => {
            const done = today?.dailies.includes(d.id)
            return (
              <li key={d.id} className="card flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{d.name}</h3>
                  {done && <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ok text-[#04130d]"><Check size={14} strokeWidth={3} aria-hidden /><span className="sr-only">Completed</span></span>}
                </div>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-mut">{d.blurb}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="tnum text-xs text-dim">{d.count} exercises</span>
                  <LinkButton to={`daily/${d.id}`} size="sm" variant={done ? 'secondary' : 'primary'}>{done ? 'Replay' : 'Start'}<ArrowRight size={14} aria-hidden /></LinkButton>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
