import { memo } from 'react'
import type { CellColor, Color, Fig, PaperStep, Shape, Visual } from '../engine/types'
import { COLOR_HEX, describeFig } from '../engine/figures'
import { cx } from '../lib/format'

/* ---------- Figures ---------- */

const poly = (pts: [number, number][]) => 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(',')).join('L') + 'Z'
const ngon = (n: number, r = 1, off = -90) => Array.from({ length: n }, (_, i) => {
  const a = ((off + (360 / n) * i) * Math.PI) / 180
  return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]
})
const UNIT: Record<Shape, [number, number][] | null> = {
  circle: null,
  square: [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]],
  triangle: [[0, -0.95], [0.9, 0.72], [-0.9, 0.72]],
  diamond: [[0, -1], [0.7, 0], [0, 1], [-0.7, 0]],
  pentagon: ngon(5),
  hexagon: ngon(6, 1, 0),
  star: Array.from({ length: 10 }, (_, i) => {
    const a = ((-90 + 36 * i) * Math.PI) / 180, r = i % 2 ? 0.44 : 1.05
    return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]
  }),
  cross: [[-0.3, -0.95], [0.3, -0.95], [0.3, -0.3], [0.95, -0.3], [0.95, 0.3], [0.3, 0.3], [0.3, 0.95], [-0.3, 0.95], [-0.3, 0.3], [-0.95, 0.3], [-0.95, -0.3], [-0.3, -0.3]],
  arrow: [[0, -1], [0.72, -0.08], [0.27, -0.08], [0.27, 1], [-0.27, 1], [-0.27, -0.08], [-0.72, -0.08]],
}
const LAYOUT: Record<number, { r: number; at: [number, number][] }> = {
  1: { r: 33, at: [[50, 50]] },
  2: { r: 18, at: [[28, 50], [72, 50]] },
  3: { r: 16.5, at: [[50, 27], [27, 70], [73, 70]] },
  4: { r: 16, at: [[28, 28], [72, 28], [28, 72], [72, 72]] },
  5: { r: 13.5, at: [[24, 24], [76, 24], [50, 50], [24, 76], [76, 76]] },
  6: { r: 13, at: [[22, 30], [50, 30], [78, 30], [22, 70], [50, 70], [78, 70]] },
}

function ShapePath({ shape, cx: x, cy: y, r, rot, fill, stroke, sw }: { shape: Shape; cx: number; cy: number; r: number; rot: number; fill: string; stroke: string; sw: number }) {
  const pts = UNIT[shape]
  if (!pts) return <circle cx={x} cy={y} r={r * 0.92} fill={fill} stroke={stroke} strokeWidth={sw} />
  return <path d={poly(pts.map(([px, py]) => [px * r, py * r]))} transform={`translate(${x} ${y}) rotate(${rot})`} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
}

export function FigSvg({ fig, title }: { fig: Fig; title?: boolean }) {
  const hex = COLOR_HEX[fig.color]
  const lay = LAYOUT[Math.min(6, Math.max(1, fig.count))]
  const r = lay.r * fig.size
  const pid = `${fig.fill}-${fig.color}`
  const fill = fig.fill === 'solid' ? hex : fig.fill === 'outline' ? 'none' : `url(#${pid})`
  const sw = fig.fill === 'solid' ? 0 : Math.max(2.2, r * 0.13)
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" role="img" aria-label={describeFig(fig)}>
      {title !== false && <title>{describeFig(fig)}</title>}
      {fig.fill === 'striped' && (
        <defs>
          <pattern id={pid} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="3" height="7" fill={hex} />
          </pattern>
        </defs>
      )}
      {fig.fill === 'dotted' && (
        <defs>
          <pattern id={pid} width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="3.5" cy="3.5" r="1.7" fill={hex} />
          </pattern>
        </defs>
      )}
      {lay.at.map(([x, y], i) => (
        <ShapePath key={i} shape={fig.shape} cx={x} cy={y} r={r} rot={fig.rot} fill={fill} stroke={hex} sw={sw} />
      ))}
      {fig.inner && <ShapePath shape={fig.inner.shape} cx={50} cy={50} r={r * 0.4} rot={0} fill={COLOR_HEX[fig.inner.color]} stroke="none" sw={0} />}
    </svg>
  )
}

/* ---------- Cell grids ---------- */

const CELL_FILL: Record<string, string> = { off: '#171b24', on: '#5b8cff', hole: '#06070a' }
const cellFill = (c: CellColor) => CELL_FILL[c] ?? COLOR_HEX[c as Color]

