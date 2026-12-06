import { useId, useState, type ReactNode } from 'react'

const INK = { grid: '#ffffff12', axis: '#ffffff24', label: '#9aa1b0', brand: '#5b8cff', brand2: '#8b5cf6' }

function Tip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line2 bg-s4 px-2.5 py-1.5 text-xs shadow-xl" style={{ left: `${x}%`, top: `${y}%`, marginTop: -8 }}>
      {children}
    </div>
  )
}

/* ---------- Radar: one series across the nine skills ---------- */

export function RadarChart({ axes, max = 100 }: { axes: { label: string; value: number; note?: string }[]; max?: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const id = useId()
  const n = axes.length, R = 100, cx = 160, cy = 138
  const pt = (i: number, r: number): [number, number] => {
    const a = (-90 + (360 / n) * i) * (Math.PI / 180)
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  }
  const ring = (f: number) => axes.map((_, i) => pt(i, R * f).join(',')).join(' ')
  const shape = axes.map((a, i) => pt(i, R * Math.max(0.02, Math.min(1, a.value / max))).join(',')).join(' ')
  return (
    <div className="relative mx-auto w-full max-w-[26rem]">
      <svg viewBox="0 0 320 276" className="block w-full" role="img" aria-label={'Training performance scores by skill: ' + axes.map((a) => `${a.label} ${Math.round(a.value)}`).join(', ')}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={INK.brand} stopOpacity="0.5" />
            <stop offset="1" stopColor={INK.brand2} stopOpacity="0.35" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => <polygon key={f} points={ring(f)} fill="none" stroke={f === 1 ? INK.axis : INK.grid} strokeWidth="1" />)}
        {axes.map((_, i) => { const [x, y] = pt(i, R); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke={INK.grid} strokeWidth="1" /> })}
        {[25, 50, 75].map((v) => <text key={v} x={cx + 3} y={cy - (R * v) / 100 + 3} fontSize="8" fill="#737a8a">{v}</text>)}
        <polygon points={shape} fill={`url(#${id})`} stroke={INK.brand} strokeWidth="2" strokeLinejoin="round" />
        {axes.map((a, i) => {
          const [x, y] = pt(i, R * Math.max(0.02, Math.min(1, a.value / max)))
          const [lx, ly] = pt(i, R + 16)
          const anchor = Math.abs(lx - cx) < 12 ? 'middle' : lx > cx ? 'start' : 'end'
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={hover === i ? 5 : 3.5} fill="#0b0d12" stroke={INK.brand} strokeWidth="2" />
              <text x={lx} y={ly + 3} textAnchor={anchor} fontSize="10.5" fill={hover === i ? '#eceef3' : INK.label} fontWeight={hover === i ? 600 : 400}>{a.label}</text>
              <circle cx={x} cy={y} r="16" fill="transparent" tabIndex={0} aria-label={`${a.label}: ${Math.round(a.value)}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} style={{ outline: 'none' }} />
            </g>
          )
        })}
      </svg>
      {hover !== null && (() => {
        const [x, y] = pt(hover, R * Math.max(0.02, Math.min(1, axes[hover].value / max)))
        return <Tip x={(x / 320) * 100} y={(y / 276) * 100}><span className="font-medium">{axes[hover].label}</span> <span className="tnum text-[#9db9ff]">{Math.round(axes[hover].value)}</span>{axes[hover].note && <span className="text-mut"> · {axes[hover].note}</span>}</Tip>
      })()}
    </div>
  )
}

/* ---------- Bars: one measure per day ---------- */

const niceMax = (m: number) => {
  if (m <= 5) return 5
  const p = 10 ** Math.floor(Math.log10(m))
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((v) => v >= m) ?? m
}

export function BarChart({ data, unit, format = (v) => String(Math.round(v)), goal, yMax }: { data: { label: string; value: number | null }[]; unit: string; format?: (v: number) => string; goal?: number; yMax?: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 600, H = 200, L = 34, B = 22, T = 8
  const max = yMax ?? niceMax(Math.max(goal ?? 0, ...data.map((d) => d.value ?? 0)))
  const iw = (W - L) / data.length
  const bw = Math.min(26, iw - 2)
  const y = (v: number) => T + (H - T - B) * (1 - v / max)
  const every = Math.ceil(data.length / 7)
  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${unit} per day: ` + data.map((d) => `${d.label} ${d.value === null ? 'no data' : format(d.value)}`).join(', ')}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W} y1={y(max * f)} y2={y(max * f)} stroke={f === 0 ? INK.axis : INK.grid} strokeWidth="1" />
            <text x={L - 6} y={y(max * f) + 3.5} textAnchor="end" fontSize="10" fill={INK.label}>{format(max * f)}</text>
          </g>
        ))}
        {goal !== undefined && goal <= max && (
          <g>
            <line x1={L} x2={W} y1={y(goal)} y2={y(goal)} stroke="#9aa1b0" strokeWidth="1" strokeDasharray="3 3" />
            <text x={L + 4} y={y(goal) - 4} fontSize="10" fill={INK.label} stroke="#0b0d12" strokeWidth="3" paintOrder="stroke">daily goal</text>
          </g>
        )}
        {data.map((d, i) => {
          const x = L + iw * i + (iw - bw) / 2
          const v = d.value ?? 0
          const h = Math.max(v > 0 ? 2 : 0, y(0) - y(v))
          return (
            <g key={i}>
              {v > 0 && <path d={`M${x},${y(0)}V${y(0) - h + Math.min(4, h)}Q${x},${y(0) - h} ${x + Math.min(4, bw / 2)},${y(0) - h}H${x + bw - Math.min(4, bw / 2)}Q${x + bw},${y(0) - h} ${x + bw},${y(0) - h + Math.min(4, h)}V${y(0)}Z`} fill={hover === i ? '#8fb2ff' : INK.brand} />}
              {i % every === 0 && <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="10" fill={INK.label}>{d.label}</text>}
              <rect x={L + iw * i} y={T} width={iw} height={H - T - B} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
            </g>
          )
        })}
      </svg>
      {hover !== null && <Tip x={((L + iw * hover + iw / 2) / W) * 100} y={(y(data[hover].value ?? 0) / H) * 100}><span className="text-mut">{data[hover].label}</span> <span className="tnum font-medium">{data[hover].value === null ? 'no training' : `${format(data[hover].value!)} ${unit}`}</span></Tip>}
    </div>
  )
}

