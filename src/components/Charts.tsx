import { useEffect, useState } from 'react'

export function ChartEmpty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="dash-chart-empty" role="status">
      <svg width="120" height="56" viewBox="0 0 120 56" aria-hidden="true" className="opacity-70">
        {[14, 26, 10, 34, 20, 42].map((h, i) => (
          <rect key={i} x={6 + i * 19} y={50 - h} width="11" height={h} rx="3"
            fill={i % 2 ? '#E7DCCB' : '#FDBA74'} />
        ))}
        <line x1="2" y1="51" x2="118" y2="51" stroke="#E7DCCB" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <p className="font-semibold text-stone-600 text-sm mt-2">{title}</p>
      <p className="text-xs text-stone-400 mt-0.5 max-w-56">{hint}</p>
    </div>
  )
}

export function GroupedBars({ data, labels, format, emptyTitle, emptyHint, hint }: {
  data: { label: string; income: number; expense: number }[]
  labels: [string, string]
  format?: (n: number) => string
  emptyTitle?: string; emptyHint?: string; hint?: string
}) {
  const [sel, setSel] = useState(-1)
  const [mounted, setMounted] = useState(false)
  useEffect(() => { const id = requestAnimationFrame(() => setMounted(true)); return () => cancelAnimationFrame(id) }, [])
  const max = Math.max(0, ...data.flatMap((d) => [d.income, d.expense]))
  if (max === 0 && emptyTitle) return <ChartEmpty title={emptyTitle} hint={emptyHint || ''} />
  const active = sel >= 0 && sel < data.length ? sel : data.length - 1
  const fmt = format || ((n: number) => String(n))
  const d = data[active]
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-stone-500 mb-2">
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-orange-600 inline-block" />{labels[0]}</span>
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-stone-800 inline-block" />{labels[1]}</span>
        {hint && <span className="ml-auto font-medium text-stone-400 hidden sm:inline">{hint}</span>}
      </div>
      {d && (
        <p className="text-sm mb-2 tabular-nums" aria-live="polite">
          <b className="text-stone-800">{d.label}</b>
          <span className="text-orange-700 font-bold"> · {labels[0]} {fmt(d.income)}</span>
          <span className="text-stone-600 font-bold"> · {labels[1]} {fmt(d.expense)}</span>
        </p>
      )}
      <div className="dash-bars" role="group" aria-label={`${labels[0]} / ${labels[1]}`}>
        {data.map((x, i) => (
          <button key={x.label + i} type="button" onClick={() => setSel(i)}
            aria-pressed={i === active} aria-label={`${x.label}: ${labels[0]} ${fmt(x.income)}, ${labels[1]} ${fmt(x.expense)}`}
            className={`dash-bar-col ${i === active ? 'is-active' : ''}`}>
            <span className="dash-bar-pair">
              <span className="dash-bar bg-gradient-to-t from-orange-700 to-orange-500"
                style={{ height: mounted ? `${Math.max(2, (x.income / Math.max(1, max)) * 100)}%` : '2%' }} />
              <span className="dash-bar bg-gradient-to-t from-stone-900 to-stone-500"
                style={{ height: mounted ? `${Math.max(2, (x.expense / Math.max(1, max)) * 100)}%` : '2%' }} />
            </span>
            <span className="dash-bar-label">{x.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const DONUT_COLORS = ['#C2410C', '#EA580C', '#F59E0B', '#78716C', '#44403C', '#FDBA74', '#A8A29E']
export function Donut({ data, centerLabel, format, emptyTitle, emptyHint }: {
  data: { label: string; value: number }[]; centerLabel: string
  format: (n: number) => string; emptyTitle?: string; emptyHint?: string
}) {
  const [sel, setSel] = useState(-1)
  const total = data.reduce((a, d) => a + d.value, 0)
  if (total === 0 && emptyTitle) return <ChartEmpty title={emptyTitle} hint={emptyHint || ''} />
  let acc = 0
  const R = 52, C = 2 * Math.PI * R
  const active = sel >= 0 && data[sel] ? data[sel] : null
  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width="144" height="144" viewBox="0 0 144 144" role="img" aria-label={centerLabel} className="shrink-0 mx-auto sm:mx-0">
        <circle cx="72" cy="72" r={R} fill="none" stroke="#F5EFE6" strokeWidth="17" />
        {total > 0 && data.map((d, i) => {
          const frac = d.value / total; const dash = frac * C; const offset = -acc * C; acc += frac
          return (
            <circle key={d.label} cx="72" cy="72" r={R} fill="none"
              stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
              strokeWidth={sel === i ? 21 : 17}
              strokeDasharray={`${Math.max(0, dash - 2)} ${C}`} strokeDashoffset={offset}
              transform="rotate(-90 72 72)" strokeLinecap="round"
              className="dash-donut-seg" onClick={() => setSel(sel === i ? -1 : i)}>
              <title>{d.label}: {format(d.value)}</title>
            </circle>
          )
        })}
        <text x="72" y="68" textAnchor="middle" fontSize="11" fill="#78716C" fontWeight="600">
          {active ? active.label : centerLabel}
        </text>
        <text x="72" y="90" textAnchor="middle" fontSize="16" fill="#1C1917" fontWeight="700">
          {format(active ? active.value : total)}
        </text>
      </svg>
      <ul className="space-y-1 text-sm flex-1 min-w-40">
        {data.slice(0, 7).map((d, i) => (
          <li key={d.label}>
            <button type="button" onClick={() => setSel(sel === i ? -1 : i)} aria-pressed={sel === i}
              className={`flex items-center gap-2 w-full text-left rounded-lg px-2 py-1.5 min-h-9 transition-colors ${sel === i ? 'bg-orange-50' : 'hover:bg-stone-50'}`}>
              <i className="w-3 h-3 rounded inline-block shrink-0" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              <span className="text-stone-600 flex-1 truncate">{d.label}</span>
              <span className="text-xs font-semibold text-stone-400 tabular-nums">
                {total > 0 ? `${Math.round((d.value / total) * 100)}%` : ''}
              </span>
              <b className="text-stone-800 tabular-nums">{format(d.value)}</b>
            </button>
          </li>
        ))}
        {data.length === 0 && <li className="text-stone-400">—</li>}
      </ul>
    </div>
  )
}

export function Sparkline({ values, color = '#EA580C', height = 36 }: {
  values: number[]; color?: string; height?: number
}) {
  const w = 160, h = height
  const min = Math.min(0, ...values), max = Math.max(1, ...values)
  const X = (i: number) => (values.length < 2 ? w / 2 : (i / (values.length - 1)) * (w - 6) + 3)
  const Y = (v: number) => h - 4 - ((v - min) / Math.max(1, max - min)) * (h - 10)
  const pts = values.map((v, i) => `${X(i)},${Y(v)}`).join(' ')
  const last = values[values.length - 1] ?? 0
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true"
      className="w-full" style={{ height }}>
      {values.length > 1 && <polygon points={`${X(0)},${h} ${pts} ${X(values.length - 1)},${h}`} fill={color} opacity="0.14" />}
      {values.length > 1 && (
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="dash-draw" />
      )}
      {values.length > 0 && <circle cx={X(values.length - 1)} cy={Y(last)} r="3.2" fill={color} stroke="#fff" strokeWidth="1.4" />}
    </svg>
  )
}

export function AreaChart({ data, format, emptyTitle, emptyHint, ariaLabel }: {
  data: { label: string; value: number }[]
  format: (n: number) => string
  emptyTitle?: string; emptyHint?: string; ariaLabel: string
}) {
  const [sel, setSel] = useState(-1)
  if (data.every((d) => d.value === 0) && emptyTitle)
    return <ChartEmpty title={emptyTitle} hint={emptyHint || ''} />
  const w = 340, h = 150, padL = 6, padR = 6, padT = 14, padB = 22
  const min = Math.min(0, ...data.map((d) => d.value)), max = Math.max(1, ...data.map((d) => d.value))
  const X = (i: number) => padL + (data.length < 2 ? 0.5 : i / (data.length - 1)) * (w - padL - padR)
  const Y = (v: number) => padT + (1 - (v - min) / Math.max(1, max - min)) * (h - padT - padB)
  const pts = data.map((d, i) => `${X(i)},${Y(d.value)}`).join(' ')
  const active = sel >= 0 && sel < data.length ? sel : data.length - 1
  const d = data[active]
  const labelEvery = Math.ceil(data.length / 6)
  return (
    <div>
      {d && (
        <p className="text-sm mb-1 tabular-nums" aria-live="polite">
          <b className="text-stone-800">{d.label}</b>
          <span className={`font-bold ${d.value >= 0 ? 'text-orange-700' : 'text-red-600'}`}> · {format(d.value)}</span>
        </p>
      )}
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="group" aria-label={ariaLabel}>
        <defs>
          <linearGradient id="dash-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EA580C" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#EA580C" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={padL} x2={w - padR} y1={padT + f * (h - padT - padB)}
            y2={padT + f * (h - padT - padB)} stroke="#F0E6D6" strokeWidth="1" />
        ))}
        <line x1={padL} x2={w - padR} y1={Y(0)} y2={Y(0)} stroke="#D6C9B4" strokeWidth="1.2" strokeDasharray="4 3" />
        <polygon points={`${X(0)},${Y(0)} ${pts} ${X(data.length - 1)},${Y(0)}`} fill="url(#dash-area-fill)" />
        <polyline points={pts} fill="none" stroke="#C2410C" strokeWidth="2.6"
          strokeLinecap="round" strokeLinejoin="round" className="dash-draw" />
        {data.map((p, i) => (
          <g key={p.label + i}>
            <circle cx={X(i)} cy={Y(p.value)} r={i === active ? 5 : 3}
              fill={i === active ? '#C2410C' : '#fff'} stroke="#C2410C" strokeWidth="2"
              className="dash-point" onClick={() => setSel(i)}>
              <title>{p.label}: {format(p.value)}</title>
            </circle>
            {i % labelEvery === 0 && (
              <text x={X(i)} y={h - 6} textAnchor="middle" fontSize="10" fill="#A8A29E" fontWeight="600">{p.label}</text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

export function DualTrend({ data, labels, formats, emptyTitle, emptyHint }: {
  data: { label: string; a: number; b: number }[]
  labels: [string, string]
  formats: [(n: number) => string, (n: number) => string]
  emptyTitle?: string; emptyHint?: string
}) {
  const [sel, setSel] = useState(-1)
  if (data.every((d) => d.a === 0 && d.b === 0) && emptyTitle)
    return <ChartEmpty title={emptyTitle} hint={emptyHint || ''} />
  const active = sel >= 0 && sel < data.length ? sel : data.length - 1
  const d = data[active]
  const row = (key: 'a' | 'b', label: string, color: string) => {
    const max = Math.max(1, ...data.map((x) => x[key]))
    return (
      <div className="flex items-end gap-1 h-16" role="group" aria-label={label}>
        {data.map((x, i) => (
          <button key={x.label + i} type="button" onClick={() => setSel(i)} aria-pressed={i === active}
            aria-label={`${x.label} ${label}`}
            className="flex-1 min-w-0 h-full flex items-end rounded-md">
            <span className="w-full rounded-t-md transition-all duration-500"
              style={{
                height: `${Math.max(4, (x[key] / max) * 100)}%`,
                background: color, opacity: i === active ? 1 : 0.45,
              }} />
          </button>
        ))}
      </div>
    )
  }
  return (
    <div>
      {d && (
        <p className="text-sm mb-2 tabular-nums" aria-live="polite">
          <b className="text-stone-800">{d.label}</b>
          <span className="text-orange-700 font-bold"> · {labels[0]} {formats[0](d.a)}</span>
          <span className="text-stone-600 font-bold"> · {labels[1]} {formats[1](d.b)}</span>
        </p>
      )}
      <p className="text-xs font-semibold text-stone-500 mb-1">{labels[0]}</p>
      {row('a', labels[0], 'linear-gradient(180deg,#F97316,#C2410C)')}
      <p className="text-xs font-semibold text-stone-500 mt-3 mb-1">{labels[1]}</p>
      {row('b', labels[1], 'linear-gradient(180deg,#78716C,#292524)')}
      <div className="flex gap-1 mt-1.5" aria-hidden="true">
        {data.map((x, i) => (
          <span key={x.label + i} className="flex-1 min-w-0 text-center text-[10px] font-semibold text-stone-400 truncate">
            {i % Math.ceil(data.length / 6) === 0 ? x.label : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
