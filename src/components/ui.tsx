import type { ButtonHTMLAttributes, ReactNode } from 'react'
import {
  Activity, Award, BookOpen, Box, Brain, Calendar, Crown, Eye, Flag, Flame, Gauge, Grid3x3, Lightbulb, Lock, Radar, Shapes, Shuffle, Sigma, Sparkles, Star, Target, Timer, TrendingUp, Trophy, Workflow, Zap,
  type LucideIcon,
} from 'lucide-react'
import { cx } from '../lib/format'
import { Link } from '../lib/router'
import type { CategoryId } from '../engine/types'

export const CAT_ICON: Record<CategoryId, LucideIcon> = {
  pattern: Shapes, memory: Brain, logic: Workflow, math: Sigma, spatial: Box, speed: Timer, attention: Eye, verbal: BookOpen, lateral: Lightbulb,
}
export const ACH_ICON: Record<string, LucideIcon> = {
  spark: Sparkles, target: Target, trophy: Trophy, bolt: Zap, grid: Grid3x3, brain: Brain, logic: Workflow, sigma: Sigma, cube: Box, eye: Eye, book: BookOpen, shuffle: Shuffle, radar: Radar, flame: Flame, calendar: Calendar, star: Star, crown: Crown, flag: Flag, gauge: Gauge, trend: TrendingUp,
}
export const FallbackIcon = Award
export { Activity, Lock }

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
const VARIANT: Record<Variant, string> = {
  primary: 'bg-gradient-to-b from-[#6a97ff] to-[#4b78f0] text-white shadow-[0_1px_0_0_rgb(255_255_255/0.25)_inset,0_8px_24px_-8px_rgb(91_140_255/0.6)] hover:brightness-110 disabled:opacity-40 disabled:shadow-none disabled:hover:brightness-100',
  secondary: 'bg-s3 text-fg border border-line2 hover:bg-s4 disabled:opacity-40',
  ghost: 'text-mut hover:text-fg hover:bg-s3 disabled:opacity-40',
  danger: 'bg-bad/15 text-[#ff8fa9] border border-bad/40 hover:bg-bad/25',
}
const SIZE = { sm: 'h-9 px-3 text-sm rounded-lg', md: 'h-11 px-5 text-[0.95rem] rounded-xl', lg: 'h-13 px-7 text-base rounded-xl' }
const btn = (variant: Variant, size: keyof typeof SIZE, className?: string) =>
  cx('inline-flex items-center justify-center gap-2 font-medium transition-[background,filter,color] duration-150 select-none whitespace-nowrap', VARIANT[variant], SIZE[size], className)

export function Button({ variant = 'primary', size = 'md', className, ...rest }: { variant?: Variant; size?: keyof typeof SIZE } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={btn(variant, size, className)} {...rest} />
}
export function LinkButton({ to, variant = 'primary', size = 'md', className, children }: { to: string; variant?: Variant; size?: keyof typeof SIZE; className?: string; children: ReactNode }) {
  return <Link to={to} className={btn(variant, size, className)}>{children}</Link>
}

export function Card({ className, children, as: Tag = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' }) {
  return <Tag className={cx('card', className)}>{children}</Tag>
}

export function SectionTitle({ children, hint, action }: { children: ReactNode; hint?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-[1.05rem] font-semibold tracking-tight text-fg">{children}</h2>
        {hint && <p className="mt-0.5 text-sm text-mut">{hint}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ eyebrow, title, lead, action }: { eyebrow?: string; title: ReactNode; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-brand">{eyebrow}</p>}
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-[2rem]">{title}</h1>
        {lead && <p className="mt-2 text-[0.95rem] leading-relaxed text-mut">{lead}</p>}
      </div>
      {action}
    </header>
  )
}

export function Bar({ value, color, label, className }: { value: number; color?: string; label: string; className?: string }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} className={cx('h-1.5 overflow-hidden rounded-full bg-s4', className)}>
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${v * 100}%`, background: color ?? 'linear-gradient(90deg,#5b8cff,#8b5cf6)' }} />
    </div>
  )
}

export function Stars({ n, size = 16, max = 3 }: { n: number; size?: number; max?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${n} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <Star key={i} width={size} height={size} strokeWidth={1.6} className={i < n ? 'fill-warn text-warn' : 'text-s4'} aria-hidden />
      ))}
    </span>
  )
}

export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'ok' | 'bad' | 'warn' }) {
  const tones = { neutral: 'bg-s3 text-mut border-line', brand: 'bg-brand/12 text-[#9db9ff] border-brand/30', ok: 'bg-ok/12 text-ok border-ok/30', bad: 'bg-bad/12 text-[#ff8fa9] border-bad/30', warn: 'bg-warn/12 text-warn border-warn/30' }
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>
}

export function Stat({ label, value, sub, icon: Icon }: { label: string; value: ReactNode; sub?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between text-mut">
        <span className="text-xs font-medium uppercase tracking-[0.12em]">{label}</span>
        {Icon && <Icon size={16} aria-hidden className="text-dim" />}
      </div>
      <div className="tnum mt-2 text-[1.7rem] font-semibold leading-none tracking-tight">{value}</div>
      {sub && <div className="mt-2 text-xs text-mut">{sub}</div>}
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line2 px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-mut">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-line bg-s2/60 px-4 py-3 text-[0.82rem] leading-relaxed text-mut">{children}</p>
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6a97ff" />
            <stop offset="1" stopColor="#9a6bff" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="#10131a" stroke="#ffffff22" />
        <path d="M9 22V10l14 12V10" fill="none" stroke="url(#lg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="9" cy="10" r="2" fill="#6a97ff" />
        <circle cx="23" cy="22" r="2" fill="#9a6bff" />
      </svg>
      <span className="text-[1.02rem] font-semibold tracking-[0.14em]">NEUROX</span>
    </span>
  )
}
