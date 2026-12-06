import { useEffect, useRef, useState } from 'react'
import type { Fig, FluencyEx, PickEx, RapidEx } from '../../engine/types'
import { describeFig } from '../../engine/figures'
import { FigSvg, VisualView } from '../VisualView'
import { Button } from '../ui'
import { cx, secs } from '../../lib/format'
import { type ExProps, Dots, Kbd, Mark, StartGate, TimeBar, now, useKey } from './shared'

const ARROW_KEY: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }

/* ---------- Rapid decisions ---------- */

export function RapidView({ ex, locked, onDone }: ExProps<RapidEx>) {
  const [phase, setPhase] = useState<'ready' | 'run' | 'done'>('ready')
  const [i, setI] = useState(0)
  const [flash, setFlash] = useState<null | { pick: number; ok: boolean }>(null)
  const log = useRef<{ ok: boolean; ms: number }[]>([])
  const t0 = useRef(0)
  const [summary, setSummary] = useState<{ acc: number; mean: number } | null>(null)
  const n = ex.trials.length
  const timeout = Math.round(ex.limitMs * 2.5)
  const trial = ex.trials[Math.min(i, n - 1)]

  const answer = (pick: number) => {
    if (phase !== 'run' || flash) return
    const ms = Math.min(now() - t0.current, timeout)
    const ok = pick === trial.answer
    log.current.push({ ok, ms })
    setFlash({ pick, ok })
  }
  useEffect(() => {
    if (phase !== 'run') return
    if (flash) {
      const t = setTimeout(() => {
        setFlash(null)
        if (i + 1 >= n) {
          const acc = log.current.filter((l) => l.ok).length / n
          const mean = log.current.reduce((a, l) => a + l.ms, 0) / n
          const correct = acc >= ex.passAcc && mean <= ex.limitMs
          setSummary({ acc, mean })
          setPhase('done')
          onDone({
            correct, score: acc, timeMs: mean * n,
            detail: `${Math.round(acc * n)} of ${n} correct, average response ${secs(mean)}. ${acc < ex.passAcc ? 'Accuracy was below the pass mark.' : mean > ex.limitMs ? 'Accurate, but slower than the time limit.' : 'Both targets met.'}`,
            record: correct ? { key: ex.gen + ':rt', value: Math.round(mean), lowerIsBetter: true } : undefined,
          })
        } else setI(i + 1)
      }, 240)
      return () => clearTimeout(t)
    }
    t0.current = now()
    const t = setTimeout(() => answer(-1), timeout)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, i, flash])

  useKey(phase === 'run', (e) => {
    const byArrow = trial.options.indexOf(ARROW_KEY[e.key])
    if (byArrow >= 0) { e.preventDefault(); return answer(byArrow) }
    if (trial.options.length === 2 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); return answer(e.key === 'ArrowLeft' ? 0 : 1) }
    const k = Number(e.key)
    if (k >= 1 && k <= trial.options.length) { e.preventDefault(); answer(k - 1) }
  })

  if (phase === 'ready') return (
    <div className="flex w-full flex-col items-center gap-4">
      {ex.header && <VisualView v={ex.header} />}
      <StartGate onStart={() => setPhase('run')}>{n} quick decisions. To pass: at least {Math.round(ex.passAcc * 100)}% correct with an average response under {secs(ex.limitMs)}. Accuracy comes first — a fast wrong answer does not help.</StartGate>
    </div>
  )
  if (phase === 'done' || locked) return (
    <dl className="grid w-full max-w-md grid-cols-2 gap-3 text-center">
      <div className="rounded-xl border border-line bg-s2 p-4">
        <dt className="text-xs uppercase tracking-wider text-mut">Accuracy</dt>
        <dd className="tnum mt-1 flex items-center justify-center gap-2 text-2xl font-semibold">{Math.round((summary?.acc ?? 0) * 100)}%<Mark ok={(summary?.acc ?? 0) >= ex.passAcc} /></dd>
        <dd className="mt-1 text-xs text-dim">needed {Math.round(ex.passAcc * 100)}%</dd>
      </div>
      <div className="rounded-xl border border-line bg-s2 p-4">
        <dt className="text-xs uppercase tracking-wider text-mut">Average response</dt>
        <dd className="tnum mt-1 flex items-center justify-center gap-2 text-2xl font-semibold">{secs(summary?.mean ?? 0)}<Mark ok={(summary?.mean ?? Infinity) <= ex.limitMs} /></dd>
        <dd className="mt-1 text-xs text-dim">needed under {secs(ex.limitMs)}</dd>
      </div>
    </dl>
  )
  const arrows = trial.options.every((o) => o in { '←': 1, '→': 1, '↑': 1, '↓': 1 })
  return (
    <div className="flex w-full flex-col items-center gap-5">
      {ex.header && <VisualView v={ex.header} />}
      <div className="w-full max-w-md"><TimeBar ms={timeout} runKey={i} paused={!!flash} /></div>
      <div className="flex min-h-[9.5rem] flex-col items-center justify-center gap-3">
        {trial.cue && <span className="rounded-full border border-line2 bg-s3 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-fg">{trial.cue}</span>}
        <VisualView v={trial.visual} size="md" />
      </div>
      <div className="grid w-full max-w-lg gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(trial.options.length, trial.options.length > 5 ? 5 : 4)}, minmax(0, 1fr))` }}>
        {trial.options.map((o, k) => (
          <button
            key={k}
            type="button"
            onClick={() => answer(k)}
            className={cx('flex h-13 items-center justify-center rounded-xl border text-[1.05rem] font-medium transition-colors',
              flash && k === trial.answer ? 'border-ok bg-ok/20' : flash && flash.pick === k ? 'border-bad bg-bad/20' : 'border-line2 bg-s2 hover:bg-s3',
              arrows && 'text-2xl')}
          >
            {o}
          </button>
        ))}
      </div>
      <div className="flex flex-col items-center gap-2">
        <Dots total={n} at={i} />
        <p className="hidden text-xs text-dim sm:block">{arrows ? <>Use the <Kbd>arrow keys</Kbd></> : trial.options.length === 2 ? <>Press <Kbd>←</Kbd> / <Kbd>→</Kbd> or <Kbd>1</Kbd> / <Kbd>2</Kbd></> : <>Press <Kbd>1</Kbd>–<Kbd>{trial.options.length}</Kbd></>}</p>
      </div>
      <p className="sr-only" aria-live="assertive">{flash ? (flash.ok ? 'Correct' : 'Incorrect') : ''}</p>
    </div>
  )
}

