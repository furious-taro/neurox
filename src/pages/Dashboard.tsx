import { useState } from 'react'
import { ArrowRight, CheckCircle2, Crosshair, Flame, Hash, Sparkles, Target, Timer, TrendingUp, Trophy } from 'lucide-react'
import { CAT, CATEGORIES } from '../engine/categories'
import { GEN_BY_ID } from '../engine/generators'
import { MAX_LEVEL, tierOfLevel } from '../engine/levels'
import { ASSESSMENTS } from '../engine/assessments'
import { DAILIES } from '../engine/daily'
import { accuracy, currentLevel, effectiveStreak, lastDays, levelStars, lockReason, strengthsAndWeaknesses, tierStars, trainingScore, weakestGens} from '../engine/progression'
import { dayKey } from '../store/state'
import { useAppState } from '../store/store'
import { ago, cx, duration, num, pct, secs } from '../lib/format'
import { Link } from '../lib/router'
import { Bar, CAT_ICON, Card, Empty, LinkButton, Note, PageHeader, SectionTitle, Stat } from '../components/ui'
import { BarChart, Gauge, RadarChart, Ring } from '../components/charts'
import { Mark } from '../components/exercises/shared'
import { lockText } from './LevelPage'

type Metric = 'done' | 'acc' | 'xp'
const METRICS: { id: Metric; label: string }[] = [{ id: 'done', label: 'Exercises' }, { id: 'acc', label: 'Accuracy' }, { id: 'xp', label: 'XP' }]

function Seg<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-line bg-s2 p-0.5">
      {options.map((o) => <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={cx('rounded-md px-2.5 py-1 text-xs font-medium transition-colors', value === o.id ? 'bg-s4 text-fg' : 'text-mut hover:text-fg')}>{o.label}</button>)}
    </div>
  )
}

export function recordLabel(key: string, value: number): { name: string; value: string } | null {
  const [id, kind] = key.split(':')
  const g = GEN_BY_ID[id]
  if (!g) return null
  if (kind === 'rt') return { name: g.name, value: `${secs(value)} average response` }
  if (id === 'fluency') return { name: g.name, value: `${value} ideas in one round` }
  const unit: Record<string, string> = { 'digit-span': 'digits', 'reverse-span': 'digits reversed', 'spatial-span': 'steps', 'pattern-memory': 'squares', 'word-recall': 'words', 'object-location': 'objects', 'running-total': 'operations' }
  return { name: g.name, value: `${value} ${unit[id] ?? 'items'}` }
}

