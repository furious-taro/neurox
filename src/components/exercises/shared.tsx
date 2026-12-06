import { useEffect, useRef, type ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import type { ExerciseResult } from '../../engine/types'
import { Button } from '../ui'
import { cx } from '../../lib/format'

export interface ExProps<E> {
  ex: E
  /** True once the exercise has been answered: the component then shows its review state. */
  locked: boolean
  onDone: (r: ExerciseResult) => void
}

/** Window-level key handler that is only active while `on` is true. */
export function useKey(on: boolean, handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    if (!on) return
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      ref.current(e)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [on])
}

export const now = () => performance.now()

export function StartGate({ children, onStart, label = 'Start' }: { children: ReactNode; onStart: () => void; label?: string }) {
  return (
    <div className="flex flex-col items-center gap-5 py-6 text-center">
      <p className="max-w-md text-[0.95rem] leading-relaxed text-mut">{children}</p>
      <Button size="lg" autoFocus onClick={onStart}>{label}</Button>
      <p className="text-xs text-dim">Timing begins when you press {label}.</p>
    </div>
  )
}

export function Mark({ ok, className }: { ok: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full', ok ? 'bg-ok text-[#04130d]' : 'bg-bad text-white', className)}>
      {ok ? <Check size={13} strokeWidth={3} aria-hidden /> : <X size={13} strokeWidth={3} aria-hidden />}
      <span className="sr-only">{ok ? 'Correct' : 'Incorrect'}</span>
    </span>
  )
}

/** A shrinking time bar. Purely visual; the time rule is also stated in text. */
export function TimeBar({ ms, runKey, paused }: { ms: number; runKey: string | number; paused?: boolean }) {
  return (
    <div className="h-1 w-full overflow-hidden rounded-full bg-s4" aria-hidden>
      <div key={runKey} className="timer h-full origin-left rounded-full bg-brand" style={{ animation: `shrink ${ms}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }} />
      <style>{'@keyframes shrink{from{transform:scaleX(1)}to{transform:scaleX(0)}}'}</style>
    </div>
  )
}

export function Dots({ total, at }: { total: number; at: number }) {
  return (
    <div className="flex flex-wrap justify-center gap-1" aria-label={`Item ${Math.min(at + 1, total)} of ${total}`} role="img">
      {Array.from({ length: total }, (_, i) => <span key={i} className={cx('h-1.5 w-4 rounded-full', i < at ? 'bg-brand' : i === at ? 'bg-fg' : 'bg-s4')} />)}
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line2 bg-s3 px-1.5 py-0.5 font-mono text-[0.7rem] text-mut">{children}</kbd>
}

export const stage = 'flex min-h-[11rem] w-full flex-col items-center justify-center gap-4'
