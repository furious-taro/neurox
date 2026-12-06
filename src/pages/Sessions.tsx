import type { ReactNode } from 'react'
import { CalendarCheck, Lightbulb, RotateCcw } from 'lucide-react'
import { GEN_BY_ID } from '../engine/generators'
import { CAT, CATEGORY_IDS } from '../engine/categories'
import { DAILIES, dailyItems, pickItems } from '../engine/daily'
import { Rng } from '../engine/rng'
import { XP_DAILY, XP_DAILY_ALL, dueReviews, genAvailable, practiceDifficulty, trainingScore } from '../engine/progression'
import { dayKey } from '../store/state'
import { actions, getState, useAppState } from '../store/store'
import type { CategoryId } from '../engine/types'
import { CAT_ICON, LinkButton, Note, Pill } from '../components/ui'
import { Focus, SetFlow, type Finish } from '../components/SetFlow'
import type { RunItem } from '../components/SessionRunner'

function Headline({ title, children, tone = 'neutral' }: { title: string; children: ReactNode; tone?: 'neutral' | 'good' }) {
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-[1.7rem] font-semibold tracking-tight">{title}</h1>
      <div className={'mt-2 max-w-xl leading-relaxed ' + (tone === 'good' ? 'text-fg/90' : 'text-mut')} aria-live="polite">{children}</div>
    </div>
  )
}

/** Plain-language coaching line based on how the set went. */
function coach(run: RunItem[]): string {
  const ok = run.filter((r) => r.result.correct).length / run.length
  const missed = [...new Set(run.filter((r) => !r.result.correct).map((r) => GEN_BY_ID[r.ex.gen].name))]
  if (ok === 1) return 'Every exercise correct. Difficulty will rise in your next session.'
  if (ok >= 0.7) return `Solid set. Difficulty moves up a little. To review: ${missed.join(', ')}.`
  if (ok >= 0.4) return `A demanding set — that is the range where training works. Read the explanations for: ${missed.join(', ')}.`
  return `This set was above your current level, so difficulty will ease slightly. Start with the explanations for: ${missed.join(', ')}.`
}

const Missing = ({ what }: { what: string }) => <Focus back="train" backLabel="Training"><h1 className="text-2xl font-semibold">{what} not found.</h1></Focus>

/* ---------- Single exercise type ---------- */

export function PracticePage({ gen }: { gen: string }) {
  const s = useAppState()
  const g = GEN_BY_ID[gen]
  if (!g) return <Missing what="Exercise type" />
  const cat = CAT[g.category], Icon = CAT_ICON[g.category]
  const back = `train/${g.category}`
  if (!genAvailable(s, gen)) {
    return (
      <Focus back={back} backLabel={cat.name}>
        <div className="card p-8">
          <h1 className="text-2xl font-semibold">{g.name} is not open yet</h1>
          <p className="mt-2 max-w-lg leading-relaxed text-mut">This exercise type is introduced at journey level {g.minLevel}. It opens when you reach that level or when your {cat.short.toLowerCase()} score is high enough.</p>
          <div className="mt-5"><LinkButton to="journey" variant="secondary">Go to the journey</LinkButton></div>
        </div>
      </Focus>
    )
  }
  const rec = s.gen[gen]
  const d = practiceDifficulty(s, gen)
  return (
    <SetFlow
      title={g.name}
      kicker="Practice"
      back={back}
      backLabel={cat.name}
      showDifficulty
      again="Another five"
      startLabel="Start practice"
      items={() => {
        const st = getState()
        return [-1, 0, 0, 1, 1].map((j) => ({ gen, d: practiceDifficulty(st, gen, j) }))
      }}
      intro={
        <>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em]" style={{ color: cat.color }}><Icon size={14} aria-hidden />{cat.name}</p>
          <h1 className="text-[2rem] font-semibold tracking-tight">{g.name}</h1>
          <p className="mt-1 text-mut">Trains: {g.skill}</p>
          <div className="mt-6 space-y-4">
            <div><h2 className="text-xs font-medium uppercase tracking-wider text-mut">How it works</h2><p className="mt-1.5 max-w-xl leading-relaxed">{g.lesson.how}</p></div>
            <div className="max-w-xl rounded-xl border border-brand/25 bg-brand/[0.06] p-4"><h2 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#9db9ff]"><Lightbulb size={14} aria-hidden />Strategy</h2><p className="mt-1.5 leading-relaxed">{g.lesson.tip}</p></div>
          </div>
          <dl className="mt-6 grid max-w-xl grid-cols-3 gap-3">
            <div className="card p-4"><dt className="text-xs uppercase tracking-[0.12em] text-mut">Difficulty</dt><dd className="tnum mt-1 text-xl font-semibold">{d}<span className="text-sm font-normal text-mut"> / 100</span></dd></div>
            <div className="card p-4"><dt className="text-xs uppercase tracking-[0.12em] text-mut">Completed</dt><dd className="tnum mt-1 text-xl font-semibold">{rec?.done ?? 0}</dd></div>
            <div className="card p-4"><dt className="text-xs uppercase tracking-[0.12em] text-mut">Accuracy</dt><dd className="tnum mt-1 text-xl font-semibold">{rec?.done ? Math.round((100 * rec.correct) / rec.done) + '%' : '—'}</dd></div>
          </dl>
          <p className="mt-4 max-w-xl text-sm text-mut">Five freshly generated exercises. Difficulty adapts to your results in this exact type.</p>
        </>
      }
      finish={(run) => ({
        headline: <Headline title="Practice complete">{coach(run)} Next difficulty for this type: <span className="tnum font-medium text-fg">{practiceDifficulty(getState(), gen)}</span>.</Headline>,
        actions: <LinkButton to={back} variant="secondary">Back to {cat.short}</LinkButton>,
      })}
    />
  )
}