function CellsSvg({ cols, cells }: { cols: number; cells: (CellColor | null)[] }) {
  const rows = Math.ceil(cells.length / cols)
  const paper = cells.every((c) => c === 'white' || c === 'hole')
  const label = paper
    ? `Sheet with holes at ${cells.map((c, i) => (c === 'hole' ? `row ${Math.floor(i / cols) + 1} column ${(i % cols) + 1}` : '')).filter(Boolean).join('; ') || 'no positions'}`
    : `Grid ${cols} by ${rows}: ` + Array.from({ length: rows }, (_, r) => cells.slice(r * cols, r * cols + cols).map((c) => (c === null ? 'missing' : c === 'on' ? 'filled' : c === 'off' ? 'empty' : c === 'hole' ? 'gap' : c)).join(', ')).join('; ')
  return (
    <svg viewBox={`0 0 ${cols * 10} ${rows * 10}`} className="block h-full w-full" role="img" aria-label={label}>
      {paper && <rect x="0.4" y="0.4" width={cols * 10 - 0.8} height={rows * 10 - 0.8} rx="1" fill="#d9dce4" />}
      {cells.map((c, i) => {
        const x = (i % cols) * 10, y = Math.floor(i / cols) * 10
        if (paper) return c === 'hole' ? <circle key={i} cx={x + 5} cy={y + 5} r="2.6" fill="#06070a" /> : null
        if (c === null) return (
          <g key={i}>
            <rect x={x + 0.6} y={y + 0.6} width="8.8" height="8.8" rx="1.4" fill="none" stroke="#5b8cff" strokeWidth="0.5" strokeDasharray="1.4 1.2" />
            <text x={x + 5} y={y + 6.8} textAnchor="middle" fontSize="5" fill="#8fb2ff" fontWeight="600">?</text>
          </g>
        )
        if (c === 'hole') return <rect key={i} x={x + 0.6} y={y + 0.6} width="8.8" height="8.8" rx="1.4" fill="#06070a" stroke="#ffffff30" strokeWidth="0.4" strokeDasharray="1.4 1.2" />
        return <rect key={i} x={x + 0.6} y={y + 0.6} width="8.8" height="8.8" rx="1.4" fill={cellFill(c)} stroke={c === 'off' ? '#ffffff12' : 'none'} strokeWidth="0.4" />
      })}
      {paper && Array.from({ length: cols - 1 }, (_, i) => <line key={i} x1={(i + 1) * 10} y1="1" x2={(i + 1) * 10} y2={rows * 10 - 1} stroke="#00000018" strokeWidth="0.3" />)}
      {paper && Array.from({ length: rows - 1 }, (_, i) => <line key={i} y1={(i + 1) * 10} x1="1" y2={(i + 1) * 10} x2={cols * 10 - 1} stroke="#00000018" strokeWidth="0.3" />)}
    </svg>
  )
}

function PolySvg({ cells, box }: { cells: [number, number][]; box?: number }) {
  const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1])
  const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1
  const B = Math.max(box ?? 0, w, h)
  const ox = (B - w) / 2 - Math.min(...xs), oy = (B - h) / 2 - Math.min(...ys)
  return (
    <svg viewBox={`0 0 ${B * 10} ${B * 10}`} className="block h-full w-full" role="img" aria-label={`Shape made of ${cells.length} squares`}>
      {cells.map(([x, y], i) => (
        <rect key={i} x={(x + ox) * 10 + 0.35} y={(y + oy) * 10 + 0.35} width="9.3" height="9.3" rx="1" fill="#f08a3c" stroke="#ffc48a" strokeWidth="0.35" />
      ))}
    </svg>
  )
}

/* ---------- Isometric cubes ---------- */

const A = 8.66, Bq = 5, C = 10
const P = (x: number, y: number, z: number): [number, number] => [(x + y) * A, (x - y) * Bq - z * C]
const pts = (p: [number, number][]) => p.map((q) => q.join(',')).join(' ')

