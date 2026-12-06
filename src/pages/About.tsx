import type { ReactNode } from 'react'
import { CATEGORIES } from '../engine/categories'
import { GENERATORS } from '../engine/generators'
import { CLEAR_STARS, TIER_GATE_STARS } from '../engine/progression'
import { Link } from '../lib/router'
import { Card, LinkButton, PageHeader } from '../components/ui'

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card as="section" className="p-5 sm:p-7">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 text-[0.95rem] leading-relaxed text-fg/85">{children}</div>
    </Card>
  )
}

export function About() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Method" title="How NEUROX works" lead="What the system does, how scores are calculated, and what it does not claim." />
      <div className="space-y-5">
        <Block title="Teach, test, explain, raise">
          <p>NEUROX is built as a training loop rather than a collection of games. Each of the {GENERATORS.length} exercise types follows the same cycle:</p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li><strong className="text-fg">Teach.</strong> The first time a type appears you get a short lesson: what the task is and a strategy that works.</li>
            <li><strong className="text-fg">Test.</strong> You solve a freshly generated exercise at a difficulty matched to you.</li>
            <li><strong className="text-fg">Explain.</strong> Right or wrong, you see why the answer is what it is. After a mistake the strategy is repeated.</li>
            <li><strong className="text-fg">Raise.</strong> Consistent success raises the difficulty; a mistake lowers it slightly and schedules the type to return a few exercises later.</li>
          </ol>
        </Block>

        <Block title="Exercises are generated, and checked">
          <p>Almost every exercise is produced by a generator at the moment you need it, so there is no fixed list of answers to memorise. Generators validate their own output: logic puzzles are solved by exhaustive search to confirm exactly one answer, matrix and sequence items are rejected if a distractor would also fit, cube nets are folded in software, and rotation tasks are checked against every possible turn.</p>
          <p>Verbal and lateral-thinking tasks draw on written word banks and puzzles instead, because those cannot be generated reliably. They are recombined and reshuffled, and recently seen items are avoided.</p>
        </Block>

        <Block title="Progression and mastery">
          <p>The journey has 100 levels in ten tiers. A level is a set of six to ten exercises; the mix of exercise types is fixed per level, and the exercises are new on every attempt.</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Stars: one at 50% correct, two at 70%, three at 85%.</li>
            <li>{CLEAR_STARS} stars clear a level and open the next. Nothing opens by clicking through.</li>
            <li>Every tenth level is a mastery exam covering all nine skills.</li>
            <li>To enter the next tier you also need {TIER_GATE_STARS} of the tier's 30 stars, so a string of bare passes is not enough.</li>
          </ul>
        </Block>

        <Block title="Adaptive difficulty">
          <p>For each of the nine skills NEUROX keeps an estimate on a 1–100 scale. It moves up when you solve exercises at or above it — faster after several in a row, or when you answer quickly — and down when you miss exercises at or below it. On top of that, every exercise type has its own small offset, so a type you find hard is served a little easier than the rest of its skill.</p>
          <p>Free practice, daily challenges and adaptive sessions use these estimates. Journey levels use the level number, nudged slightly by your offset for each type.</p>
        </Block>

        <Block title="What the scores mean">
          <p>The numbers on your dashboard are <strong className="text-fg">training performance scores</strong>. They summarise how you perform on NEUROX exercises and are useful for one thing: comparing yourself with your earlier self.</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>They are not IQ scores. NEUROX has not been normed against a population.</li>
            <li>The assessments are informal. They are not clinical tests and cannot diagnose anything.</li>
            <li>Practice reliably improves the skills you practise. Whether such gains transfer to general intelligence is debated in the research, and NEUROX does not claim to raise IQ by any amount.</li>
          </ul>
        </Block>

        <Block title="The nine skills">
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {CATEGORIES.map((c) => <li key={c.id}><Link to={`train/${c.id}`} className="font-medium text-fg hover:underline">{c.name}</Link><span className="block text-sm text-mut">{GENERATORS.filter((g) => g.category === c.id).map((g) => g.name).join(', ')}</span></li>)}
          </ul>
        </Block>

        <Block title="Privacy and access">
          <p>No account, no payment, no tracking. Progress is stored in your browser only; you can export it as a backup and import it on another device from <Link to="settings" className="text-brand underline underline-offset-4">Settings</Link>, where you can also change text size and motion.</p>
        </Block>

        <div className="flex flex-wrap gap-3 pt-2">
          <LinkButton to="journey">Open the journey</LinkButton>
          <LinkButton to="welcome" variant="secondary">Introduction page</LinkButton>
        </div>
      </div>
    </div>
  )
}