/* ---------- One category, mixed types ---------- */

export function CategorySession({ id }: { id: string }) {
  const s = useAppState()
  const cat = CAT[id as CategoryId]
  if (!cat) return <Missing what="Category" />
  const Icon = CAT_ICON[cat.id]
  return (
    <SetFlow
      title={cat.name}
      kicker="Focused session"
      back={`train/${cat.id}`}
      backLabel={cat.name}
      showDifficulty
      again="Another session"
      startLabel="Start session"
      items={() => pickItems(getState(), [cat.id], 6, new Rng(Date.now() % 1e9), true)}
      intro={
        <>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em]" style={{ color: cat.color }}><Icon size={14} aria-hidden />Focused session</p>
          <h1 className="text-[2rem] font-semibold tracking-tight">{cat.name}</h1>
          <p className="mt-2 max-w-xl leading-relaxed text-mut">{cat.blurb} Six exercises drawn from the types you have opened in this skill, weighted towards those you have practised least.</p>
          <p className="mt-4 text-sm text-mut">Current training performance score: <span className="tnum font-medium text-fg">{trainingScore(s, cat.id)}</span> / 100</p>
        </>
      }
      finish={(run) => ({
        headline: <Headline title="Session complete">{coach(run)} Your {cat.short.toLowerCase()} score is now <span className="tnum font-medium text-fg">{trainingScore(getState(), cat.id)}</span>.</Headline>,
        actions: <LinkButton to={`train/${cat.id}`} variant="secondary">Back to {cat.short}</LinkButton>,
      })}
    />
  )
}

/* ---------- Adaptive mixed session ---------- */

export function AdaptiveSession() {
  const s = useAppState()
  const due = dueReviews(s).length
  const weakest = CATEGORY_IDS.slice().sort((a, b) => s.cat[a].skill - s.cat[b].skill).slice(0, 3)
  return (
    <SetFlow
      title="Adaptive session"
      kicker="Training"
      back="train"
      backLabel="Training"
      showDifficulty
      again="Another session"
      startLabel="Start session"
      items={() => {
        const st = getState()
        const rng = new Rng(Date.now() % 1e9)
        // Half the set targets the three weakest skills; the rest keeps every skill in rotation.
        const weak = CATEGORY_IDS.slice().sort((a, b) => st.cat[a].skill - st.cat[b].skill).slice(0, 3)
        const first = pickItems(st, weak, 4, rng, true)
        const used = new Set(first.map((i) => i.gen))
        const rest = pickItems(st, CATEGORY_IDS.filter((c) => !weak.includes(c)), 6, rng, false).filter((i) => !used.has(i.gen)).slice(0, 4)
        return [...first, ...rest]
      }}
      intro={
        <>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-brand">Adaptive training</p>
          <h1 className="text-[2rem] font-semibold tracking-tight">Adaptive session</h1>
          <p className="mt-2 max-w-xl leading-relaxed text-mut">Eight exercises chosen from your own results. Half target the skills where your score is currently lowest; exercise types you recently got wrong are brought back first.</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {weakest.map((c) => <li key={c}><Pill>{CAT[c].short} · {trainingScore(s, c)}</Pill></li>)}
            {due > 0 && <li><Pill tone="warn"><RotateCcw size={11} aria-hidden />{due} type{due > 1 ? 's' : ''} due for review</Pill></li>}
          </ul>
        </>
      }
      finish={(run) => ({
        headline: <Headline title="Session complete">{coach(run)}</Headline>,
        actions: <LinkButton to="dashboard" variant="secondary">Dashboard</LinkButton>,
      })}
    />
  )
}

/* ---------- Daily challenges ---------- */

export function DailyRun({ id }: { id: string }) {
  const s = useAppState()
  const def = DAILIES.find((d) => d.id === id)
  if (!def) return <Missing what="Daily challenge" />
  const today = dayKey(Date.now())
  const done = s.days[today]?.dailies.includes(id)
  const finish = (run: RunItem[]): Finish => {
    const out = actions.completeDaily(id, run.length)
    const left = DAILIES.length - (out.state.days[dayKey(Date.now())]?.dailies.length ?? 0)
    return {
      headline: (
        <Headline title={`${def.name} complete`} tone="good">
          {out.xp > 0 ? <><span className="text-[#9db9ff]">+{out.xp} XP</span> challenge bonus. </> : 'Already completed today, so no extra bonus this time. '}
          {out.allDone ? `All five daily challenges done — that includes the +${XP_DAILY_ALL} XP full-set bonus.` : left > 0 ? `${left} daily challenge${left > 1 ? 's' : ''} left today.` : ''} {coach(run)}
        </Headline>
      ),
      actions: <LinkButton to="daily">Daily overview</LinkButton>,
    }
  }
  return (
    <SetFlow
      title={def.name}
      kicker="Daily"
      back="daily"
      backLabel="Daily training"
      showDifficulty
      startLabel={done ? 'Play again' : 'Start challenge'}
      items={() => dailyItems(getState(), def, dayKey(Date.now()))}
      intro={
        <>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-brand"><CalendarCheck size={14} aria-hidden />Daily challenge</p>
          <h1 className="text-[2rem] font-semibold tracking-tight">{def.name}</h1>
          <p className="mt-2 max-w-xl leading-relaxed text-mut">{def.blurb}</p>
          <p className="mt-4 text-sm text-mut"><span className="tnum">{def.count}</span> exercises · <span className="tnum">+{XP_DAILY}</span> XP bonus on first completion today</p>
          {done && <div className="mt-5 max-w-xl"><Note>You have already completed this challenge today. You can replay it for practice; the bonus is paid once per day.</Note></div>}
        </>
      }
      finish={finish}
    />
  )
}