function VoxelsSvg({ cubes, labels }: { cubes: [number, number, number][]; labels?: boolean }) {
  const sorted = cubes.slice().sort((a, b) => a[0] - a[1] + a[2] - (b[0] - b[1] + b[2]))
  const all = cubes.flatMap(([x, y, z]) => [P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z), P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)])
  const minX = Math.min(...all.map((p) => p[0])) - 2, maxX = Math.max(...all.map((p) => p[0])) + 2
  const minY = Math.min(...all.map((p) => p[1])) - 2, maxY = Math.max(...all.map((p) => p[1])) + (labels ? 13 : 2)
  const mx = Math.max(...cubes.map((c) => c[0])) + 1, my = Math.min(...cubes.map((c) => c[1]))
  const x0 = Math.min(...cubes.map((c) => c[0])), y1 = Math.max(...cubes.map((c) => c[1])) + 1
  const fl = P((x0 + mx) / 2, my, 0), rl = P(mx, (my + y1) / 2, 0)
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className="block h-full w-full" role="img" aria-label={`A solid built from ${cubes.length} cubes, seen from a corner`}>
      {sorted.map(([x, y, z], i) => (
        <g key={i} stroke="#0a1730" strokeWidth="0.45" strokeLinejoin="round">
          <polygon points={pts([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)])} fill="#8fb2ff" />
          <polygon points={pts([P(x, y, z), P(x + 1, y, z), P(x + 1, y, z + 1), P(x, y, z + 1)])} fill="#4c7df0" />
          <polygon points={pts([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)])} fill="#2f55b8" />
        </g>
      ))}
      {labels && (
        <g fontSize="4.2" fill="#9aa1b0" fontWeight="600" letterSpacing="0.4">
          <text x={fl[0] - 6} y={fl[1] + 9} textAnchor="middle">FRONT ↗</text>
          <text x={rl[0] + 6} y={rl[1] + 9} textAnchor="middle">↖ RIGHT</text>
        </g>
      )}
    </svg>
  )
}

/* ---------- Cube nets and cubes ---------- */

const SYM_COLOR = ['#4c9aff', '#2dd4bf', '#f5a524', '#f0527a', '#a78bfa', '#e6e8ee']
const SYM_NAME = ['disc', 'ring', 'square', 'plus', 'cross', 'diamond']
/** Six symbols that look the same after any quarter turn, so face orientation never matters. */
function Sym({ s }: { s: number }) {
  const c = SYM_COLOR[s]
  switch (s) {
    case 0: return <circle cx="5" cy="5" r="2.5" fill={c} />
    case 1: return <circle cx="5" cy="5" r="2.2" fill="none" stroke={c} strokeWidth="1.1" />
    case 2: return <rect x="2.8" y="2.8" width="4.4" height="4.4" fill={c} />
    case 3: return <path d="M5 2.2V7.8M2.2 5H7.8" stroke={c} strokeWidth="1.3" strokeLinecap="round" />
    case 4: return <path d="M3 3L7 7M7 3L3 7" stroke={c} strokeWidth="1.3" strokeLinecap="round" />
    default: return <path d="M5 2.2L7.8 5L5 7.8L2.2 5Z" fill="none" stroke={c} strokeWidth="1.1" strokeLinejoin="round" />
  }
}

function NetSvg({ cells }: { cells: { x: number; y: number; sym?: number }[] }) {
  const minX = Math.min(...cells.map((c) => c.x)), minY = Math.min(...cells.map((c) => c.y))
  const w = Math.max(...cells.map((c) => c.x)) - minX + 1, h = Math.max(...cells.map((c) => c.y)) - minY + 1
  const label = cells.length === 1 && cells[0].sym !== undefined ? SYM_NAME[cells[0].sym % 10] : `Flat pattern of ${cells.length} squares` + (cells[0].sym !== undefined ? ' with symbols' : '')
  return (
    <svg viewBox={`-0.5 -0.5 ${w * 10 + 1} ${h * 10 + 1}`} className="block h-full w-full" role="img" aria-label={label}>
      {cells.map((c, i) => {
        const hi = c.sym !== undefined && c.sym >= 10
        return (
          <g key={i} transform={`translate(${(c.x - minX) * 10} ${(c.y - minY) * 10})`}>
            <rect width="10" height="10" fill={hi ? '#1c2c55' : '#171b24'} stroke={hi ? '#5b8cff' : '#ffffff40'} strokeWidth={hi ? 0.8 : 0.4} />
            {c.sym !== undefined && <Sym s={c.sym % 10} />}
          </g>
        )
      })}
    </svg>
  )
}

