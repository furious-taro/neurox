import { useEffect, useState, type ReactNode } from 'react'
import { Award, CalendarCheck, ClipboardCheck, Dumbbell, Flame, Info, LayoutDashboard, Map as MapIcon, Settings as SettingsIcon, type LucideIcon } from 'lucide-react'
import { Link, navigate, useRoute } from './lib/router'
import { GEN_BY_ID } from './engine/generators'
import { SessionRunner } from './components/SessionRunner'
import { takeUnlocks, useAppState } from './store/store'
import type { Achievement } from './engine/achievements'
import { currentLevel, effectiveStreak } from './engine/progression'
import { tierOfLevel } from './engine/levels'
import { cx, num } from './lib/format'
import { ACH_ICON, FallbackIcon, Logo } from './components/ui'
import { Landing } from './pages/Landing'
import { Dashboard } from './pages/Dashboard'
import { Journey } from './pages/Journey'
import { LevelPage } from './pages/LevelPage'
import { CategoryPage, Train } from './pages/Train'
import { AdaptiveSession, CategorySession, DailyRun, PracticePage } from './pages/Sessions'
import { Daily } from './pages/Daily'
import { AssessmentPage, Assessments } from './pages/Assessments'
import { Achievements } from './pages/Achievements'
import { Settings } from './pages/Settings'
import { About } from './pages/About'

const NAV: { to: string; label: string; icon: LucideIcon; match: string[] }[] = [
  { to: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, match: ['dashboard', ''] },
  { to: 'journey', label: 'Journey', icon: MapIcon, match: ['journey', 'level'] },
  { to: 'train', label: 'Training', icon: Dumbbell, match: ['train', 'practice', 'session'] },
  { to: 'daily', label: 'Daily', icon: CalendarCheck, match: ['daily'] },
  { to: 'assess', label: 'Assessments', icon: ClipboardCheck, match: ['assess'] },
  { to: 'achievements', label: 'Achievements', icon: Award, match: ['achievements'] },
]
const NAV2 = [
  { to: 'settings', label: 'Settings', icon: SettingsIcon, match: ['settings'] },
  { to: 'about', label: 'Method', icon: Info, match: ['about'] },
]

function Shell({ route, children }: { route: string[]; children: ReactNode }) {
  const s = useAppState()
  const level = currentLevel(s)
  const streak = effectiveStreak(s, Date.now())
  const head = route[0] ?? ''
  const item = (n: (typeof NAV)[number], compact = false) => {
    const active = n.match.includes(head)
    return (
      <Link key={n.to} to={n.to} aria-current={active ? 'page' : undefined} className={cx('group flex items-center gap-3 rounded-lg text-sm transition-colors', compact ? 'flex-1 flex-col gap-1 px-1 py-2 text-[0.68rem]' : 'px-3 py-2', active ? (compact ? 'text-fg' : 'bg-s3 text-fg') : 'text-mut hover:text-fg', !compact && !active && 'hover:bg-s2')}>
        <n.icon size={compact ? 20 : 17} aria-hidden className={active ? 'text-brand' : ''} />
        {n.label}
      </Link>
    )
  }
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[90rem]">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line px-4 py-6 lg:flex">
        <Link to="" className="mb-8 px-2" aria-label="NEUROX home"><Logo /></Link>
        <nav aria-label="Main" className="flex flex-col gap-1">{NAV.map((n) => item(n))}</nav>
        <div className="mt-auto">
          <div className="card mb-4 p-4">
            <p className="text-xs uppercase tracking-[0.12em] text-mut">Level {level} · {tierOfLevel(level).name}</p>
            <p className="tnum mt-1.5 text-lg font-semibold">{num(s.xp)} <span className="text-sm font-normal text-mut">XP</span></p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-mut"><Flame size={13} className={streak ? 'text-warn' : 'text-dim'} aria-hidden />{streak ? `${streak}-day streak` : 'No active streak'}</p>
          </div>
          <nav aria-label="Secondary" className="flex flex-col gap-1">{NAV2.map((n) => item(n))}</nav>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur lg:hidden">
          <Link to="" aria-label="NEUROX home"><Logo size={20} /></Link>
          <div className="flex items-center gap-1">
            <span className="tnum mr-2 flex items-center gap-1 text-xs text-mut"><Flame size={14} className={streak ? 'text-warn' : 'text-dim'} aria-hidden />{streak}<span className="sr-only">-day streak</span></span>
            {[{ to: 'achievements', label: 'Achievements', icon: Award }, ...NAV2].map((n) => (
              <Link key={n.to} to={n.to} aria-label={n.label} className={cx('flex h-9 w-9 items-center justify-center rounded-lg hover:bg-s3', head === n.to ? 'text-fg' : 'text-mut')}><n.icon size={18} aria-hidden /></Link>
            ))}
          </div>
        </header>
        <main id="main" className="w-full flex-1 px-4 pb-28 pt-8 sm:px-8 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-s1/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          {NAV.slice(0, 5).map((n) => item({ ...n, label: n.label === 'Assessments' ? 'Assess' : n.label }, true))}
        </nav>
      </div>
    </div>
  )
}

