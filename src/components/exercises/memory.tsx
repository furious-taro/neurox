import { useEffect, useMemo, useRef, useState } from 'react'
import type { GridSeqEx, LocateEx, RunningEx, SpanEx, StreamEx, WordsEx } from '../../engine/types'
import { hashStr } from '../../engine/rng'
import { describeFig } from '../../engine/figures'
import { FigSvg } from '../VisualView'
import { Button } from '../ui'
import { cx } from '../../lib/format'
import { NumberEntry } from './basic'
import { type ExProps, Dots, Kbd, Mark, StartGate, now, stage, useKey } from './shared'

/** Steps through `count` items: each visible for `showMs`, then a short blank. Calls onEnd after the last. */
function useSequence(count: number, showMs: number, active: boolean, onEnd: () => void, gapMs = Math.min(280, showMs * 0.3)) {
  const [i, setI] = useState(0)
  const [visible, setVisible] = useState(true)
  const end = useRef(onEnd)
  end.current = onEnd
  useEffect(() => {
    if (!active) return
    if (i >= count) { end.current(); return }
    setVisible(true)
    const a = setTimeout(() => setVisible(false), showMs)
    const b = setTimeout(() => setI((x) => x + 1), showMs + gapMs)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [i, active, count, showMs, gapMs])
  return { i, visible }
}

type Phase = 'ready' | 'show' | 'recall'

/* ---------- Digit span (forward / reverse) ---------- */

export function SpanView({ ex, locked, onDone }: ExProps<SpanEx>) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [val, setVal] = useState('')
  const t0 = useRef(0)
  const seq = useSequence(ex.items.length, ex.showMs, phase === 'show', () => { t0.current = now(); setPhase('recall') })
  const expected = (ex.mode === 'reverse' ? ex.items.slice().reverse() : ex.items).join('')
  const n = ex.items.length

  if (phase === 'ready') return <StartGate onStart={() => setPhase('show')}>{n} digits will appear one at a time. {ex.mode === 'reverse' ? 'Afterwards, enter them in reverse order.' : 'Afterwards, enter them in the same order.'}</StartGate>
  if (phase === 'show') return (
    <div className={stage}>
      <div className="tnum flex h-28 items-center font-mono text-[4.5rem] font-semibold leading-none" aria-live="off">{seq.visible ? ex.items[seq.i] : ''}</div>
      <Dots total={n} at={seq.i} />
    </div>
  )
  const submit = () => {
    if (locked || !val) return
    const correct = val === expected
    onDone({ correct, score: correct ? 1 : 0, timeMs: now() - t0.current, detail: correct ? `${n} digits recalled correctly.` : `You entered ${val.split('').join(' ')}. Expected ${expected.split('').join(' ')}.`, record: correct ? { key: ex.gen, value: n } : undefined })
  }
  return (
    <form className="flex w-full flex-col items-center gap-5" onSubmit={(e) => { e.preventDefault(); submit() }}>
      <label className="flex w-full flex-col items-center gap-3">
        <span className="text-sm text-mut">{ex.mode === 'reverse' ? 'Type the digits in reverse order' : 'Type the digits in order'}</span>
        <input
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          disabled={locked}
          value={val}
          onChange={(e) => setVal(e.target.value.replace(/\D/g, '').slice(0, n))}
          className={cx('tnum h-14 w-full max-w-xs rounded-xl border bg-s2 text-center font-mono text-2xl tracking-[0.3em] outline-none focus:border-brand', !locked ? 'border-line2' : val === expected ? 'border-ok' : 'border-bad')}
          aria-describedby="span-count"
        />
        <span id="span-count" className="tnum text-xs text-dim">{val.length} / {n} digits</span>
      </label>
      {!locked && <Button size="lg" type="submit" disabled={!val}>Check answer</Button>}
    </form>
  )
}

/* ---------- Grid sequences and patterns ---------- */