/* ---------- Visual search / selection ---------- */

function ItemGrid({ items, cols, render }: { items: (Fig | string)[]; cols: number; render: (i: number) => { cls: string; onClick?: () => void; pressed?: boolean; disabled?: boolean } }) {
  return (
    <div className="grid w-full gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, maxWidth: `${cols * (typeof items[0] === 'string' ? 3 : 4.2)}rem` }}>
      {items.map((it, i) => {
        const r = render(i)
        const label = `Row ${Math.floor(i / cols) + 1}, column ${(i % cols) + 1}: ${typeof it === 'string' ? it : describeFig(it)}`
        const cls = cx('flex aspect-square items-center justify-center rounded-lg border transition-colors', typeof it === 'string' ? 'font-mono text-[1.15rem]' : 'p-1.5', r.cls)
        return r.onClick
          ? <button key={i} type="button" aria-label={label} aria-pressed={r.pressed} disabled={r.disabled} onClick={r.onClick} className={cls}>{typeof it === 'string' ? it : <FigSvg fig={it} title={false} />}</button>
          : <div key={i} role="img" aria-label={label} className={cls}>{typeof it === 'string' ? it : <FigSvg fig={it} title={false} />}</div>
      })}
    </div>
  )
}

export function PickView({ ex, locked, onDone }: ExProps<PickEx>) {
  const timed = ex.limitMs > 0
  const [phase, setPhase] = useState<'ready' | 'run' | 'done'>(timed ? 'ready' : 'run')
  const [r, setR] = useState(0)
  const [sel, setSel] = useState<number[]>([])
  const [flash, setFlash] = useState<null | { pick: number; ok: boolean }>(null)
  const okCount = useRef(0)
  const t0 = useRef(now())
  const [summary, setSummary] = useState<{ acc: number; ms: number } | null>(null)
  const round = ex.rounds[Math.min(r, ex.rounds.length - 1)]
  const n = ex.rounds.length

  const finish = (acc: number, detail: string, score = acc) => {
    const ms = now() - t0.current
    const inTime = !timed || ms <= ex.limitMs
    setSummary({ acc, ms })
    setPhase('done')
    onDone({ correct: acc >= ex.passAcc && inTime, score, timeMs: ms, detail: detail + (timed ? ` Time: ${secs(ms)} of ${secs(ex.limitMs)} allowed.` : '') })
  }
  const pickOne = (i: number) => {
    if (phase !== 'run' || flash) return
    const ok = i === -1 ? round.targets.length === 0 : round.targets.includes(i)
    if (ok) okCount.current++
    setFlash({ pick: i, ok })
  }
  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => {
      setFlash(null)
      if (r + 1 >= n) finish(okCount.current / n, `${okCount.current} of ${n} rounds correct.`)
      else setR(r + 1)
    }, 420)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash])
  const confirmAll = () => {
    const hits = sel.filter((i) => round.targets.includes(i)).length
    const errors = round.targets.length - hits + (sel.length - hits)
    finish(errors <= ex.maxErrors ? 1 : 0, `${hits} of ${round.targets.length} targets found, ${sel.length - hits} wrong selection${sel.length - hits === 1 ? '' : 's'}.`, Math.max(0, 1 - errors / round.targets.length))
  }

  if (phase === 'ready') return <StartGate onStart={() => { t0.current = now(); setPhase('run') }}>{n} rounds. To pass: at least {Math.ceil(ex.passAcc * n)} of {n} correct within {secs(ex.limitMs)} in total.</StartGate>

  if (ex.mode === 'one') {
    if (phase === 'done' || locked) return (
      <dl className="grid w-full max-w-md grid-cols-2 gap-3 text-center">
        <div className="rounded-xl border border-line bg-s2 p-4">
          <dt className="text-xs uppercase tracking-wider text-mut">Rounds correct</dt>
          <dd className="tnum mt-1 flex items-center justify-center gap-2 text-2xl font-semibold">{Math.round((summary?.acc ?? 0) * n)} / {n}<Mark ok={(summary?.acc ?? 0) >= ex.passAcc} /></dd>
          <dd className="mt-1 text-xs text-dim">needed {Math.ceil(ex.passAcc * n)}</dd>
        </div>
        <div className="rounded-xl border border-line bg-s2 p-4">
          <dt className="text-xs uppercase tracking-wider text-mut">Total time</dt>
          <dd className="tnum mt-1 flex items-center justify-center gap-2 text-2xl font-semibold">{secs(summary?.ms ?? 0)}<Mark ok={(summary?.ms ?? Infinity) <= ex.limitMs} /></dd>
          <dd className="mt-1 text-xs text-dim">allowed {secs(ex.limitMs)}</dd>
        </div>
      </dl>
    )
    return (
      <div className="flex w-full flex-col items-center gap-4">
        {timed && <div className="w-full max-w-md"><TimeBar ms={ex.limitMs} runKey="total" /></div>}
        {(round.cue || round.cueText) && (
          <div className="flex items-center gap-3 rounded-xl border border-line bg-s2 px-4 py-2">
            {round.cue && <div className="h-10 w-10"><VisualView v={round.cue} size="opt" /></div>}
            {round.cueText && <span className="text-sm font-medium">{round.cueText}</span>}
          </div>
        )}
        <ItemGrid items={round.items} cols={round.cols} render={(i) => ({
          onClick: () => pickOne(i),
          cls: flash && round.targets.includes(i) ? 'border-ok bg-ok/20' : flash && flash.pick === i ? 'border-bad bg-bad/20' : 'border-line bg-s2 hover:bg-s3',
        })} />
        {ex.absentOption && (
          <Button variant="secondary" onClick={() => pickOne(-1)} className={cx(flash && round.targets.length === 0 && 'border-ok', flash && flash.pick === -1 && !flash.ok && 'border-bad')}>Not present</Button>
        )}
        <Dots total={n} at={r} />
        <p className="sr-only" aria-live="assertive">{flash ? (flash.ok ? 'Correct' : 'Incorrect') : ''}</p>
      </div>
    )
  }

  const done = phase === 'done' || locked
  return (
    <div className="flex w-full flex-col items-center gap-5">
      {round.cueText && <p className="text-sm font-medium">{round.cueText}</p>}
      <div className={cx('flex w-full flex-col items-center justify-center gap-5 sm:flex-row sm:items-start sm:gap-8', round.ref && 'max-w-[40rem]')}>
        {round.ref && (
          <div className="flex w-full min-w-0 flex-1 flex-col items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-mut">Original</span>
            <ItemGrid items={round.ref} cols={round.cols} render={() => ({ cls: 'border-line bg-s2' })} />
          </div>
        )}
        <div className="flex w-full min-w-0 flex-1 flex-col items-center gap-2">
          {round.ref && <span className="text-xs uppercase tracking-wider text-mut">Changed</span>}
          <ItemGrid items={round.items} cols={round.cols} render={(i) => {
            const on = sel.includes(i), target = round.targets.includes(i)
            return {
              onClick: () => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i])),
              pressed: on,
              disabled: done,
              cls: cx(done && on && !target ? 'border-bad bg-bad/20' : on ? 'border-brand bg-brand/20' : 'border-line bg-s2 enabled:hover:bg-s3', done && target && 'outline outline-2 outline-ok'),
            }
          }} />
        </div>
      </div>
      {!done && (
        <div className="flex flex-col items-center gap-2">
          <Button size="lg" disabled={!sel.length} onClick={confirmAll}>Confirm selection</Button>
          <p className="tnum text-xs text-dim">{sel.length} selected</p>
        </div>
      )}
      {done && <p className="text-sm text-mut">Targets are outlined in green; wrong selections are red.</p>}
    </div>
  )
}

