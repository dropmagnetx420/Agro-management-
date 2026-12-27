import { useState } from 'react'

export interface SeriesPoint { label: string; a: number; b?: number }

const fmtShort = (v: number) =>
  Math.abs(v) >= 100000 ? `${(v / 100000).toFixed(1)}L` : Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v))

/** Grouped bar chart (income vs expense), pure SVG. */
export function BarChart({ data, aLabel, bLabel, height = 240 }: {
  data: SeriesPoint[]; aLabel: string; bLabel?: string; height?: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 720, H = height, padL = 44, padB = 28, padT = 14
  const max = Math.max(...data.flatMap((d) => [d.a, d.b || 0]), 1) * 1.12
  const innerW = W - padL - 10
  const innerH = H - padB - padT
  const slot = innerW / Math.max(data.length, 1)
  const bw = Math.min(bLabel ? slot * 0.32 : slot * 0.55, 26)
  const y = (v: number) => padT + innerH - (v / max) * innerH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f)
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />{aLabel}</span>
        {bLabel && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />{bLabel}</span>}
        {hover !== null && data[hover] && (
          <span className="ml-auto text-stone-800">
            {data[hover].label}: ৳{data[hover].a.toLocaleString('en-IN')}
            {bLabel ? ` · ৳${(data[hover].b || 0).toLocaleString('en-IN')}` : ''}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={aLabel}>
        {ticks.map((tv, i) => (
          <g key={i}>
            <line x1={padL} x2={W - 10} y1={y(tv)} y2={y(tv)} stroke="#e7e2d4" strokeDasharray={i ? '3 4' : ''} />
            <text x={padL - 6} y={y(tv) + 4} textAnchor="end" fontSize="11" fill="#8a958c">{fmtShort(tv)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2
          const active = hover === i
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={padL + slot * i} y={padT} width={slot} height={innerH} fill={active ? '#f0f7f2' : 'transparent'} rx="6" />
              <rect x={bLabel ? cx - bw - 2 : cx - bw / 2} y={y(d.a)} width={bw} height={Math.max(padT + innerH - y(d.a), 2)} rx="4" fill="#059669" opacity={active ? 1 : 0.88} />
              {bLabel && (
                <rect x={cx + 2} y={y(d.b || 0)} width={bw} height={Math.max(padT + innerH - y(d.b || 0), 2)} rx="4" fill="#f59e0b" opacity={active ? 1 : 0.9} />
              )}
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="11.5" fill="#62766b">{d.label}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/** Horizontal bars for sector profit. */
export function HBars({ data, format }: { data: { label: string; value: number }[]; format: (v: number) => string }) {
  const max = Math.max(...data.map((d) => Math.abs(d.value)), 1)
  const colors = ['#059669', '#f59e0b', '#65a30d', '#0d9488', '#a16207']
  return (
    <div className="space-y-4">
      {data.map((d, i) => (
        <div key={d.label}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span className="font-semibold text-stone-700">{d.label}</span>
            <span className={`font-bold ${d.value < 0 ? 'text-red-600' : 'text-emerald-800'}`}>{format(d.value)}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.max((Math.abs(d.value) / max) * 100, 2)}%`, background: d.value < 0 ? '#dc2626' : colors[i % colors.length] }}
            />
          </div>
        </div>
      ))}
      {data.length === 0 && <p className="text-sm text-stone-500">—</p>}
    </div>
  )
}

/** Area/line chart for monthly profit. */
export function AreaChart({ data, height = 220 }: { data: SeriesPoint[]; height?: number }) {
  const W = 720, H = height, padL = 44, padB = 28, padT = 16
  const vals = data.map((d) => d.a)
  const max = Math.max(...vals, 1) * 1.15
  const min = Math.min(...vals, 0)
  const innerW = W - padL - 14
  const innerH = H - padB - padT
  const x = (i: number) => padL + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const y = (v: number) => padT + innerH - ((v - min) / (max - min || 1)) * innerH
  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.a).toFixed(1)}`).join(' ')
  const area = `${line} L${x(data.length - 1)},${padT + innerH} L${x(0)},${padT + innerH} Z`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
      {[0, 0.5, 1].map((f) => {
        const v = min + (max - min) * f
        return (
          <g key={f}>
            <line x1={padL} x2={W - 14} y1={y(v)} y2={y(v)} stroke="#e7e2d4" strokeDasharray="3 4" />
            <text x={padL - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#8a958c">{fmtShort(v)}</text>
          </g>
        )
      })}
      <path d={area} fill="rgba(5,150,105,.14)" />
      <path d={line} fill="none" stroke="#059669" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.a)} r="3.6" fill="#fff" stroke="#059669" strokeWidth="2.2" />
          <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11.5" fill="#62766b">{d.label}</text>
        </g>
      ))}
    </svg>
  )
}
