import { useRef, useState, type ReactNode } from 'react'
import { Copy, Download, Upload } from 'lucide-react'
import { actions, useAppState } from '../store/store'
import { cx } from '../lib/format'
import { Button, Card, Note, PageHeader } from '../components/ui'
import { Dialog } from '../components/SessionRunner'

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-md"><h3 className="font-medium">{title}</h3>{hint && <p className="mt-0.5 text-sm leading-relaxed text-mut">{hint}</p>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}
function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-xl border border-line bg-s2 p-1">
      {options.map((o) => <button key={String(o.id)} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={cx('rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors', value === o.id ? 'bg-s4 text-fg' : 'text-mut hover:text-fg')}>{o.label}</button>)}
    </div>
  )
}

export function Settings() {
  const s = useAppState()
  const [msg, setMsg] = useState('')
  const [code, setCode] = useState('')
  const [confirm, setConfirm] = useState<null | 'reset' | 'import'>(null)
  const file = useRef<HTMLInputElement>(null)
  const set = s.settings

  const doImport = () => {
    const ok = actions.importData(code.trim())
    setMsg(ok ? 'Backup restored. Your progress has been replaced with the imported data.' : 'That backup could not be read. Check that you pasted the complete code.')
    if (ok) setCode('')
    setConfirm(null)
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([actions.exportData()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `neurox-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Backup file downloaded.')
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(actions.exportData()); setMsg('Backup code copied to the clipboard.') } catch { setMsg('Copying was blocked by the browser. Use "Download file" instead.') }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Settings" title="Preferences and data" />

      <Card className="p-5 sm:p-6" as="section">
        <h2 className="mb-5 text-sm font-medium uppercase tracking-[0.14em] text-mut">Profile</h2>
        <Row title="Display name" hint="Optional. Only used to greet you on the dashboard; it never leaves this device.">
          <label className="sr-only" htmlFor="name">Display name</label>
          <input id="name" value={s.name} maxLength={24} onChange={(e) => actions.setName(e.target.value)} placeholder="Your name" className="h-10 w-56 rounded-lg border border-line2 bg-s2 px-3 outline-none placeholder:text-dim focus:border-brand" />
        </Row>
        <Row title="Daily goal" hint="Exercises per day needed to keep your streak. A changed goal applies from the next exercise.">
          <Choice label="Daily goal" value={set.dailyGoal} onChange={(v) => actions.setSettings({ dailyGoal: v })} options={[5, 10, 15, 20, 30].map((n) => ({ id: n, label: String(n) }))} />
        </Row>
        <Row title="Lessons for new exercise types" hint="Show the short lesson and strategy the first time each type appears.">
          <Choice label="Lessons" value={set.lessons ? 'on' : 'off'} onChange={(v) => actions.setSettings({ lessons: v === 'on' })} options={[{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }]} />
        </Row>
      </Card>

      <Card className="mt-6 p-5 sm:p-6" as="section">
        <h2 className="mb-5 text-sm font-medium uppercase tracking-[0.14em] text-mut">Accessibility</h2>
        <Row title="Text size" hint="Scales all text and controls.">
          <Choice label="Text size" value={set.textSize} onChange={(v) => actions.setSettings({ textSize: v })} options={[{ id: 0, label: 'Small' }, { id: 1, label: 'Default' }, { id: 2, label: 'Large' }, { id: 3, label: 'Extra large' }]} />
        </Row>
        <Row title="Motion" hint="Reduced motion turns off animations and transitions. Timed exercises still present items one at a time.">
          <Choice label="Motion" value={set.motion} onChange={(v) => actions.setSettings({ motion: v })} options={[{ id: 'system', label: 'Follow system' }, { id: 'reduced', label: 'Reduced' }, { id: 'full', label: 'Full' }]} />
        </Row>
        <p className="mt-5 text-sm leading-relaxed text-mut">Every exercise can be completed with the keyboard: number keys select answers, Enter confirms, arrow keys and Space work in the speed tasks. Figures carry text descriptions for screen readers, and results are never signalled by colour alone.</p>
      </Card>

      <Card className="mt-6 p-5 sm:p-6" as="section">
        <h2 className="mb-5 text-sm font-medium uppercase tracking-[0.14em] text-mut">Your data</h2>
        <Note>NEUROX needs no account. Your progress is stored only in this browser (local storage). Nothing is sent to a server, and there is no tracking or advertising. To continue on another device, export a backup here and import it there.</Note>
        <Row title="Export a backup" hint="A file or code containing your full progress.">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={download}><Download size={15} aria-hidden />Download file</Button>
            <Button variant="secondary" size="sm" onClick={copy}><Copy size={15} aria-hidden />Copy code</Button>
          </div>
        </Row>
        <div className="border-t border-line py-5">
          <h3 className="font-medium">Import a backup</h3>
          <p className="mt-0.5 text-sm text-mut">Paste a backup code or choose a backup file. This replaces the progress in this browser.</p>
          <label className="sr-only" htmlFor="import">Backup code</label>
          <textarea id="import" value={code} onChange={(e) => setCode(e.target.value)} rows={3} spellCheck={false} placeholder='{"v":1, …}' className="mt-3 w-full rounded-lg border border-line2 bg-s2 p-3 font-mono text-xs outline-none placeholder:text-dim focus:border-brand" />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" disabled={!code.trim()} onClick={() => setConfirm('import')}><Upload size={15} aria-hidden />Import</Button>
            <Button variant="secondary" size="sm" onClick={() => file.current?.click()}>Choose file…</Button>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCode(await f.text()); e.target.value = '' }} />
          </div>
        </div>
        <Row title="Reset all progress" hint="Deletes every level, score, streak and achievement from this browser. This cannot be undone.">
          <Button variant="danger" size="sm" onClick={() => setConfirm('reset')}>Reset…</Button>
        </Row>
        <p className="mt-4 min-h-5 text-sm text-[#9db9ff]" role="status">{msg}</p>
      </Card>

      {confirm && (
        <Dialog title={confirm === 'reset' ? 'Reset all progress?' : 'Replace your progress?'} onClose={() => setConfirm(null)}>
          <p className="mt-2 text-sm leading-relaxed text-mut">{confirm === 'reset' ? 'All levels, scores, streaks and achievements in this browser will be deleted permanently. Export a backup first if you might want them back.' : 'The progress currently in this browser will be replaced by the imported backup.'}</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" autoFocus onClick={() => setConfirm(null)}>Cancel</Button>
            {confirm === 'reset' ? <Button variant="danger" onClick={() => { actions.reset(); setConfirm(null); setMsg('All progress has been reset.') }}>Delete everything</Button> : <Button onClick={doImport}>Replace</Button>}
          </div>
        </Dialog>
      )}
    </div>
  )
}