export function Dashboard() {
  const s = useAppState()
  const now = Date.now()
  const [metric, setMetric] = useState<Metric>('done')
  const [span, setSpan] = useState(14)
  const level = currentLevel(s)
  const tier = tierOfLevel(level)
  const streak = effectiveStreak(s, now)
  const today = s.days[dayKey(now)]
  const goal = s.settings.dailyGoal
  const overall = Math.round(CATEGORIES.reduce((a, c) => a + trainingScore(s, c.id), 0) / CATEGORIES.length)
  const { strengths, weaknesses, untried } = strengthsAndWeaknesses(s)
  const weakGens = weakestGens(s, 4).filter((g) => g.acc < 0.75)
  const days = lastDays(s, span, now)
  const cleared = levelStars(s, level) >= 2
  const nextLock = level < MAX_LEVEL ? lockReason(s, level + 1) : null
  const gate = cleared && nextLock?.kind === 'gate' ? nextLock : null
  const records = Object.entries(s.records).map(([k, v]) => recordLabel(k, v)).filter(Boolean) as { name: string; value: string }[]
  const bestDay = Object.entries(s.days).sort((a, b) => b[1].xp - a[1].xp)[0]
  const fresh = s.total.done === 0

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow={`Tier ${tier.n} · ${tier.name}`}
        title={s.name ? `Welcome back, ${s.name}` : 'Your training dashboard'}
        lead={fresh ? 'Nothing recorded yet. Complete your first level and this page fills with your own data.' : 'Everything here is calculated from your own results in NEUROX.'}
        action={gate ? <LinkButton to="journey">Raise your stars<ArrowRight size={16} aria-hidden /></LinkButton> : <LinkButton to={`level/${level}`}>{cleared ? `Replay level ${level}` : fresh ? 'Start level 1' : `Continue level ${level}`}<ArrowRight size={16} aria-hidden /></LinkButton>}
      />
      {gate && <div className="mb-6"><Note>{lockText(gate)}</Note></div>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Stat label="Level" value={level} sub={`${tier.name} · ${tierStars(s, tier.n)}/30 stars`} icon={TrendingUp} />
        <Stat label="XP" value={num(s.xp)} sub={today ? `+${num(today.xp)} today` : 'none today yet'} icon={Sparkles} />
        <Stat label="Streak" value={<>{streak}<span className="ml-1 text-base font-normal text-mut">days</span></>} sub={`best ${s.streak.best}`} icon={Flame} />
        <Stat label="Exercises" value={num(s.total.done)} sub={`${duration(s.total.timeMs)} on task`} icon={Hash} />
        <Stat label="Accuracy" value={s.total.done ? pct(accuracy(s.total.done, s.total.correct)) : '—'} sub={`${num(s.total.correct)} correct`} icon={Crosshair} />
        <Stat label="Avg. time" value={s.total.done ? secs(s.total.timeMs / s.total.done) : '—'} sub="per exercise" icon={Timer} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <SectionTitle hint="Adaptive estimate per skill, 0–100. It rises when you succeed at harder exercises.">Training performance scores</SectionTitle>
          <div className="grid items-center gap-4 md:grid-cols-[1fr_15rem]">
            <RadarChart axes={CATEGORIES.map((c) => ({ label: c.short, value: trainingScore(s, c.id), note: s.cat[c.id].done ? `${pct(accuracy(s.cat[c.id].done, s.cat[c.id].correct))} accuracy` : 'not trained yet' }))} />
            <div>
              <Gauge value={overall} label="Overall training performance score" sub="overall score" />
              <p className="mt-3 text-center text-xs leading-relaxed text-dim">Average of the nine skill scores. A training performance score — not an IQ score.</p>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <SectionTitle hint={`Goal: ${goal} exercises a day keeps your streak.`}>Today</SectionTitle>
          <div className="flex items-center gap-5">
            <Ring value={(today?.done ?? 0) / goal} label="Daily goal">
              <span className="tnum text-xl font-semibold leading-none">{today?.done ?? 0}</span>
              <span className="tnum text-[0.7rem] text-mut">of {goal}</span>
            </Ring>
            <div className="text-sm leading-relaxed text-mut">{today?.goalMet ? <span className="flex items-center gap-1.5 text-ok"><CheckCircle2 size={15} aria-hidden />Daily goal met</span> : `${Math.max(0, goal - (today?.done ?? 0))} more to reach today's goal.`}<br />{today?.done ? `${pct(accuracy(today.done, today.correct))} accuracy today` : 'No exercises yet today.'}</div>
          </div>
          <ul className="mt-5 space-y-1.5">
            {DAILIES.map((d) => {
              const done = today?.dailies.includes(d.id)
              return (
                <li key={d.id}><Link to={`daily/${d.id}`} className="flex items-center gap-3 rounded-lg border border-line bg-s2/60 px-3 py-2 text-sm hover:bg-s3">
                  <span className={cx('flex h-5 w-5 items-center justify-center rounded-full border', done ? 'border-ok bg-ok text-[#04130d]' : 'border-line2')}>{done && <CheckCircle2 size={14} aria-hidden />}</span>
                  <span className="flex-1">{d.name.replace('Daily ', '')}</span>
                  <span className="text-xs text-dim">{done ? 'done' : `${d.count} exercises`}</span>
                </Link></li>
              )
            })}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <SectionTitle action={<div className="flex flex-wrap gap-2"><Seg label="Measure" value={metric} onChange={setMetric} options={METRICS} /><Seg label="Period" value={span} onChange={setSpan} options={[{ id: 7, label: '7 d' }, { id: 14, label: '14 d' }, { id: 30, label: '30 d' }]} /></div>}>Activity</SectionTitle>
          {fresh ? <Empty title="No activity yet">Your daily exercise count, accuracy and XP will be charted here.</Empty> : (
            <BarChart
              unit={metric === 'done' ? 'exercises' : metric === 'acc' ? 'accuracy' : 'XP'}
              goal={metric === 'done' ? goal : undefined}
              yMax={metric === 'acc' ? 100 : undefined}
              format={(v) => (metric === 'acc' ? `${Math.round(v)}%` : String(Math.round(v)))}
              data={days.map((d) => ({ label: d.label, value: metric === 'done' ? d.done : metric === 'xp' ? d.xp : d.done ? (100 * d.correct) / d.done : null }))}
            />
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle hint="Chosen from your results.">Areas to improve</SectionTitle>
          {weaknesses.length === 0 && weakGens.length === 0 ? (
            <p className="text-sm leading-relaxed text-mut">{untried.length ? `Train at least three exercises in each skill to see your strengths and weaknesses. Not yet covered: ${untried.map((c) => CAT[c].short).join(', ')}.` : 'No clear weak spots right now — your skills are close together.'}</p>
          ) : (
            <ul className="space-y-2">
              {weaknesses.map((c) => {
                const Icon = CAT_ICON[c]
                return <li key={c}><Link to={`session/${c}`} className="flex items-center gap-3 rounded-lg border border-line bg-s2/60 px-3 py-2.5 hover:bg-s3"><Icon size={16} style={{ color: CAT[c].color }} aria-hidden /><span className="flex-1 text-sm font-medium">{CAT[c].name}</span><span className="tnum text-xs text-mut">score {trainingScore(s, c)}</span><ArrowRight size={14} className="text-dim" aria-hidden /></Link></li>
              })}
              {weakGens.map((g) => <li key={g.id}><Link to={`practice/${g.id}`} className="flex items-center gap-3 rounded-lg border border-line bg-s2/60 px-3 py-2.5 hover:bg-s3"><Target size={16} className="text-warn" aria-hidden /><span className="flex-1 text-sm font-medium">{GEN_BY_ID[g.id].name}</span><span className="tnum text-xs text-mut">{pct(g.acc)} of {g.done}</span><ArrowRight size={14} className="text-dim" aria-hidden /></Link></li>)}
            </ul>
          )}
          {strengths.length > 0 && <p className="mt-4 text-sm text-mut"><span className="text-fg">Strongest: </span>{strengths.map((c) => `${CAT[c].short} (${trainingScore(s, c)})`).join(', ')}</p>}
          <div className="mt-4"><LinkButton to="session/adaptive" variant="secondary" size="sm">Adaptive session<ArrowRight size={14} aria-hidden /></LinkButton></div>
        </Card>
      </div>

      <Card className="mt-6 p-5 sm:p-6">
        <SectionTitle hint="Score, accuracy and volume for each of the nine skills.">Progress by skill</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-mut"><th scope="col" className="pb-2 font-medium">Skill</th><th scope="col" className="w-[36%] pb-2 font-medium">Score</th><th scope="col" className="pb-2 text-right font-medium">Accuracy</th><th scope="col" className="pb-2 text-right font-medium">Avg. time</th><th scope="col" className="pb-2 text-right font-medium">Exercises</th></tr></thead>
            <tbody>
              {CATEGORIES.map((c) => {
                const r = s.cat[c.id], Icon = CAT_ICON[c.id]
                return (
                  <tr key={c.id} className="border-t border-line">
                    <th scope="row" className="py-2.5 pr-3 text-left font-medium"><Link to={`train/${c.id}`} className="inline-flex items-center gap-2.5 hover:underline"><Icon size={15} style={{ color: c.color }} aria-hidden />{c.name}</Link></th>
                    <td className="py-2.5 pr-4"><div className="flex items-center gap-3"><Bar value={trainingScore(s, c.id) / 100} label={`${c.name} score`} className="flex-1" /><span className="tnum w-7 text-right">{trainingScore(s, c.id)}</span></div></td>
                    <td className="tnum py-2.5 text-right text-mut">{r.done ? pct(accuracy(r.done, r.correct)) : '—'}</td>
                    <td className="tnum py-2.5 text-right text-mut">{r.done ? secs(r.timeMs / r.done) : '—'}</td>
                    <td className="tnum py-2.5 text-right text-mut">{r.done}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <SectionTitle>Recent history</SectionTitle>
          {s.log.length === 0 ? <Empty title="No exercises yet" action={<LinkButton to="level/1" size="sm">Start level 1</LinkButton>}>Each exercise you finish is listed here with its result.</Empty> : (
            <ul className="divide-y divide-line">
              {s.log.slice(-10).reverse().map((l, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
                  <Mark ok={l.ok} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{GEN_BY_ID[l.gen]?.name ?? l.gen}</span><span className="block text-xs text-mut">{CAT[l.cat].short} · difficulty {l.d}</span></span>
                  <span className="tnum text-xs text-mut">{secs(l.ms)}</span>
                  <span className="hidden w-24 text-right text-xs text-dim sm:block">{ago(l.at, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="p-5 sm:p-6">
            <SectionTitle>Personal records</SectionTitle>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-mut">Highest level open</dt><dd className="tnum font-medium">{level}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-mut">Longest streak</dt><dd className="tnum font-medium">{s.streak.best} days</dd></div>
              {bestDay && <div className="flex justify-between gap-3"><dt className="text-mut">Most XP in a day</dt><dd className="tnum font-medium">{num(bestDay[1].xp)}</dd></div>}
              {records.map((r) => <div key={r.name + r.value} className="flex justify-between gap-3"><dt className="flex items-center gap-1.5 text-mut"><Trophy size={13} className="text-warn" aria-hidden />{r.name}</dt><dd className="tnum text-right font-medium">{r.value}</dd></div>)}
            </dl>
            {records.length === 0 && <p className="mt-3 text-xs text-dim">Memory spans and response-time records appear as you set them.</p>}
          </Card>
          <Card className="p-5 sm:p-6">
            <SectionTitle action={<Link to="assess" className="text-sm text-brand hover:underline">All</Link>}>Assessments</SectionTitle>
            <ul className="space-y-2 text-sm">
              {ASSESSMENTS.map((a) => {
                const past = s.assessments.filter((x) => x.id === a.id)
                const lastA = past[past.length - 1]
                return <li key={a.id} className="flex justify-between gap-3"><span className="text-mut">{a.name}</span><span className="tnum font-medium">{lastA ? lastA.score : '—'}</span></li>
              })}
            </ul>
          </Card>
        </div>
      </div>

      <div className="mt-6"><Note>Scores on this page are training performance scores: summaries of how you have performed on NEUROX exercises. They are not IQ scores and not a clinical measurement.</Note></div>
    </div>
  )
}
