import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Check, Lock, ShieldCheck } from 'lucide-react'
import { TIERS, levelSpec, type Tier } from '../engine/levels'
import { GEN_BY_ID } from '../engine/generators'
import { CLEAR_STARS, TIER_GATE_STARS, currentLevel, levelStars, lockReason, tierStars } from '../engine/progression'
import type { State } from '../store/state'
import { useAppState } from '../store/store'
import { cx, pct } from '../lib/format'
import { Link } from '../lib/router'
import { Bar, LinkButton, PageHeader, Pill, Stars } from '../components/ui'
import { lockText } from './LevelPage'

function useWide() {
  const q = '(min-width: 768px)'
  return useSyncExternalStore((cb) => { const m = window.matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }, () => window.matchMedia(q).matches)
}

/** Node positions in percent of the map box: one wave on wide screens, a two-row snake on narrow ones. */
function layout(wide: boolean): [number, number][] {
  return Array.from({ length: 10 }, (_, i) => {
    if (wide) return [5.5 + i * 9.9, 46 + 24 * Math.sin(i * 1.15 + 0.4)]
    const row = i < 5 ? 0 : 1, col = row === 0 ? i : 9 - i
    return [10 + col * 20, row === 0 ? 24 + (col % 2) * 8 : 72 - (col % 2) * 8]
  })
}
const curve = (a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0]
  if (Math.abs(dx) < 1) return `M${a[0]},${a[1]} C${a[0] + 12},${a[1] + 10} ${b[0] + 12},${b[1] - 10} ${b[0]},${b[1]}`
  return `M${a[0]},${a[1]} C${a[0] + dx / 2},${a[1]} ${b[0] - dx / 2},${b[1]} ${b[0]},${b[1]}`
}