function CubeSvg({ faces }: { faces: [number, number, number] }) {
  const m = (o: [number, number], u: [number, number], v: [number, number]) => `matrix(${(u[0] - o[0]) / 10} ${(u[1] - o[1]) / 10} ${(v[0] - o[0]) / 10} ${(v[1] - o[1]) / 10} ${o[0]} ${o[1]})`
  const top = m(P(0, 1, 1), P(1, 1, 1), P(0, 0, 1))
  const left = m(P(0, 0, 1), P(1, 0, 1), P(0, 0, 0))
  const right = m(P(1, 0, 1), P(1, 1, 1), P(1, 0, 0))
  return (
    <svg viewBox="-1.5 -16.5 20.4 23" className="block h-full w-full" role="img" aria-label={`Cube showing ${SYM_NAME[faces[0]]} on top, ${SYM_NAME[faces[1]]} on the left face and ${SYM_NAME[faces[2]]} on the right face`}>
      {[[top, '#222838', faces[0]], [left, '#191e2a', faces[1]], [right, '#12161f', faces[2]]].map(([t, f, s], i) => (
        <g key={i} transform={t as string}>
          <rect width="10" height="10" fill={f as string} stroke="#ffffff45" strokeWidth="0.4" />
          <Sym s={s as number} />
        </g>
      ))}
    </svg>
  )
}

/* ---------- Paper folding ---------- */

function PaperSvg({ step }: { step: PaperStep }) {
  const [x0, y0, x1, y1] = step.rect
  const f = step.fold
  return (
    <svg viewBox="-2 -2 44 44" className="block h-full w-full" role="img" aria-label={step.label}>
      <rect x="0" y="0" width="40" height="40" fill="none" stroke="#ffffff28" strokeWidth="0.5" strokeDasharray="2 1.6" />
      <rect x={x0 * 10} y={y0 * 10} width={(x1 - x0) * 10} height={(y1 - y0) * 10} fill="#d9dce4" stroke="#ffffff" strokeWidth="0.5" />
      {f && (f.axis === 'v'
        ? <line x1={f.at * 10} y1={y0 * 10 - 1.5} x2={f.at * 10} y2={y1 * 10 + 1.5} stroke="#5b8cff" strokeWidth="0.9" strokeDasharray="2 1.2" />
        : <line y1={f.at * 10} x1={x0 * 10 - 1.5} y2={f.at * 10} x2={x1 * 10 + 1.5} stroke="#5b8cff" strokeWidth="0.9" strokeDasharray="2 1.2" />)}
      {f && (() => {
        const cy = ((y0 + y1) / 2) * 10, cxm = ((x0 + x1) / 2) * 10
        const d = f.dir === 'right' ? `M${f.at * 10 - 8} ${cy}H${f.at * 10 + 6}m-3 -3l3 3l-3 3`
          : f.dir === 'left' ? `M${f.at * 10 + 8} ${cy}H${f.at * 10 - 6}m3 -3l-3 3l3 3`
          : f.dir === 'down' ? `M${cxm} ${f.at * 10 - 8}V${f.at * 10 + 6}m-3 -3l3 3l3 -3`
          : `M${cxm} ${f.at * 10 + 8}V${f.at * 10 - 6}m-3 3l3 -3l3 3`
        return <path d={d} fill="none" stroke="#2f55b8" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      })()}
      {step.holes?.map(([x, y], i) => <circle key={i} cx={x * 10 + 5} cy={y * 10 + 5} r="2.6" fill="#06070a" />)}
    </svg>
  )
}

/* ---------- Dispatcher ---------- */

export type VSize = 'opt' | 'md' | 'lg'
const BOX: Record<VSize, string> = { opt: 'w-full max-w-[7.5rem]', md: 'w-full max-w-[14rem]', lg: 'w-full max-w-[19rem]' }

