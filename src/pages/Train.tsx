import { ArrowRight, Lock, RotateCcw } from 'lucide-react'
import { CAT, CATEGORIES } from '../engine/categories'
import { gensOf } from '../engine/generators'
import { accuracy, dueReviews, genAvailable, practiceDifficulty, trainingScore } from '../engine/progression'
import type { CategoryId } from '../engine/types'
import { useAppState } from '../store/store'
import { pct } from '../lib/format'
import { Link } from '../lib/router'
import { Bar, CAT_ICON, Card, LinkButton, PageHeader, Pill, SectionTitle } from '../components/ui'

export function Train() {
  const s = useAppState()
  const due = dueReviews(s).length
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Training" title="Train a skill" lead="Free practice outside the journey. Difficulty is set separately for every skill and every exercise type, from your own results." />
      <Card className="mb-8 flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold">Adaptive session</h2>
          <p className="mt-1 text-sm leading-relaxed text-mut">Eight exercises picked for you: weighted towards your weakest skills, starting with the exercise types you recently got wrong.</p>
          {due > 0 && <p className="mt-3"><Pill tone="warn"><RotateCcw size={11} aria-hidden />{due} exercise type{due > 1 ? 's' : ''} due for review</Pill></p>}
        </div>
        <LinkButton to="session/adaptive">Start adaptive session<ArrowRight size={16} aria-hidden /></LinkButton>
      </Card>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CATEGORIES.map((c) => {
          const Icon = CAT_ICON[c.id], r = s.cat[c.id]
          const gens = gensOf(c.id), open = gens.filter((g) => genAvailable(s, g.id)).length
          return (
            <li key={c.id}>
              <Link to={`train/${c.id}`} className="card group flex h-full flex-col p-5 transition-colors hover:border-line2">
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-s3" style={{ color: c.color }}><Icon size={19} aria-hidden /></span>
                  <span className="tnum text-right text-2xl font-semibold leading-none">{trainingScore(s, c.id)}<span className="block pt-1 text-[0.65rem] font-normal uppercase tracking-wider text-dim">score</span></span>
                </div>
                <h2 className="mt-4 font-semibold">{c.name}</h2>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-mut">{c.blurb}</p>
                <Bar className="mt-4" value={trainingScore(s, c.id) / 100} color={c.color} label={`${c.name} score`} />
                <p className="tnum mt-3 flex justify-between text-xs text-mut"><span>{open} of {gens.length} types open</span><span>{r.done ? `${pct(accuracy(r.done, r.correct))} · ${r.done} done` : 'not trained yet'}</span></p>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function CategoryPage({ id }: { id: string }) {
  const s = useAppState()
  const c = CAT[id as CategoryId]
  if (!c) return <p className="py-16 text-center text-mut">Unknown skill. <Link to="train" className="text-brand underline">Back to training</Link></p>
  const Icon = CAT_ICON[c.id], r = s.cat[c.id]
  const gens = gensOf(c.id).slice().sort((a, b) => a.minLevel - b.minLevel)
  return (
    <div className="mx-auto max-w-4xl">
      <p className="mb-4 text-sm"><Link to="train" className="text-mut hover:text-fg">← All skills</Link></p>
      <PageHeader
        eyebrow="Skill"
        title={<span className="inline-flex items-center gap-3"><Icon size={26} style={{ color: c.color }} aria-hidden />{c.name}</span>}
        lead={c.blurb}
        action={<LinkButton to={`session/${c.id}`}>Focused session<ArrowRight size={16} aria-hidden /></LinkButton>}
      />
      <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Score', `${trainingScore(s, c.id)} / 100`], ['Accuracy', r.done ? pct(accuracy(r.done, r.correct)) : '—'], ['Exercises', String(r.done)], ['Correct in a row', String(r.streak)]].map(([k, v]) => (
          <div key={k} className="card p-4"><dt className="text-xs uppercase tracking-[0.12em] text-mut">{k}</dt><dd className="tnum mt-1.5 text-xl font-semibold">{v}</dd></div>
        ))}
      </dl>
      <SectionTitle hint="Each type has its own lesson and its own difficulty. Locked types open as you advance through the journey.">Exercise types</SectionTitle>
      <ul className="space-y-2">
        {gens.map((g) => {
          const open = genAvailable(s, g.id), rec = s.gen[g.id]
          return (
            <li key={g.id} className="card flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-2 font-medium">{g.name}{!open && <Lock size={13} className="text-dim" aria-hidden />}</h3>
                <p className="text-sm text-mut">{g.skill}</p>
              </div>
              {open ? (
                <>
                  <p className="tnum text-right text-xs leading-relaxed text-mut">difficulty {practiceDifficulty(s, g.id)}<br />{rec?.done ? `${pct(accuracy(rec.done, rec.correct))} of ${rec.done}` : 'not tried'}</p>
                  <LinkButton to={`practice/${g.id}`} variant="secondary" size="sm">Practise</LinkButton>
                </>
              ) : <p className="text-xs text-dim">Opens at journey level {g.minLevel}</p>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