function TierMap({ tier, s, current, wide, selected, onSelect }: { tier: Tier; s: State; current: number; wide: boolean; selected: number | null; onSelect: (l: number) => void }) {
  const pos = layout(wide)
  const id = `g${tier.n}`
  return (
    <div className="relative w-full" style={{ height: wide ? '10.5rem' : '13.5rem' }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor="#5b8cff" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient>
        </defs>
        {pos.slice(0, -1).map((p, i) => {
          const lvl = tier.from + i
          const lit = levelStars(s, lvl) >= CLEAR_STARS
          return (
            <g key={i}>
              {lit && <path d={curve(p, pos[i + 1])} fill="none" stroke="#5b8cff" strokeOpacity="0.35" strokeWidth="7" vectorEffect="non-scaling-stroke" style={{ filter: 'blur(4px)' }} />}
              <path d={curve(p, pos[i + 1])} fill="none" stroke={lit ? `url(#${id})` : '#ffffff1c'} strokeWidth={lit ? 2.5 : 1.5} strokeDasharray={lit ? undefined : '4 5'} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
            </g>
          )
        })}
      </svg>
      {pos.map(([x, y], i) => {
        const lvl = tier.from + i
        const stars = levelStars(s, lvl)
        const lock = lockReason(s, lvl)
        const played = !!s.levels[lvl]
        const done = stars >= CLEAR_STARS
        const isCurrent = lvl === current && !done
        const exam = lvl % 10 === 0
        const open = !lock || played
        const cls = cx(
          'tnum absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-sm font-semibold transition-transform duration-150 hover:scale-110',
          exam ? 'h-14 w-14' : 'h-11 w-11',
          done ? 'border-[#a9c2ff] bg-gradient-to-br from-[#5b8cff] to-[#7c5cf0] text-white shadow-[0_0_22px_rgb(91_140_255/0.6)]'
            : isCurrent ? 'animate-pulse-ring border-brand bg-s2 text-fg'
            : open ? 'border-brand/60 bg-s2 text-fg'
            : 'border-line2 bg-s2 text-dim',
          selected === lvl && 'ring-2 ring-fg ring-offset-2 ring-offset-bg',
        )
        const label = `Level ${lvl}${exam ? ', mastery exam' : ''}: ${done ? `cleared with ${stars} of 3 stars` : open ? (played ? `attempted, ${stars} of 3 stars` : 'open') : 'locked'}`
        return (
          <div key={lvl} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
            {open ? (
              <Link to={`level/${lvl}`} aria-label={label} aria-current={isCurrent ? 'step' : undefined} className={cls} onMouseEnter={() => onSelect(lvl)} onFocus={() => onSelect(lvl)}>{lvl}</Link>
            ) : (
              <button type="button" aria-label={label} className={cls} onClick={() => onSelect(lvl)} onMouseEnter={() => onSelect(lvl)} onFocus={() => onSelect(lvl)}>
                <Lock size={exam ? 16 : 13} aria-hidden />
              </button>
            )}
            {exam && <ShieldCheck size={14} aria-hidden className={cx('absolute -top-9 left-1/2 -translate-x-1/2', done ? 'text-[#a9c2ff]' : 'text-dim')} />}
            <div className={cx('absolute left-1/2 -translate-x-1/2', exam ? 'top-8' : 'top-6')}>
              {played ? <Stars n={stars} size={9} /> : !open && <span className="tnum text-[0.65rem] text-dim">{lvl}</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function LevelPanel({ level, s }: { level: number; s: State }) {
  const spec = levelSpec(level)
  const lock = lockReason(s, level)
  const rec = s.levels[level]
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-line bg-s2/60 px-4 py-3" aria-live="polite">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">Level {level}{spec.exam && <Pill tone="brand">Mastery exam</Pill>}{rec && <Stars n={rec.stars} size={13} />}{rec && <span className="tnum text-xs font-normal text-mut">best {pct(rec.best)}</span>}</p>
        <p className="mt-1 text-sm leading-relaxed text-mut">{lock && !rec ? lockText(lock) : `${spec.items.length} exercises: ${spec.items.map((i) => GEN_BY_ID[i.gen].name).join(', ')}.`}</p>
      </div>
      {(!lock || rec) && <LinkButton to={`level/${level}`} size="sm">{rec ? 'Replay' : 'Open'}</LinkButton>}
    </div>
  )
}

export function Journey() {
  const s = useAppState()
  const wide = useWide()
  const current = currentLevel(s)
  const [sel, setSel] = useState<number | null>(null)
  const curRef = useRef<HTMLElement>(null)
  useEffect(() => { if (current > 10) curRef.current?.scrollIntoView({ block: 'center' }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const totalStars = TIERS.reduce((a, t) => a + tierStars(s, t.n), 0)

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Level progression"
        title="The journey"
        lead={`One hundred levels in ten tiers. Clear a level with ${CLEAR_STARS} stars (70%) to open the next. Each tier ends with a mastery exam, and the next tier opens at ${TIER_GATE_STARS} of 30 stars.`}
        action={<div className="text-right"><p className="tnum text-2xl font-semibold">{totalStars}<span className="text-sm font-normal text-mut"> / 300 stars</span></p><p className="text-xs text-mut">Level {current} is your frontier</p></div>}
      />
      <div className="space-y-5">
        {TIERS.map((t) => {
          const stars = tierStars(s, t.n)
          const entered = !lockReason(s, t.from) || !!s.levels[t.from]
          const here = current >= t.from && current <= t.to
          const complete = levelStars(s, t.to) >= CLEAR_STARS
          const selHere = sel !== null && sel >= t.from && sel <= t.to ? sel : null
          return (
            <section key={t.n} ref={here ? curRef : undefined} aria-labelledby={`tier-${t.n}`} className={cx('card relative overflow-hidden p-5 sm:p-6', !entered && 'opacity-70')}>
              {here && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand to-transparent" />}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 max-w-xl">
                  <p className="tnum text-xs font-medium uppercase tracking-[0.14em] text-mut">Tier {t.n} · Levels {t.from}–{t.to}</p>
                  <h2 id={`tier-${t.n}`} className="mt-1 flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight">{t.name}{here && <Pill tone="brand">You are here</Pill>}{!entered && <Pill><Lock size={11} aria-hidden />Locked</Pill>}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-mut">{t.blurb}</p>
                </div>
                <div className="w-full sm:w-52">
                  <div className="mb-1.5 flex items-center justify-between text-xs"><span className="text-mut">Tier stars</span><span className="tnum font-medium">{stars} / 30</span></div>
                  <Bar value={stars / 30} label={`${t.name} stars`} />
                  {t.n < 10 && <p className={cx('mt-1.5 flex items-center gap-1 text-xs', complete && stars >= TIER_GATE_STARS ? 'text-ok' : 'text-dim')}>{complete && stars >= TIER_GATE_STARS ? <><Check size={12} aria-hidden />Mastery gate passed</> : `Gate to ${TIERS[t.n].name}: exam cleared + ${TIER_GATE_STARS} stars`}</p>}
                </div>
              </div>
              <TierMap tier={t} s={s} current={current} wide={wide} selected={selHere} onSelect={setSel} />
              {selHere !== null ? <LevelPanel level={selHere} s={s} /> : here && <LevelPanel level={current} s={s} />}
            </section>
          )
        })}
      </div>
    </div>
  )
}
