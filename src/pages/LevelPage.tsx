import { useMemo } from 'react'
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react'
import { MAX_LEVEL, TIERS, levelSpec } from '../engine/levels'
import { GEN_BY_ID } from '../engine/generators'
import { CAT } from '../engine/categories'
import { CLEAR_STARS, TIER_GATE_STARS, isUnlocked, journeyDifficulty, lockReason, tierStars, type LockReason } from '../engine/progression'
import { actions, getState, useAppState } from '../store/store'
import { pct } from '../lib/format'
import { CAT_ICON, LinkButton, Note, Pill, Stars } from '../components/ui'
import { Focus, SetFlow } from '../components/SetFlow'

export function lockText(r: LockReason): string {
  if (!r) return ''
  if (r.kind === 'previous') return `Clear level ${r.level} with at least ${CLEAR_STARS} stars to open this level.`
  const t = TIERS[r.tier - 1]
  return `Mastery gate: you have ${r.have} of the ${r.need} stars needed in ${t.name} (levels ${t.from}–${t.to}). Replay earlier levels to raise your stars.`
}

export function LevelPage({ level }: { level: number }) {
  const s = useAppState()
  const valid = Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL
  const spec = useMemo(() => (valid ? levelSpec(level) : null), [level, valid])
  if (!spec) return <Focus back="journey" backLabel="Journey"><h1 className="text-2xl font-semibold">That level does not exist.</h1></Focus>
  const lock = lockReason(s, level)
  if (lock && !s.levels[level]) {
    return (
      <Focus back="journey" backLabel="Journey">
        <div className="card flex flex-col items-start gap-4 p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-s3 text-mut"><Lock size={22} aria-hidden /></span>
          <h1 className="text-2xl font-semibold">Level {level} is locked</h1>
          <p className="max-w-lg leading-relaxed text-mut">{lockText(lock)} Progress in NEUROX is earned by performance — levels cannot be skipped.</p>
          <LinkButton to="journey" variant="secondary">Back to the journey</LinkButton>
        </div>
      </Focus>
    )
  }
  const rec = s.levels[level]
  const tier = spec.tier
  const need = Math.ceil(spec.items.length * 0.7)

  return (
    <SetFlow
      title={`Level ${level}`}
      kicker={tier.name}
      back="journey"
      backLabel="Journey"
      startLabel={rec ? 'Play again' : 'Start level'}
      showDifficulty
      items={() => spec.items.map((it) => ({ ...it, d: journeyDifficulty(getState(), it.gen, level) }))}
      intro={
        <>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-brand">Tier {tier.n} · {tier.name}</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[2rem] font-semibold tracking-tight">Level {level}</h1>
            {spec.exam && <Pill tone="brand"><ShieldCheck size={12} aria-hidden />Mastery exam</Pill>}
            {rec && <Stars n={rec.stars} size={20} />}
          </div>
          <p className="mt-2 max-w-xl leading-relaxed text-mut">{spec.exam ? `A longer exam of ${spec.items.length} exercises covering all nine skills. It closes the ${tier.name} tier.` : tier.blurb}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="card p-4"><p className="text-xs uppercase tracking-[0.12em] text-mut">Exercises</p><p className="tnum mt-1 text-xl font-semibold">{spec.items.length}</p></div>
            <div className="card p-4"><p className="text-xs uppercase tracking-[0.12em] text-mut">To clear</p><p className="tnum mt-1 text-xl font-semibold">{need} correct <span className="text-sm font-normal text-mut">(at least 70%)</span></p></div>
            <div className="card p-4"><p className="text-xs uppercase tracking-[0.12em] text-mut">Your best</p><p className="tnum mt-1 text-xl font-semibold">{rec ? pct(rec.best) : '—'}</p></div>
          </div>
          <h2 className="mb-3 mt-8 text-sm font-medium uppercase tracking-[0.12em] text-mut">What this level trains</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {spec.items.map((it) => {
              const g = GEN_BY_ID[it.gen], Icon = CAT_ICON[g.category]
              return (
                <li key={it.gen} className="flex items-center gap-3 rounded-xl border border-line bg-s1 px-3.5 py-2.5">
                  <Icon size={16} style={{ color: CAT[g.category].color }} aria-hidden />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{g.name}</span><span className="block truncate text-xs text-mut">{g.skill}</span></span>
                  {it.isNew && !s.gen[it.gen]?.seen && <Pill tone="brand">New</Pill>}
                </li>
              )
            })}
          </ul>
          <div className="mt-6"><Note>Stars: 1 at 50%, 2 at 70%, 3 at 85%. Two stars clear the level. Every attempt generates new exercises, so answers cannot be memorised.</Note></div>
        </>
      }
      finish={(run) => {
        const out = actions.completeLevel(level, run.map((r) => r.result))
        const next = level < MAX_LEVEL && isUnlocked(out.state, level + 1) ? level + 1 : null
        const gate = out.cleared && out.gate?.kind === 'gate' ? out.gate : null
        return {
          headline: (
            <div className="card p-6 text-center sm:p-8">
              <div className="flex justify-center"><Stars n={out.stars} size={40} /></div>
              <h1 className="mt-4 text-[1.7rem] font-semibold tracking-tight">{out.cleared ? `Level ${level} cleared` : `Level ${level} not cleared yet`}</h1>
              <p className="tnum mt-1 text-mut">{pct(out.pct)} correct{out.xp > 0 && <> · <span className="text-[#9db9ff]">+{out.xp} XP level bonus</span></>}</p>
              <p className="mx-auto mt-4 max-w-lg text-[0.95rem] leading-relaxed text-fg/90" aria-live="polite">
                {!out.cleared && `You need ${need} of ${spec.items.length} correct (at least 70%) to clear this level. The exercise types you missed will come back in your daily training, slightly easier, so you can rebuild them.`}
                {out.cleared && level === MAX_LEVEL && 'You have completed the final level of NEUROX. Exceptional work.'}
                {out.cleared && out.opened && `Level ${out.opened} is now open.`}
                {out.cleared && !out.opened && next && !gate && (out.improved ? 'New personal best for this level.' : 'Your earlier result for this level still stands.')}
                {gate && `${TIERS[gate.tier - 1].name} is complete, but the mastery gate needs ${gate.need} stars and you have ${gate.have}. Replay levels ${TIERS[gate.tier - 1].from}–${TIERS[gate.tier - 1].to} to earn ${gate.need - gate.have} more — the next tier opens only when your performance is consistent.`}
              </p>
              {out.cleared && level % 10 === 0 && !gate && level < MAX_LEVEL && <p className="mt-3 text-sm text-ok">Tier complete: {tierStars(out.state, tier.n)} / 30 stars (gate {TIER_GATE_STARS}).</p>}
            </div>
          ),
          actions: (
            <>
              {next && <LinkButton to={`level/${next}`}>Level {next}<ArrowRight size={16} aria-hidden /></LinkButton>}
              <LinkButton to="journey" variant={next ? 'secondary' : 'primary'}>Journey map</LinkButton>
            </>
          ),
        }
      }}
      again={'Retry level'}
    />
  )
}