export function GridSeqView({ ex, locked, onDone }: ExProps<GridSeqEx>) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [picked, setPicked] = useState<number[]>([])
  const [wrong, setWrong] = useState<number[]>([])
  const t0 = useRef(0)
  const begin = () => { t0.current = now(); setPhase('recall') }
  const seq = useSequence(ex.cells.length, ex.showMs, phase === 'show' && ex.ordered, begin)
  useEffect(() => {
    if (phase !== 'show' || ex.ordered) return
    const t = setTimeout(begin, ex.showMs)
    return () => clearTimeout(t)
  }, [phase, ex.ordered, ex.showMs])
  const n = ex.cells.length

  const finish = (pk: number[], wr: number[]) => {
    const hits = pk.filter((c) => ex.cells.includes(c)).length
    const errors = ex.ordered ? wr.length : n - hits + wr.length
    const correct = errors <= ex.maxErrors && (ex.ordered ? pk.length === n : true)
    onDone({
      correct, score: Math.max(0, (hits - wr.length) / n), timeMs: now() - t0.current,
      detail: correct ? `All ${n} squares reproduced${errors ? ` with ${errors} slip` : ''}.` : ex.ordered ? `You got ${pk.length} of ${n} steps before a wrong square.` : `${hits} of ${n} squares correct, ${wr.length} wrong.`,
      record: correct ? { key: ex.gen, value: n } : undefined,
    })
  }
  const tap = (c: number) => {
    if (locked || phase !== 'recall') return
    if (ex.ordered) {
      if (picked.includes(c)) return
      if (c === ex.cells[picked.length]) {
        const pk = [...picked, c]
        setPicked(pk)
        if (pk.length === n) finish(pk, wrong)
      } else {
        const wr = [...wrong, c]
        setWrong(wr)
        if (wr.length > ex.maxErrors) finish(picked, wr)
      }
    } else setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))
  }
  const confirm = () => {
    const wr = picked.filter((c) => !ex.cells.includes(c))
    setWrong(wr)
    finish(picked, wr)
  }

  if (phase === 'ready') return <StartGate onStart={() => setPhase('show')}>{ex.ordered ? `${n} squares will light up one after another on a ${ex.size}×${ex.size} grid. Repeat the path in the same order.` : `A pattern of ${n} squares will be shown briefly on a ${ex.size}×${ex.size} grid. Rebuild it from memory.`}</StartGate>
  const showing = phase === 'show'
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <p className="text-sm text-mut" aria-live="polite">{showing ? 'Watch carefully…' : locked ? 'The correct squares are outlined in green.' : ex.ordered ? `Tap the squares in order (${picked.length}/${n})` : `Select ${n} squares (${picked.length}/${n} selected)`}</p>
      <div className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${ex.size}, minmax(0, 1fr))`, maxWidth: `${ex.size * 4.4}rem` }}>
        {Array.from({ length: ex.size * ex.size }, (_, c) => {
          const lit = showing && (ex.ordered ? seq.visible && ex.cells[seq.i] === c : ex.cells.includes(c))
          const isPicked = picked.includes(c), isWrong = wrong.includes(c), isTarget = ex.cells.includes(c)
          const order = ex.ordered ? ex.cells.indexOf(c) : -1
          return (
            <button
              key={c}
              type="button"
              disabled={showing || locked}
              aria-pressed={ex.ordered ? undefined : isPicked}
              aria-label={`Row ${Math.floor(c / ex.size) + 1}, column ${(c % ex.size) + 1}${isPicked ? ', selected' : ''}${locked && isTarget ? ', part of the pattern' : ''}`}
              onClick={() => tap(c)}
              className={cx(
                'tnum flex aspect-square items-center justify-center rounded-xl border text-sm font-semibold transition-colors duration-100',
                lit ? 'border-[#9db9ff] bg-brand shadow-[0_0_24px_rgb(91_140_255/0.7)]'
                  : isWrong ? 'border-bad bg-bad/30'
                  : isPicked ? 'border-brand bg-brand/45'
                  : 'border-line2 bg-s3 enabled:hover:bg-s4',
                locked && isTarget && 'outline outline-2 outline-ok',
              )}
            >
              {locked && order >= 0 ? order + 1 : ex.ordered && isPicked ? picked.indexOf(c) + 1 : ''}
            </button>
          )
        })}
      </div>
      {!ex.ordered && phase === 'recall' && !locked && <Button size="lg" disabled={!picked.length} onClick={confirm}>Check pattern</Button>}
    </div>
  )
}

/* ---------- Word list recognition ---------- */

export function WordsView({ ex, locked, onDone }: ExProps<WordsEx>) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [sel, setSel] = useState<string[]>([])
  const t0 = useRef(0)
  const seq = useSequence(ex.study.length, ex.showMs, phase === 'show', () => { t0.current = now(); setPhase('recall') })
  const all = useMemo(() => [...ex.study, ...ex.foils].sort((a, b) => hashStr(a + ex.signature) - hashStr(b + ex.signature)), [ex])
  const n = ex.study.length
  const allowed = n >= 10 ? 1 : 0

  if (phase === 'ready') return <StartGate onStart={() => setPhase('show')}>{n} words will be shown one at a time. Afterwards you will see them mixed with {ex.foils.length} new words — select only the ones from the list.</StartGate>
  if (phase === 'show') return (
    <div className={stage}>
      <div className="flex h-24 items-center text-[2.4rem] font-semibold tracking-tight">{seq.visible ? ex.study[seq.i] : ''}</div>
      <Dots total={n} at={seq.i} />
    </div>
  )
  const confirm = () => {
    const hits = sel.filter((w) => ex.study.includes(w)).length
    const errors = n - hits + (sel.length - hits)
    const correct = errors <= allowed
    onDone({ correct, score: Math.max(0, 1 - errors / n), timeMs: now() - t0.current, detail: `${hits} of ${n} list words found, ${sel.length - hits} wrong selection${sel.length - hits === 1 ? '' : 's'}.${allowed ? ' One slip is allowed.' : ''}`, record: correct ? { key: ex.gen, value: n } : undefined })
  }
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <p className="text-sm text-mut">{locked ? 'Green outline: words that were on the list.' : `Select the ${n} words from the list (${sel.length} selected)`}</p>
      <div className="flex max-w-[36rem] flex-wrap justify-center gap-2">
        {all.map((w) => {
          const on = sel.includes(w), studied = ex.study.includes(w)
          return (
            <button
              key={w}
              type="button"
              disabled={locked}
              aria-pressed={on}
              onClick={() => setSel((s) => (s.includes(w) ? s.filter((x) => x !== w) : [...s, w]))}
              className={cx('inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[0.98rem] transition-colors',
                locked && on && !studied ? 'border-bad bg-bad/15' : on ? 'border-brand bg-brand/15' : 'border-line2 bg-s2 enabled:hover:bg-s3',
                locked && studied && 'outline outline-2 outline-ok')}
            >
              {w}
              {locked && (on || studied) && <Mark ok={on === studied || (studied && on)} className={cx(!on && studied && 'opacity-50')} />}
            </button>
          )
        })}
      </div>
      {!locked && <Button size="lg" disabled={!sel.length} onClick={confirm}>Check selection</Button>}
    </div>
  )
}

/* ---------- Object location ---------- */

export function LocateView({ ex, locked, onDone }: ExProps<LocateEx>) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [placed, setPlaced] = useState<Record<number, number>>({}) // object index -> cell
  const t0 = useRef(0)
  const order = useMemo(() => ex.objects.map((_, i) => i).sort((a, b) => hashStr(ex.signature + a) - hashStr(ex.signature + b)), [ex])
  useEffect(() => {
    if (phase !== 'show') return
    const t = setTimeout(() => { t0.current = now(); setPhase('recall') }, ex.showMs)
    return () => clearTimeout(t)
  }, [phase, ex.showMs])
  const k = ex.objects.length
  const cur = order.find((i) => placed[i] === undefined)

  if (phase === 'ready') return <StartGate onStart={() => setPhase('show')}>{k} objects will appear on a {ex.size}×{ex.size} grid for {(ex.showMs / 1000).toFixed(1)} seconds. Then put each one back where it was.</StartGate>
  const tap = (c: number) => {
    if (locked || phase !== 'recall' || cur === undefined || Object.values(placed).includes(c)) return
    const next = { ...placed, [cur]: c }
    setPlaced(next)
    if (Object.keys(next).length === k) {
      const right = ex.objects.filter((o, i) => next[i] === o.cell).length
      onDone({ correct: right === k, score: right / k, timeMs: now() - t0.current, detail: `${right} of ${k} objects placed correctly.`, record: right === k ? { key: ex.gen, value: k } : undefined })
    }
  }
  const showing = phase === 'show'
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex min-h-14 items-center gap-3 text-sm text-mut" aria-live="polite">
        {showing ? 'Memorise the positions…' : locked ? 'True positions are shown. Red cells are where you misplaced an object.' : cur !== undefined && (
          <>
            <span>Where was this object?</span>
            <span className="h-12 w-12 rounded-lg border border-brand bg-s3 p-1.5"><FigSvg fig={ex.objects[cur].fig} /></span>
            <span className="tnum text-dim">{Object.keys(placed).length + 1}/{k}</span>
          </>
        )}
      </div>
      <div className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${ex.size}, minmax(0, 1fr))`, maxWidth: `${ex.size * 4.6}rem` }}>
        {Array.from({ length: ex.size * ex.size }, (_, c) => {
          const truth = ex.objects.findIndex((o) => o.cell === c)
          const mine = Number(Object.keys(placed).find((i) => placed[Number(i)] === c) ?? -1)
          const show = showing || locked ? truth : mine
          const bad = locked && mine >= 0 && mine !== truth
          return (
            <button
              key={c}
              type="button"
              disabled={showing || locked || mine >= 0}
              onClick={() => tap(c)}
              aria-label={`Row ${Math.floor(c / ex.size) + 1}, column ${(c % ex.size) + 1}${show >= 0 ? ': ' + describeFig(ex.objects[show].fig) : ', empty'}`}
              className={cx('flex aspect-square items-center justify-center rounded-xl border p-2 transition-colors', bad ? 'border-bad bg-bad/20' : locked && truth >= 0 && placed[truth] === c ? 'border-ok bg-ok/10' : 'border-line2 bg-s3 enabled:hover:bg-s4')}
            >
              {show >= 0 && <FigSvg fig={ex.objects[show].fig} title={false} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- Running total ---------- */

export function RunningView({ ex, locked, onDone }: ExProps<RunningEx>) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [given, setGiven] = useState<number | null>(null)
  const t0 = useRef(0)
  const frames = useMemo(() => [`Start: ${ex.start}`, ...ex.steps], [ex])
  const seq = useSequence(frames.length, ex.stepMs, phase === 'show', () => { t0.current = now(); setPhase('recall') })
  if (phase === 'ready') return <StartGate onStart={() => setPhase('show')}>A starting number appears, followed by {ex.steps.length} operations, one at a time. Apply each to your running total, then enter the final result.</StartGate>
  if (phase === 'show') return (
    <div className={stage}>
      <div className="tnum flex h-28 items-center font-mono text-[3.4rem] font-semibold leading-none">{seq.visible ? frames[seq.i] : ''}</div>
      <Dots total={frames.length} at={seq.i} />
    </div>
  )
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="text-sm text-mut">What is the final total?</p>
      <NumberEntry
        disabled={locked}
        value={locked && given !== null ? String(given) : undefined}
        mark={locked && given !== null ? given === ex.answer : undefined}
        onSubmit={(v) => {
          setGiven(v)
          const correct = v === ex.answer
          onDone({ correct, score: correct ? 1 : 0, timeMs: now() - t0.current, detail: correct ? undefined : `You answered ${v}. The final total is ${ex.answer}.`, record: correct ? { key: ex.gen, value: ex.steps.length } : undefined })
        }}
      />
    </div>
  )
}

/* ---------- Continuous streams (n-back, vigilance) ---------- */

export function StreamView({ ex, locked, onDone }: ExProps<StreamEx>) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [resp, setResp] = useState<boolean[]>([])
  const respRef = useRef<boolean[]>([])
  const [flash, setFlash] = useState(false)
  const n = ex.items.length
  const total = ex.targets.filter(Boolean).length
  const allowed = Math.max(1, Math.floor(total * 0.25))
  const seq = useSequence(n, ex.intervalMs * 0.8, phase === 'show', () => {
    const r = respRef.current
    const hits = ex.targets.filter((t, i) => t && r[i]).length
    const fa = ex.targets.filter((t, i) => !t && r[i]).length
    const errors = total - hits + fa
    setPhase('recall')
    onDone({ correct: errors <= allowed, score: Math.max(0, (hits - fa) / total), timeMs: n * ex.intervalMs, detail: `${hits} of ${total} targets caught, ${total - hits} missed, ${fa} false alarm${fa === 1 ? '' : 's'}. Up to ${allowed} error${allowed > 1 ? 's are' : ' is'} allowed.` })
  }, ex.intervalMs * 0.2)
  const respond = () => {
    if (phase !== 'show' || seq.i >= n || respRef.current[seq.i]) return
    respRef.current[seq.i] = true
    setResp(respRef.current.slice())
    setFlash(true)
    setTimeout(() => setFlash(false), 180)
  }
  useKey(phase === 'show', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); respond() } })

  if (phase === 'ready') return <StartGate onStart={() => setPhase('show')}>{ex.rule} {n} items will appear, one every {(ex.intervalMs / 1000).toFixed(1)} seconds. Do nothing for non-targets.</StartGate>
  if (phase === 'show') return (
    <div className={stage}>
      <div className={cx('flex h-32 w-32 items-center justify-center rounded-2xl border font-mono text-[4rem] font-semibold transition-colors', flash ? 'border-brand bg-brand/15' : 'border-line2 bg-s2')}>{seq.visible ? ex.items[seq.i] : ''}</div>
      <Button size="lg" onClick={respond} className="min-w-44">Respond</Button>
      <p className="text-xs text-dim"><span className="tnum">{Math.min(seq.i + 1, n)} / {n}</span><span className="hidden sm:inline"> · or press <Kbd>Space</Kbd></span></p>
    </div>
  )
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-sm text-mut">{locked ? 'Review: targets are outlined; your responses are filled.' : ''}</p>
      <ol className="flex max-w-[36rem] flex-wrap justify-center gap-1.5">
        {ex.items.map((it, i) => {
          const t = ex.targets[i], r = !!resp[i]
          return (
            <li key={i} className={cx('flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-sm', t ? 'border-ok' : 'border-line', r && t && 'bg-ok/25', r && !t && 'border-bad bg-bad/25')} aria-label={`${it}: ${t ? (r ? 'target, caught' : 'target, missed') : r ? 'false alarm' : 'not a target'}`}>{it}</li>
          )
        })}
      </ol>
    </div>
  )
}
