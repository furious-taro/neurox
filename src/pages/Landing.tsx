import { ArrowRight, BarChart3, GraduationCap, Infinity as InfinityIcon, Layers, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { CATEGORIES } from '../engine/categories'
import { GENERATORS } from '../engine/generators'
import { TIERS } from '../engine/levels'
import { fig } from '../engine/figures'
import { Link } from '../lib/router'
import { useAppState } from '../store/store'
import { CAT_ICON, LinkButton, Logo } from '../components/ui'
import { FigSvg } from '../components/VisualView'
import { RadarChart } from '../components/charts'

const PILLARS = [
  { icon: GraduationCap, title: 'It teaches', text: 'Every exercise type opens with a short lesson and a strategy. Every answer is followed by an explanation of why it is right.' },
  { icon: SlidersHorizontal, title: 'It adapts', text: 'Difficulty follows your accuracy and speed in each skill and each exercise type. Types you miss come back, slightly easier.' },
  { icon: InfinityIcon, title: 'It never repeats', text: 'Exercises are generated on the spot and checked by a solver, so there is nothing to memorise — only skills to build.' },
  { icon: ShieldCheck, title: 'It demands mastery', text: 'Levels open only when you clear the previous one. Each tier ends with an exam and a star gate that requires consistent results.' },
]

const DEMO = [
  fig({ shape: 'circle', color: 'amber', count: 1 }), fig({ shape: 'circle', color: 'amber', count: 2, fill: 'dotted' }), fig({ shape: 'circle', color: 'amber', count: 3, fill: 'outline' }),
  fig({ shape: 'diamond', color: 'rose', count: 2, fill: 'dotted' }), fig({ shape: 'diamond', color: 'rose', count: 3, fill: 'outline' }), fig({ shape: 'diamond', color: 'rose', count: 1 }),
  fig({ shape: 'hexagon', color: 'blue', count: 3, fill: 'outline' }), fig({ shape: 'hexagon', color: 'blue', count: 1 }), null,
]

export function Landing() {
  const s = useAppState()
  const returning = s.total.done > 0
  return (
    <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
      <header className="flex items-center justify-between py-6">
        <Logo />
        <nav className="flex items-center gap-1 text-sm" aria-label="Site">
          <Link to="about" className="rounded-lg px-3 py-2 text-mut hover:text-fg">Method</Link>
          <LinkButton to={returning ? 'dashboard' : 'level/1'} size="sm" variant="secondary">{returning ? 'Dashboard' : 'Start'}</LinkButton>
        </nav>
      </header>

      <section className="grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
        <div className="animate-rise">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line2 bg-s2 px-3 py-1 text-xs text-mut"><span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />Structured cognitive training · free · no account needed</p>
          <h1 className="text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[3.6rem]">Train how you think.<br /><span className="grad-text">Level by level.</span></h1>
          <p className="mt-6 max-w-xl text-[1.08rem] leading-relaxed text-mut">NEUROX is a 100-level training system for reasoning, memory, attention and problem-solving. It teaches each skill, tests it, explains your mistakes and raises the difficulty only when you are ready.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <LinkButton to={returning ? 'dashboard' : 'level/1'} size="lg">{returning ? 'Continue training' : 'Start level 1'}<ArrowRight size={18} aria-hidden /></LinkButton>
            <LinkButton to="journey" size="lg" variant="secondary">See the 100 levels</LinkButton>
          </div>
          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
            {[[String(GENERATORS.length), 'exercise types'], ['9', 'cognitive skills'], ['100', 'levels in 10 tiers'], ['∞', 'generated exercises']].map(([v, k]) => (
              <div key={k}><dt className="sr-only">{k}</dt><dd className="tnum text-2xl font-semibold tracking-tight">{v}</dd><dd className="text-sm text-mut">{k}</dd></div>
            ))}
          </dl>
        </div>

        <div className="relative animate-rise [animation-delay:120ms]" aria-hidden>
          <div className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(91_140_255/0.16),transparent)]" />
          <div className="card p-5 shadow-[0_40px_120px_-40px_rgb(91_140_255/0.35)]">
            <div className="mb-4 flex items-center justify-between text-xs text-mut"><span>Pattern Recognition · Matrix Reasoning</span><span className="tnum">Difficulty 34</span></div>
            <div className="mx-auto grid max-w-[17rem] grid-cols-3 gap-2 rounded-2xl border border-line bg-s2 p-3">
              {DEMO.map((f, i) => <div key={i} className={'flex aspect-square items-center justify-center rounded-xl ' + (f ? 'bg-s3/70' : 'border-2 border-dashed border-brand/60 bg-brand/5')}>{f ? <FigSvg fig={f} title={false} /> : <span className="text-2xl font-semibold text-[#8fb2ff]">?</span>}</div>)}
            </div>
            <div className="mt-4 rounded-xl border border-ok/30 bg-ok/[0.06] p-3.5 text-sm leading-relaxed"><span className="font-semibold text-ok">Explanation · </span><span className="text-fg/85">Shape and colour stay the same along each row. Count and fill each appear once per row and column — so the missing cell is two dotted blue hexagons.</span></div>
          </div>
        </div>
      </section>

      <section aria-labelledby="pillars" className="pb-20">
        <h2 id="pillars" className="text-2xl font-semibold tracking-tight">A training system, not a pile of brain games</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.title} className="card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line2 bg-s3 text-[#9db9ff]"><p.icon size={19} aria-hidden /></span>
              <h3 className="mt-4 font-semibold">{p.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-mut">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="skills" className="pb-20">
        <h2 id="skills" className="text-2xl font-semibold tracking-tight">Nine skills, trained separately and together</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const Icon = CAT_ICON[c.id]
            const count = GENERATORS.filter((g) => g.category === c.id).length
            return (
              <li key={c.id} className="card flex gap-4 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-s3" style={{ color: c.color }}><Icon size={19} aria-hidden /></span>
                <div><h3 className="font-semibold">{c.name}</h3><p className="mt-1 text-sm leading-relaxed text-mut">{c.blurb}</p><p className="tnum mt-2 text-xs text-dim">{count} exercise types</p></div>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="path" className="grid items-center gap-10 pb-20 lg:grid-cols-2">
        <div>
          <h2 id="path" className="text-2xl font-semibold tracking-tight">Ten tiers. One hundred levels. No shortcuts.</h2>
          <p className="mt-3 max-w-lg leading-relaxed text-mut">Each level is a set of exercises you must clear at 70% or better. Every tenth level is a mastery exam across all nine skills, and the next tier opens only with 24 of the tier's 30 stars.</p>
          <ol className="mt-6 grid grid-cols-2 gap-2 text-sm">
            {TIERS.map((t) => <li key={t.n} className="flex items-center gap-3 rounded-lg border border-line bg-s1 px-3 py-2"><span className="tnum w-12 text-xs text-dim">{t.from}–{t.to}</span><span className="font-medium">{t.name}</span></li>)}
          </ol>
        </div>
        <div className="card p-6">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium"><BarChart3 size={16} className="text-brand" aria-hidden />Training performance scores</div>
          <p className="mb-2 text-sm text-mut">Your dashboard charts each skill from your own results. This is an example profile.</p>
          <RadarChart axes={CATEGORIES.map((c, i) => ({ label: c.short, value: [62, 48, 55, 70, 41, 58, 52, 66, 37][i] }))} />
        </div>
      </section>

      <section className="pb-16">
        <div className="card flex flex-col items-start gap-5 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><Layers size={19} className="text-brand" aria-hidden />Begin with Foundation</h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-mut">No sign-up and no payment. Progress is saved in this browser, and you can export a backup code to continue on another device.</p>
          </div>
          <LinkButton to={returning ? 'dashboard' : 'level/1'} size="lg">{returning ? 'Continue training' : 'Start level 1'}<ArrowRight size={18} aria-hidden /></LinkButton>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-xs leading-relaxed text-dim">
        <p className="max-w-3xl">NEUROX is a training and self-assessment tool. Scores shown are training performance scores based on your results here; they are not IQ scores, and NEUROX is not a clinical or diagnostic test. Practice reliably improves performance on the skills you practise — we make no claim that it raises IQ.</p>
        <p className="mt-3"><Link to="about" className="underline underline-offset-4 hover:text-mut">Method and limitations</Link> · <Link to="settings" className="underline underline-offset-4 hover:text-mut">Accessibility and data</Link></p>
      </footer>
    </div>
  )
}
