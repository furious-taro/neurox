import { useRef, useState } from 'react'
import type { ChoiceEx, NumericEx } from '../../engine/types'
import { VisualView } from '../VisualView'
import { Button } from '../ui'
import { cx } from '../../lib/format'
import { type ExProps, Kbd, Mark, now, useKey } from './shared'

export function ChoiceView({ ex, locked, onDone }: ExProps<ChoiceEx>) {
  const [sel, setSel] = useState<number | null>(null)
  const t0 = useRef(now())
  const visualOpts = typeof ex.options[0] !== 'string'
  const short = !visualOpts && ex.options.every((o) => (o as string).length <= 14)
  const cols = visualOpts ? ex.optionCols ?? Math.min(ex.options.length, 4) : short ? 2 : 1

  const submit = () => {
    if (sel === null || locked) return
    const correct = sel === ex.answer
    const said = (i: number) => (typeof ex.options[i] === 'string' ? `"${ex.options[i]}"` : `option ${i + 1}`)
    onDone({ correct, score: correct ? 1 : 0, timeMs: now() - t0.current, detail: correct ? undefined : `You chose ${said(sel)}. The correct answer is ${said(ex.answer)}.` })
  }
  useKey(!locked, (e) => {
    const n = Number(e.key)
    if (n >= 1 && n <= ex.options.length) { setSel(n - 1); e.preventDefault() }
    else if (e.key === 'Enter' && sel !== null && !(e.target instanceof HTMLButtonElement && e.target.type === 'button' && e.target.getAttribute('role') !== 'radio')) { submit(); e.preventDefault() }
  })

  return (
    <div className="flex w-full flex-col items-center gap-6">
      {ex.visual && <VisualView v={ex.visual} />}
      {ex.prompt && <p className={ex.visual?.t === 'paper' ? 'sr-only' : 'max-w-[40rem] whitespace-pre-line text-center text-[1.08rem] leading-relaxed'}>{ex.prompt}</p>}
      <div role="radiogroup" aria-label="Answer options" className={cx('grid w-full gap-2.5', visualOpts ? 'max-w-[36rem]' : 'max-w-[34rem]')} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {ex.options.map((o, i) => {
          const isSel = sel === i, isAns = locked && i === ex.answer, isWrong = locked && isSel && i !== ex.answer
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isSel}
              disabled={locked}
              onClick={() => setSel(i)}
              onDoubleClick={submit}
              className={cx(
                'relative flex items-center gap-3 rounded-xl border text-left transition-colors duration-150',
                visualOpts ? 'flex-col justify-center p-2.5 pt-6 sm:p-3 sm:pt-6' : 'min-h-12 px-4 py-2.5',
                isAns ? 'border-ok bg-ok/10' : isWrong ? 'border-bad bg-bad/10' : isSel ? 'border-brand bg-brand/10' : 'border-line2 bg-s2 hover:border-[#ffffff40] hover:bg-s3',
                locked && !isAns && !isWrong && 'opacity-55',
              )}
            >
              <span className={cx('tnum flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[0.7rem] font-medium', visualOpts && 'absolute left-2 top-2', isSel && !locked ? 'border-brand bg-brand text-white' : 'border-line2 text-mut')} aria-hidden>{i + 1}</span>
              {typeof o === 'string' ? <span className="text-[1rem] leading-snug">{o}</span> : <VisualView v={o} size="opt" />}
              {(isAns || isWrong) && <Mark ok={isAns} className={visualOpts ? 'absolute right-2 top-2' : 'ml-auto'} />}
            </button>
          )
        })}
      </div>
      {!locked && (
        <div className="flex flex-col items-center gap-2">
          <Button size="lg" disabled={sel === null} onClick={submit}>Check answer</Button>
          <p className="hidden text-xs text-dim sm:block">Press <Kbd>1</Kbd>–<Kbd>{ex.options.length}</Kbd> to select, <Kbd>Enter</Kbd> to check</p>
        </div>
      )}
    </div>
  )
}

export function NumberEntry({ onSubmit, unit, label = 'Your answer', disabled, value, mark }: { onSubmit: (n: number) => void; unit?: string; label?: string; disabled?: boolean; value?: string; mark?: boolean }) {
  const [v, setV] = useState('')
  const shown = value ?? v
  const valid = /^-?\d+$/.test(shown.trim())
  return (
    <form className="flex flex-col items-center gap-4" onSubmit={(e) => { e.preventDefault(); if (valid && !disabled) onSubmit(Number(shown.trim())) }}>
      <label className="flex items-center gap-3">
        <span className="sr-only">{label}{unit ? ` in ${unit}` : ''}</span>
        <input
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          value={shown}
          onChange={(e) => setV(e.target.value.replace(/[^\d-]/g, '').slice(0, 9))}
          placeholder="?"
          className={cx('tnum h-14 w-40 rounded-xl border bg-s2 text-center font-mono text-2xl outline-none transition-colors placeholder:text-dim focus:border-brand', mark === undefined ? 'border-line2' : mark ? 'border-ok' : 'border-bad')}
        />
        {unit && <span className="text-mut">{unit}</span>}
        {mark !== undefined && <Mark ok={mark} />}
      </label>
      {!disabled && <Button size="lg" type="submit" disabled={!valid}>Check answer</Button>}
    </form>
  )
}

export function NumericView({ ex, locked, onDone }: ExProps<NumericEx>) {
  const t0 = useRef(now())
  const [given, setGiven] = useState<number | null>(null)
  return (
    <div className="flex w-full flex-col items-center gap-6">
      {ex.visual && <VisualView v={ex.visual} />}
      {ex.prompt && <p className="max-w-[40rem] whitespace-pre-line text-center text-[1.08rem] leading-relaxed">{ex.prompt}</p>}
      <NumberEntry
        unit={ex.unit}
        disabled={locked}
        value={locked && given !== null ? String(given) : undefined}
        mark={locked && given !== null ? given === ex.answer : undefined}
        onSubmit={(n) => {
          setGiven(n)
          const correct = n === ex.answer
          onDone({ correct, score: correct ? 1 : 0, timeMs: now() - t0.current, detail: correct ? undefined : `You answered ${n}. The correct answer is ${ex.answer}${ex.unit ? ' ' + ex.unit : ''}.` })
        }}
      />
    </div>
  )
}