export const VisualView = memo(function VisualView({ v, size = 'lg' }: { v: Visual; size?: VSize }) {
  switch (v.t) {
    case 'fig':
      return <div className={cx('aspect-square', size === 'opt' ? 'w-full max-w-[5.5rem]' : 'w-28')}><FigSvg fig={v.fig} /></div>
    case 'figs': {
      const big = v.cols === 3 && v.frame
      return (
        <div className={cx('grid gap-2', big ? 'w-full max-w-[19rem] rounded-2xl border border-line bg-s2 p-3' : 'w-full max-w-[34rem]')} style={{ gridTemplateColumns: `repeat(${v.cols}, minmax(0, 1fr))` }}>
          {v.figs.map((f, i) => (
            <div key={i} className={cx('flex aspect-square items-center justify-center rounded-xl', f ? 'bg-s3/70' : 'border-2 border-dashed border-brand/60 bg-brand/5')}>
              {f ? <FigSvg fig={f} /> : <span className="text-2xl font-semibold text-[#8fb2ff]" aria-label="missing figure">?</span>}
            </div>
          ))}
        </div>
      )
    }
    case 'cells':
      return <div className={BOX[size]} style={{ aspectRatio: `${v.cols} / ${Math.ceil(v.cells.length / v.cols)}` }}><CellsSvg cols={v.cols} cells={v.cells} /></div>
    case 'poly':
      return <div className={cx('aspect-square', size === 'opt' ? 'w-full max-w-[6rem]' : 'w-40')}><PolySvg cells={v.cells} box={v.box} /></div>
    case 'voxels':
      return <div className={cx('aspect-[5/4]', size === 'opt' ? 'w-full max-w-[9rem]' : 'w-full max-w-[17rem]')}><VoxelsSvg cubes={v.cubes} labels={v.labels} /></div>
    case 'net': {
      const w = Math.max(...v.cells.map((c) => c.x)) - Math.min(...v.cells.map((c) => c.x)) + 1
      const h = Math.max(...v.cells.map((c) => c.y)) - Math.min(...v.cells.map((c) => c.y)) + 1
      const unit = size === 'opt' ? (v.cells.length === 1 ? 3.2 : 1.7) : 3.4
      return <div style={{ width: `${w * unit}rem`, maxWidth: '100%', aspectRatio: `${w} / ${h}` }}><NetSvg cells={v.cells} /></div>
    }
    case 'cube':
      return <div className={cx('aspect-[20/23]', size === 'opt' ? 'w-full max-w-[6.5rem]' : 'w-36')}><CubeSvg faces={v.faces} /></div>
    case 'paper':
      return (
        <ol className="flex flex-wrap items-start justify-center gap-x-3 gap-y-4">
          {v.steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3">
              {i > 0 && <span aria-hidden className="text-dim">→</span>}
              <div className="w-24 sm:w-28">
                <PaperSvg step={s} />
                <p className="mt-1.5 text-center text-xs leading-snug text-mut">{i + 1}. {s.label}</p>
              </div>
            </li>
          ))}
        </ol>
      )
    case 'text': {
      const st = v.style ?? 'big'
      if (st === 'passage') return <p className="max-w-[38rem] rounded-xl border border-line bg-s2 px-5 py-4 text-left text-[1.02rem] leading-[1.75] text-fg">{v.text}</p>
      const cls = st === 'huge' ? 'text-[2.6rem] sm:text-[3.4rem] font-semibold tracking-tight whitespace-pre leading-none'
        : st === 'mono' ? 'font-mono text-[1.35rem] sm:text-[1.7rem] tracking-[0.12em] whitespace-pre leading-[1.7]'
        : st === 'equation' ? 'font-mono text-[1.15rem] sm:text-[1.35rem] whitespace-pre-line leading-[1.9]'
        : 'text-[1.5rem] sm:text-[1.9rem] font-semibold tracking-tight whitespace-pre-line leading-snug'
      return <div className={cx('tnum max-w-full text-center', st === 'huge' ? 'py-1' : 'overflow-x-auto', cls)} style={v.color ? { color: v.color } : undefined}>{v.text}</div>
    }
    case 'table':
      return (
        <table className="tnum min-w-[14rem] border-separate border-spacing-0 overflow-hidden rounded-xl border border-line text-center text-[1.05rem]">
          {v.head && <thead><tr>{v.head.map((h, i) => <th key={i} scope="col" className="bg-s3 px-5 py-2 text-xs font-medium uppercase tracking-wider text-mut">{h}</th>)}</tr></thead>}
          <tbody>
            {v.rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} className={cx('border-t border-line px-5 py-2 font-mono', c === '?' && 'font-semibold text-[#8fb2ff]')}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )
    case 'key':
      return (
        <dl className="flex flex-wrap justify-center gap-1.5 rounded-xl border border-line bg-s2 p-2">
          {v.pairs.map((p, i) => (
            <div key={i} className="flex w-11 flex-col items-center rounded-lg bg-s3 px-1 pb-1 pt-1.5 sm:w-12">
              <dt className="h-7 w-7"><FigSvg fig={p.fig} /></dt>
              <dd className="tnum mt-1 font-mono text-sm font-semibold">{p.label}</dd>
            </div>
          ))}
        </dl>
      )
  }
})
