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
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-b from-brand-300 to-brand-600" />{aLabel}</span>
        {bLabel && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-b from-honey-300 to-honey-600" />{bLabel}</span>}
        <span className={`ml-auto rounded-full px-3 py-1 text-[12px] font-extrabold transition ${hover !== null && data[hover] ? 'bg-brand-950 text-white' : 'bg-brand-50 text-brand-800'}`}>
          {hover !== null && data[hover]
            ? `${data[hover].label}: ৳${data[hover].a.toLocaleString('en-IN')}${bLabel ? ` · ৳${(data[hover].b || 0).toLocaleString('en-IN')}` : ''}`
            : `${aLabel}${bLabel ? ` / ${bLabel}` : ''}`}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={aLabel}>
        <defs>
          <linearGradient id={`ga-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8A87C" /><stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id={`gb-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCD34D" /><stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        {ticks.map((tv, i) => (
          <g key={i}>
            <line x1={padL} x2={W - 12} y1={y(tv)} y2={y(tv)} stroke="#E2D8C9" strokeDasharray={i ? '3 5' : ''} />
            <text x={padL - 7} y={y(tv) + 4} textAnchor="end" fontSize="11" fontWeight="600" fill="#78716C">{fmtShort(tv)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2
          const active = hover === i
          const dim = hover !== null && !active
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ cursor: 'pointer' }}>
              <rect x={padL + slot * i + 2} y={padT - 6} width={slot - 4} height={innerH + 12} fill={active ? 'rgba(196,99,63,.09)' : 'transparent'} rx="10" />
              <rect x={bLabel ? cx - bw - 2.5 : cx - bw / 2} y={y(d.a)} width={bw} height={Math.max(base - y(d.a), 3)} rx="5"
                fill={`url(#ga-${gid})`} opacity={dim ? 0.35 : 1}
                style={{ transformOrigin: `${cx}px ${base}px`, animation: `growBar .8s cubic-bezier(.22,.8,.3,1) ${i * 45}ms both`, transition: 'opacity .2s' }} />
              {bLabel && (
                <rect x={cx + 2.5} y={y(d.b || 0)} width={bw} height={Math.max(base - y(d.b || 0), 3)} rx="5"
                  fill={`url(#gb-${gid})`} opacity={dim ? 0.35 : 1}
                  style={{ transformOrigin: `${cx}px ${base}px`, animation: `growBar .8s cubic-bezier(.22,.8,.3,1) ${i * 45 + 60}ms both`, transition: 'opacity .2s' }} />
              )}
              <text x={cx} y={H - 9} textAnchor="middle" fontSize="11.5" fontWeight={active ? '800' : '600'} fill={active ? '#1C1917' : '#57534E'}>{d.label}</text>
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
    'linear-gradient(90deg,#D9A05B,#9A3412)', 'linear-gradient(90deg,#FCD34D,#B45309)',
    'linear-gradient(90deg,#A8A29E,#57534E)', 'linear-gradient(90deg,#E8DCC3,#92400E)',
    'linear-gradient(90deg,#FBBF24,#92400E)',
  ]
  return (
    <div className="space-y-4">
      {data.map((d, i) => (
        <div key={d.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="font-bold text-stone-700">{d.label}</span>
            <span className={`tnum font-extrabold ${d.value < 0 ? 'text-red-600' : 'text-success'}`}>{format(d.value)}</span>
          </div>
          <div className="h-3.5 overflow-hidden rounded-full bg-brand-950/[.06] shadow-inner">
            <div className="h-full rounded-full"
              style={{
                width: `${Math.max((Math.abs(d.value) / max) * 100, 2)}%`,
                background: d.value < 0 ? 'linear-gradient(90deg,#E5735F,#C0392B)' : colors[i % colors.length],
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
export function AreaChart({ data, height = 240, color = '#F59E0B' }: { data: SeriesPoint[]; height?: number; color?: string }) {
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
          <span className="rounded-full bg-brand-950 px-3 py-1 text-[12px] font-extrabold text-white">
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
            <stop offset="0%" stopColor="#C2410C" /><stop offset="70%" stopColor={color} /><stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => {
          const v = min + (max - min) * f
          return (
            <g key={f}>
              <line x1={padL} x2={W - 16} y1={y(v)} y2={y(v)} stroke="#E2D8C9" strokeDasharray="3 5" />
              <text x={padL - 7} y={y(v) + 4} textAnchor="end" fontSize="11" fontWeight="600" fill="#78716C">{fmtShort(v)}</text>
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
            <text x={x(i)} y={H - 9} textAnchor="middle" fontSize="11.5" fontWeight={hover === i ? '800' : '600'} fill={hover === i ? '#1C1917' : '#57534E'}>{d.label}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export interface ComboPoint { label: string; income: number; expense: number; profit: number }

/** Income/expense bars with a profit line on top — professional combo chart. */
export function ComboChart({ data, labels, format, height = 280 }: {
  data: ComboPoint[]
  labels: { income: string; expense: string; profit: string }
  format: (v: number) => string
  height?: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const gid = useId().replace(/[:]/g, '')
  const W = 720, H = height, padL = 52, padB = 32, padT = 18
  const vals = data.flatMap((d) => [d.income, d.expense, d.profit])
  const max = Math.max(...vals, 1) * 1.16
  const min = Math.min(...vals, 0)
  const innerW = W - padL - 14
  const innerH = H - padB - padT
  const slot = innerW / Math.max(data.length, 1)
  const bw = Math.min(slot * 0.3, 22)
  const y = (v: number) => padT + innerH - ((v - min) / (max - min || 1)) * innerH
  const base = y(0)
  const cx = (i: number) => padL + slot * i + slot / 2
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${cx(i).toFixed(1)},${y(d.profit).toFixed(1)}`).join(' ')
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => min + (max - min) * f)
  const labelEvery = data.length > 14 ? Math.ceil(data.length / 10) : 1
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-stone-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-b from-[#E8A87C] to-brand-600" />{labels.income}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-b from-honey-300 to-honey-600" />{labels.expense}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-[3px] w-5 rounded-full bg-brand-950" />{labels.profit}</span>
        <span className={`ml-auto rounded-full px-3 py-1 text-[12px] font-extrabold transition ${hover !== null && data[hover] ? 'bg-brand-950 text-white' : 'bg-brand-50 text-brand-800'}`}>
          {hover !== null && data[hover]
            ? `${data[hover].label} · ${labels.income} ${format(data[hover].income)} · ${labels.expense} ${format(data[hover].expense)} · ${labels.profit} ${format(data[hover].profit)}`
            : labels.profit}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${labels.income} / ${labels.expense} / ${labels.profit}`}>
        <defs>
          <linearGradient id={`ci-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8A87C" /><stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id={`ce-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCD34D" /><stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        {ticks.map((tv, i) => (
          <g key={i}>
            <line x1={padL} x2={W - 14} y1={y(tv)} y2={y(tv)} stroke="#E2D8C9" strokeDasharray={i ? '3 5' : ''} />
            <text x={padL - 7} y={y(tv) + 4} textAnchor="end" fontSize="11" fontWeight="600" fill="#78716C">{format(tv)}</text>
          </g>
        ))}
        <line x1={padL} x2={W - 14} y1={base} y2={base} stroke="#C9BBA3" strokeWidth="1.4" />
        {data.map((d, i) => {
          const active = hover === i
          const dim = hover !== null && !active
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              onTouchStart={() => setHover(i)} style={{ cursor: 'pointer' }}>
              <rect x={padL + slot * i + 1} y={padT - 8} width={slot - 2} height={innerH + 14} fill={active ? 'rgba(196,99,63,.09)' : 'transparent'} rx="10" />
              <rect x={cx(i) - bw - 2} y={Math.min(y(d.income), base)} width={bw} height={Math.max(Math.abs(base - y(d.income)), 3)} rx="5"
                fill={`url(#ci-${gid})`} opacity={dim ? 0.35 : 1}
                style={{ transformOrigin: `${cx(i)}px ${base}px`, animation: `growBar .8s cubic-bezier(.22,.8,.3,1) ${i * 40}ms both`, transition: 'opacity .2s' }} />
              <rect x={cx(i) + 2} y={Math.min(y(d.expense), base)} width={bw} height={Math.max(Math.abs(base - y(d.expense)), 3)} rx="5"
                fill={`url(#ce-${gid})`} opacity={dim ? 0.35 : 1}
                style={{ transformOrigin: `${cx(i)}px ${base}px`, animation: `growBar .8s cubic-bezier(.22,.8,.3,1) ${i * 40 + 50}ms both`, transition: 'opacity .2s' }} />
              {(i % labelEvery === 0 || active) && (
                <text x={cx(i)} y={H - 10} textAnchor="middle" fontSize="11.5" fontWeight={active ? '800' : '600'} fill={active ? '#1C1917' : '#57534E'}>{d.label}</text>
              )}
            </g>
          )
        })}
        <path d={line} fill="none" stroke="#1C1917" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"
          style={{ strokeDasharray: 1800, ['--dash' as string]: 1800, animation: 'drawLine 1.4s cubic-bezier(.4,0,.2,1) .2s both' }} />
        {data.map((d, i) => (
          <circle key={i} cx={cx(i)} cy={y(d.profit)} r={hover === i ? 6 : 3.6} fill="#fff" stroke="#1C1917" strokeWidth="2.4"
            style={{ transition: 'r .18s ease', animation: `fadeIn .4s ease ${0.4 + i * 0.05}s both` }} />
        ))}
      </svg>
    </div>
  )
}

export interface ProdPoint { label: string; milk: number; eggs: number }

/** Milk (L) + eggs per day, dual-scale lines with legend + tooltip. */
export function ProductionChart({ data, labels, formatNum, height = 240 }: {
  data: ProdPoint[]
  labels: { milk: string; eggs: string }
  formatNum: (v: number) => string
  height?: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const gid = useId().replace(/[:]/g, '')
  const W = 720, H = height, padL = 44, padR = 44, padB = 32, padT = 18
  const innerW = W - padL - padR
  const innerH = H - padB - padT
  const maxMilk = Math.max(...data.map((d) => d.milk), 1) * 1.2
  const maxEggs = Math.max(...data.map((d) => d.eggs), 1) * 1.2
  const x = (i: number) => padL + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const yM = (v: number) => padT + innerH - (v / maxMilk) * innerH
  const yE = (v: number) => padT + innerH - (v / maxEggs) * innerH
  const smooth = (pts: [number, number][]) => {
    let p = pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)]
      p += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
    }
    return p
  }
  const milkLine = smooth(data.map((d, i) => [x(i), yM(d.milk)] as [number, number]))
  const eggLine = smooth(data.map((d, i) => [x(i), yE(d.eggs)] as [number, number]))
  const base = padT + innerH
  const labelEvery = data.length > 14 ? 3 : 2
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-stone-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-[3px] w-5 rounded-full bg-brand-600" />{labels.milk}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-[3px] w-5 rounded-full bg-honey-500" />{labels.eggs}</span>
        <span className={`ml-auto rounded-full px-3 py-1 text-[12px] font-extrabold transition ${hover !== null && data[hover] ? 'bg-brand-950 text-white' : 'bg-brand-50 text-brand-800'}`}>
          {hover !== null && data[hover]
            ? `${data[hover].label} · ${labels.milk} ${formatNum(data[hover].milk)} · ${labels.eggs} ${formatNum(data[hover].eggs)}`
            : `${labels.milk} / ${labels.eggs}`}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${labels.milk} / ${labels.eggs}`}>
        <defs>
          <linearGradient id={`pm-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C2410C" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#C2410C" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={padL} x2={W - padR} y1={base - innerH * f} y2={base - innerH * f} stroke="#E2D8C9" strokeDasharray="3 5" />
            <text x={padL - 7} y={base - innerH * f + 4} textAnchor="end" fontSize="11" fontWeight="700" fill="#9A3412">{formatNum(Math.round(maxMilk * f))}</text>
            <text x={W - padR + 7} y={base - innerH * f + 4} fontSize="11" fontWeight="700" fill="#B45309">{formatNum(Math.round(maxEggs * f))}</text>
          </g>
        ))}
        <path d={`${milkLine} L${x(data.length - 1)},${base} L${x(0)},${base} Z`} fill={`url(#pm-${gid})`} style={{ animation: 'fadeIn 1s ease .3s both' }} />
        <path d={milkLine} fill="none" stroke="#C2410C" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
          style={{ strokeDasharray: 1600, ['--dash' as string]: 1600, animation: 'drawLine 1.3s cubic-bezier(.4,0,.2,1) both' }} />
        <path d={eggLine} fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
          style={{ strokeDasharray: 1600, ['--dash' as string]: 1600, animation: 'drawLine 1.3s cubic-bezier(.4,0,.2,1) .15s both' }} />
        {data.map((d, i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onTouchStart={() => setHover(i)} style={{ cursor: 'pointer' }}>
            <rect x={x(i) - innerW / Math.max(data.length, 1) / 2} y={padT - 8} width={innerW / Math.max(data.length, 1)} height={innerH + 14} fill="transparent" />
            {hover === i && <line x1={x(i)} x2={x(i)} y1={padT - 4} y2={base} stroke="#C4633F" strokeDasharray="3 4" opacity="0.55" />}
            <circle cx={x(i)} cy={yM(d.milk)} r={hover === i ? 5.5 : 3.4} fill="#fff" stroke="#C2410C" strokeWidth="2.4" style={{ transition: 'r .18s ease' }} />
            <circle cx={x(i)} cy={yE(d.eggs)} r={hover === i ? 5.5 : 3.4} fill="#fff" stroke="#F59E0B" strokeWidth="2.4" style={{ transition: 'r .18s ease' }} />
            {(i % labelEvery === 0 || hover === i) && (
              <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="11.5" fontWeight={hover === i ? '800' : '600'} fill={hover === i ? '#1C1917' : '#57534E'}>{d.label}</text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}