/* ---------- Line: one score over attempts ---------- */

export function LineChart({ data, max = 100, unit = '' }: { data: { label: string; value: number }[]; max?: number; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 600, H = 190, L = 34, B = 22, T = 10, Rm = 12
  const x = (i: number) => (data.length === 1 ? (L + W - Rm) / 2 : L + ((W - L - Rm) * i) / (data.length - 1))
  const y = (v: number) => T + (H - T - B) * (1 - v / max)
  const every = Math.ceil(data.length / 6)
  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={'Scores over time: ' + data.map((d) => `${d.label} ${d.value}${unit}`).join(', ')}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W} y1={y(max * f)} y2={y(max * f)} stroke={f === 0 ? INK.axis : INK.grid} strokeWidth="1" />
            <text x={L - 6} y={y(max * f) + 3.5} textAnchor="end" fontSize="10" fill={INK.label}>{Math.round(max * f)}</text>
          </g>
        ))}
        {data.length > 1 && <polyline points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')} fill="none" stroke={INK.brand} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(d.value)} r={hover === i ? 5.5 : 4} fill="#0b0d12" stroke={INK.brand} strokeWidth="2" />
            {i % every === 0 && <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill={INK.label}>{d.label}</text>}
            <rect x={x(i) - 18} y={T} width="36" height={H - T - B} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
          </g>
        ))}
        {data.length > 0 && <text x={x(data.length - 1)} y={y(data[data.length - 1].value) - 10} textAnchor="end" fontSize="11" fontWeight="600" fill="#eceef3">{data[data.length - 1].value}{unit}</text>}
      </svg>
      {hover !== null && <Tip x={(x(hover) / W) * 100} y={(y(data[hover].value) / H) * 100}><span className="text-mut">{data[hover].label}</span> <span className="tnum font-medium">{data[hover].value}{unit}</span></Tip>}
    </div>
  )
}

/* ---------- Gauge and ring: single headline values ---------- */

export function Gauge({ value, label, sub }: { value: number; label: string; sub?: string }) {
  const id = useId()
  const v = Math.max(0, Math.min(100, value))
  const r = 80, c = Math.PI * r
  return (
    <div className="relative mx-auto w-full max-w-[17rem]">
      <svg viewBox="0 0 200 116" className="block w-full" role="img" aria-label={`${label}: ${Math.round(v)} out of 100`}>
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            <stop offset="0" stopColor={INK.brand} />
            <stop offset="1" stopColor={INK.brand2} />
          </linearGradient>
        </defs>
        <path d="M20 104A80 80 0 0 1 180 104" fill="none" stroke="#212633" strokeWidth="12" strokeLinecap="round" />
        <path d="M20 104A80 80 0 0 1 180 104" fill="none" stroke={`url(#${id})`} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} style={{ transition: 'stroke-dasharray .6s ease' }} />
        <text x="20" y="116" textAnchor="middle" fontSize="9" fill="#737a8a">0</text>
        <text x="180" y="116" textAnchor="middle" fontSize="9" fill="#737a8a">100</text>
      </svg>
      <div className="absolute inset-x-0 bottom-1 text-center">
        <div className="tnum text-[2.4rem] font-semibold leading-none tracking-tight">{Math.round(v)}</div>
        <div className="mt-1 text-xs text-mut">{sub ?? label}</div>
      </div>
    </div>
  )
}

export function Ring({ value, size = 88, children, label }: { value: number; size?: number; children?: ReactNode; label: string }) {
  const id = useId()
  const v = Math.max(0, Math.min(1, value)), r = 42, c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="block h-full w-full -rotate-90" role="img" aria-label={`${label}: ${Math.round(v * 100)}%`}>
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            <stop offset="0" stopColor={INK.brand} />
            <stop offset="1" stopColor={INK.brand2} />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="#212633" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={v >= 1 ? '#34d399' : `url(#${id})`} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} style={{ transition: 'stroke-dasharray .6s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}