/* ---------- Idea fluency ---------- */

export function FluencyView({ ex, locked, onDone }: ExProps<FluencyEx>) {
  const [phase, setPhase] = useState<'ready' | 'run' | 'done'>('ready')
  const [ideas, setIdeas] = useState<string[]>([])
  const [val, setVal] = useState('')
  const [left, setLeft] = useState(ex.seconds)
  const [dupe, setDupe] = useState(false)
  const ideasRef = useRef<string[]>([])
  const t0 = useRef(0)
  const finished = useRef(false)

  const finish = () => {
    if (finished.current) return
    finished.current = true
    const k = ideasRef.current.length
    setPhase('done')
    onDone({ correct: k >= ex.minIdeas, score: Math.min(1, k / ex.minIdeas), timeMs: now() - t0.current, detail: `You produced ${k} distinct idea${k === 1 ? '' : 's'}; the target was ${ex.minIdeas}.`, record: { key: ex.gen, value: k } })
  }
  useEffect(() => {
    if (phase !== 'run') return
    const id = setInterval(() => {
      const l = Math.max(0, ex.seconds - Math.floor((now() - t0.current) / 1000))
      setLeft(l)
      if (l <= 0) finish()
    }, 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])
  const add = () => {
    const clean = val.trim().replace(/\s+/g, ' ')
    if (clean.length < 2) return
    if (ideasRef.current.some((x) => x.toLowerCase() === clean.toLowerCase())) { setDupe(true); return }
    ideasRef.current = [...ideasRef.current, clean]
    setIdeas(ideasRef.current)
    setVal('')
    setDupe(false)
  }

  if (phase === 'ready') return (
    <div className="flex flex-col items-center gap-2">
      <p className="max-w-xl text-center text-[1.15rem] font-medium leading-relaxed">{ex.prompt}</p>
      <StartGate onStart={() => { t0.current = now(); setPhase('run') }}>You have {ex.seconds} seconds. Enter one idea at a time; aim for at least {ex.minIdeas}. There are no wrong ideas — only repeated ones do not count.</StartGate>
    </div>
  )
  const done = phase === 'done' || locked
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      <p className="text-center text-[1.15rem] font-medium leading-relaxed">{ex.prompt}</p>
      {!done && (
        <>
          <div className="flex w-full items-center justify-between text-sm">
            <span className="tnum text-mut" role="timer" aria-live="off">{left} s left</span>
            <span className="tnum text-mut">{ideas.length} / {ex.minIdeas} ideas</span>
          </div>
          <TimeBar ms={ex.seconds * 1000} runKey="f" />
          <form className="flex w-full gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
            <label className="sr-only" htmlFor="idea">Your idea</label>
            <input id="idea" autoFocus autoComplete="off" maxLength={80} value={val} onChange={(e) => { setVal(e.target.value); setDupe(false) }} placeholder="Type an idea and press Enter" className="h-12 min-w-0 flex-1 rounded-xl border border-line2 bg-s2 px-4 outline-none placeholder:text-dim focus:border-brand" />
            <Button type="submit" disabled={val.trim().length < 2}>Add</Button>
          </form>
          <p className="h-4 text-xs text-warn" aria-live="polite">{dupe ? 'You already entered that idea.' : ''}</p>
        </>
      )}
      <ul className="flex w-full flex-wrap gap-2" aria-label="Your ideas">
        {ideas.map((x, i) => <li key={i} className="rounded-lg border border-line bg-s2 px-3 py-1.5 text-sm">{x}</li>)}
      </ul>
      {!done && <Button variant="ghost" size="sm" onClick={finish}>Finish early</Button>}
    </div>
  )
}
