import { Lock } from 'lucide-react'
import { ACHIEVEMENTS } from '../engine/achievements'
import { useAppState } from '../store/store'
import { cx, dateShort, num } from '../lib/format'
import { ACH_ICON, Bar, FallbackIcon, PageHeader } from '../components/ui'

const GROUPS = ['Milestones', 'Skills', 'Consistency', 'Journey', 'Assessment'] as const

export function Achievements() {
  const s = useAppState()
  const got = ACHIEVEMENTS.filter((a) => s.achievements[a.id]).length
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Achievements"
        title="Badges you have earned"
        lead="Every badge is tied to something you actually did: volume, accuracy, consistency or progress through the journey."
        action={<p className="tnum text-2xl font-semibold">{got}<span className="text-sm font-normal text-mut"> / {ACHIEVEMENTS.length}</span></p>}
      />
      {GROUPS.map((group) => {
        const list = ACHIEVEMENTS.filter((a) => a.group === group)
        if (!list.length) return null
        return (
          <section key={group} className="mb-10" aria-labelledby={`g-${group}`}>
            <h2 id={`g-${group}`} className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-mut">{group}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((a) => {
                const at = s.achievements[a.id]
                const [cur, target] = a.progress(s)
                const Icon = ACH_ICON[a.icon] ?? FallbackIcon
                return (
                  <li key={a.id} className={cx('card flex gap-4 p-4', !!at && 'border-brand/30')}>
                    <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', at ? 'bg-gradient-to-br from-brand to-brand2 text-white shadow-[0_0_20px_rgb(91_140_255/0.4)]' : 'bg-s3 text-dim')}>{at ? <Icon size={20} aria-hidden /> : <Lock size={17} aria-hidden />}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium">{a.name}</h3>
                      <p className="text-sm leading-snug text-mut">{a.desc}</p>
                      {at ? <p className="mt-2 text-xs text-ok">Unlocked {dateShort(at)}</p> : (
                        <div className="mt-2.5 flex items-center gap-3"><Bar value={cur / target} label={`${a.name} progress`} className="flex-1" /><span className="tnum text-xs text-dim">{num(cur)} / {num(target)}</span></div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
