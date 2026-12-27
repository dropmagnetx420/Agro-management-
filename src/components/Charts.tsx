import { useId, useState } from 'react'

export interface SeriesPoint { label: string; a: number; b?: number }

const fmtShort = (v: number) =>
  Math.abs(v) >= 100000 ? `${(v / 100000).toFixed(1)}L` : Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v))

/** Grouped bar chart (income vs expense), animated, pure SVG. */
export function BarChart({ data, aLabel, bLabel, height = 260 }: {
  data: SeriesPoint[]; aLabel: string; bLabel?: string; height?: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const gid = useId().replace(/[:]/g, '')
  const W = 720, H = height, padL = 46, padB = 30, padT = 16
  const max = Math.max(...data.flatMap((d) => [d.a, d.b || 0]), 1) * 1.14
  const innerW = W - padL - 12
  const innerH = H - padB - padT
  const slot = innerW / Math.max(data.length, 1)
  const bw = Math.min(bLabel ? slot * 0.3 : slot * 0.52, 24)
  const y = (v: number) => padT + innerH - (v / max) * innerH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f)
  const base = padT + innerH
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs font-bold text-stone-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-b from-emerald-400 to-emerald-700" />{aLabel}</span>
        {bLabel && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-b from-harvest-300 to-harvest-600" />{bLabel}</span>}
        <span className={`ml-auto rounded-full px-3 py-1 text-[12px] font-extrabold transition ${hover !== null && data[hover] ? 'bg-forest-950 text-white' : 'bg-forest-50 text-forest-800'}`}>
          {hover !== null && data[hover]
            ? `${data[hover].label}: ৳${data[hover].a.toLocaleString('en-IN')}${bLabel ? ` · ৳${(data[hover].b || 0).toLocaleString('en-IN')}` : ''}`
            : `${aLabel}${bLabel ? ` / ${bLabel}` : ''}`}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={aLabel}>
        <defs>
          <linearGradient id={`ga-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" /><stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id={`gb-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fcd34d" /><stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        {ticks.map((tv, i) => (
          <g key={i}>
            <line x1={padL} x2={W - 12} y1={y(tv)} y2={y(tv)} stroke="#e3dcc6" strokeDasharray={i ? '3 5' : ''} />
            <text x={padL - 7} y={y(tv) + 4} textAnchor="end" fontSize="11" fontWeight="600" fill="#8a958c">{fmtShort(tv)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2
          const active = hover === i
          const dim = hover !== null && !active
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ cursor: 'pointer' }}>
              <rect x={padL + slot * i + 2} y={padT - 6} width={slot - 4} height={innerH + 12} fill={active ? 'rgba(47,129,87,.09)' : 'transparent'} rx="10" />
              <rect x={bLabel ? cx - bw - 2.5 : cx - bw / 2} y={y(d.a)} width={bw} height={Math.max(base - y(d.a), 3)} rx="5"
                fill={`url(#ga-${gid})`} opacity={dim ? 0.35 : 1}
                style={{ transformOrigin: `${cx}px ${base}px`, animation: `growBar .8s cubic-bezier(.22,.8,.3,1) ${i * 45}ms both`, transition: 'opacity .2s' }} />
              {bLabel && (
                <rect x={cx + 2.5} y={y(d.b || 0)} width={bw} height={Math.max(base - y(d.b || 0), 3)} rx="5"
                  fill={`url(#gb-${gid})`} opacity={dim ? 0.35 : 1}
                  style={{ transformOrigin: `${cx}px ${base}px`, animation: `growBar .8s cubic-bezier(.22,.8,.3,1) ${i * 45 + 60}ms both`, transition: 'opacity .2s' }} />
              )}
              <text x={cx} y={H - 9} textAnchor="middle" fontSize="11.5" fontWeight={active ? '800' : '600'} fill={active ? '#0e3322' : '#62766b'}>{d.label}</text>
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
  const colors = [
    'linear-gradient(90deg,#34d399,#047857)', 'linear-gradient(90deg,#fcd34d,#d97706)',
    'linear-gradient(90deg,#a3e635,#4d7c0f)', 'linear-gradient(90deg,#2dd4bf,#0f766e)',
    'linear-gradient(90deg,#fbbf24,#a16207)',
  ]
  return (
    <div className="space-y-4">
      {data.map((d, i) => (
        <div key={d.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="font-bold text-stone-700">{d.label}</span>
            <span className={`tnum font-extrabold ${d.value < 0 ? 'text-red-600' : 'text-emerald-800'}`}>{format(d.value)}</span>
          </div>
          <div className="h-3.5 overflow-hidden rounded-full bg-forest-950/[.06] shadow-inner">
            <div className="h-full rounded-full"
              style={{
                width: `${Math.max((Math.abs(d.value) / max) * 100, 2)}%`,
                background: d.value < 0 ? 'linear-gradient(90deg,#f87171,#dc2626)' : colors[i % colors.length],
                transition: `width 1s cubic-bezier(.22,.8,.3,1) ${i * 90}ms`,
              }} />
          </div>
        </div>
      ))}
      {data.length === 0 && <p className="text-sm text-stone-500">—</p>}
    </div>
  )
}

/** Smooth area/line chart with gradient fill, draw-in animation and hover. */
export function AreaChart({ data, height = 240, color = '#059669' }: { data: SeriesPoint[]; height?: number; color?: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const gid = useId().replace(/[:]/g, '')
  const W = 720, H = height, padL = 46, padB = 30, padT = 18
  const vals = data.map((d) => d.a)
  const max = Math.max(...vals, 1) * 1.18
  const min = Math.min(...vals, 0)
  const innerW = W - padL - 16
  const innerH = H - padB - padT
  const x = (i: number) => padL + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const y = (v: number) => padT + innerH - ((v - min) / (max - min || 1)) * innerH
  // smooth curve (catmull-rom -> bezier)
  const pts = data.map((d, i) => [x(i), y(d.a)] as const)
  let line = pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6
    line += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  const area = pts.length ? `${line} L${x(data.length - 1)},${padT + innerH} L${x(0)},${padT + innerH} Z` : ''
  return (
    <div>
      <div className="mb-1 flex min-h-6 items-center justify-end">
        {hover !== null && data[hover] && (
          <span className="rounded-full bg-forest-950 px-3 py-1 text-[12px] font-extrabold text-white">
            {data[hover].label}: ৳{data[hover].a.toLocaleString('en-IN')}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
        <defs>
          <linearGradient id={`ar-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.38" />
            <stop offset="60%" stopColor={color} stopOpacity="0.12" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`ln-${gid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2f8157" /><stop offset="70%" stopColor={color} /><stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => {
          const v = min + (max - min) * f
          return (
            <g key={f}>
              <line x1={padL} x2={W - 16} y1={y(v)} y2={y(v)} stroke="#e3dcc6" strokeDasharray="3 5" />
              <text x={padL - 7} y={y(v) + 4} textAnchor="end" fontSize="11" fontWeight="600" fill="#8a958c">{fmtShort(v)}</text>
            </g>
          )
        })}
        <path d={area} fill={`url(#ar-${gid})`} style={{ animation: 'fadeIn 1.1s ease .35s both' }} />
        <path d={line} fill="none" stroke={`url(#ln-${gid})`} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
          style={{ strokeDasharray: 1600, ['--dash' as string]: 1600, animation: 'drawLine 1.5s cubic-bezier(.4,0,.2,1) both' }} />
        {data.map((d, i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ cursor: 'pointer' }}>
            <rect x={x(i) - innerW / Math.max(data.length, 1) / 2} y={padT - 8} width={innerW / Math.max(data.length, 1)} height={innerH + 16} fill="transparent" />
            {hover === i && <line x1={x(i)} x2={x(i)} y1={padT - 4} y2={padT + innerH} stroke={color} strokeDasharray="3 4" opacity="0.5" />}
            <circle cx={x(i)} cy={y(d.a)} r={hover === i ? 6 : 3.8} fill="#fff" stroke={color} strokeWidth="2.6"
              style={{ transition: 'r .18s ease', animation: `fadeIn .4s ease ${0.5 + i * 0.06}s both` }} />
            <text x={x(i)} y={H - 9} textAnchor="middle" fontSize="11.5" fontWeight={hover === i ? '800' : '600'} fill={hover === i ? '#0e3322' : '#62766b'}>{d.label}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}