function Toasts() {
  const s = useAppState()
  const [list, setList] = useState<Achievement[]>([])
  useEffect(() => {
    const fresh = takeUnlocks()
    if (!fresh.length) return
    setList((l) => [...l, ...fresh])
    const t = setTimeout(() => setList((l) => l.filter((a) => !fresh.includes(a))), 6500)
    return () => clearTimeout(t)
  }, [s.achievements])
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
      {list.map((a) => {
        const Icon = ACH_ICON[a.icon] ?? FallbackIcon
        return (
          <div key={a.id} className="pointer-events-auto flex animate-pop items-center gap-3 rounded-xl border border-brand/40 bg-s3 px-4 py-3 shadow-2xl">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand2 text-white"><Icon size={18} aria-hidden /></span>
            <span>
              <span className="block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-[#9db9ff]">Achievement unlocked</span>
              <span className="block text-sm font-semibold">{a.name}</span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

function Page({ route }: { route: string[] }): { node: ReactNode; shell: boolean } {
  const [a, b] = route
  const s = useAppState()
  const isNew = s.total.done === 0
  switch (a) {
    case undefined: return isNew ? { node: <Landing />, shell: false } : { node: <Dashboard />, shell: true }
    case 'welcome': return { node: <Landing />, shell: false }
    case 'dashboard': return { node: <Dashboard />, shell: true }
    case 'journey': return { node: <Journey />, shell: true }
    case 'level': return { node: <LevelPage key={b} level={Number(b)} />, shell: false }
    case 'train': return b ? { node: <CategoryPage key={b} id={b} />, shell: true } : { node: <Train />, shell: true }
    case 'practice': return { node: <PracticePage key={b} gen={b} />, shell: false }
    case 'session': return { node: b === 'adaptive' ? <AdaptiveSession /> : <CategorySession key={b} id={b} />, shell: false }
    case 'daily': return b ? { node: <DailyRun key={b} id={b} />, shell: false } : { node: <Daily />, shell: true }
    case 'assess': return b ? { node: <AssessmentPage key={b} id={b} />, shell: false } : { node: <Assessments />, shell: true }
    case 'achievements': return { node: <Achievements />, shell: true }
    case 'settings': return { node: <Settings />, shell: true }
    case 'about': return { node: <About />, shell: true }
    // Unlinked QA route: any exercise type at any difficulty, e.g. #/lab/matrix/60
    case 'lab': return GEN_BY_ID[b] ? { node: <SessionRunner key={route.join('/')} title={`Lab · ${b}`} items={[{ gen: b, d: Number(route[2]) || 20 }]} seed={Number(route[3]) || 1} onComplete={() => navigate('train')} onExit={() => navigate('train')} />, shell: false } : { node: <NotFound />, shell: true }
    default: return { node: <NotFound />, shell: true }
  }
}

function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-mut">That address does not exist.</p>
      <Link to="" className="mt-6 inline-block text-brand underline underline-offset-4">Back to start</Link>
    </div>
  )
}

export function App() {
  const route = useRoute()
  const s = useAppState()
  useEffect(() => {
    document.documentElement.dataset.text = String(s.settings.textSize)
    document.documentElement.dataset.motion = s.settings.motion
  }, [s.settings.textSize, s.settings.motion])
  const { node, shell } = Page({ route })
  return (
    <>
      <a href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.setAttribute('tabindex', '-1'); m?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <Toasts />
      {shell ? <Shell route={route}>{node}</Shell> : <div id="main">{node}</div>}
    </>
  )
}
