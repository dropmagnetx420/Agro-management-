import { useEffect, useState } from 'react'

export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const start = performance.now(); const dur = 700; let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur)
      setShown(value * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span>{format(Math.round(shown))}</span>
}

export function GroupedBars({ data, labels }: { data: { label: string; income: number; expense: number }[]; labels: [string, string] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]))
  return (
    <div>
      <div className="flex gap-4 text-xs font-semibold text-stone-500 mb-3">
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-orange-600 inline-block" />{labels[0]}</span>
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-stone-800 inline-block" />{labels[1]}</span>
      </div>
      <div className="flex items-end gap-2 sm:gap-3 h-40" role="img" aria-label={`${labels[0]} / ${labels[1]}`}>
        {data.map((d) => (
          <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
            <div className="flex items-end gap-1 h-32 w-full justify-center">
              <div title={`${labels[0]}: ${d.income}`} className="w-3.5 sm:w-5 rounded-t-md bg-gradient-to-t from-orange-700 to-orange-500 transition-all duration-700" style={{ height: `${Math.max(2, (d.income / max) * 100)}%` }} />
              <div title={`${labels[1]}: ${d.expense}`} className="w-3.5 sm:w-5 rounded-t-md bg-gradient-to-t from-stone-900 to-stone-600 transition-all duration-700" style={{ height: `${Math.max(2, (d.expense / max) * 100)}%` }} />
            </div>
            <span className="text-[11px] font-semibold text-stone-500">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const DONUT_COLORS = ['#C2410C', '#EA580C', '#F59E0B', '#78716C', '#44403C', '#FDBA74', '#A8A29E']
export function Donut({ data, centerLabel, format }: { data: { label: string; value: number }[]; centerLabel: string; format: (n: number) => string }) {
  const total = data.reduce((a, d) => a + d.value, 0)
  let acc = 0
  const R = 52, C = 2 * Math.PI * R
  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={centerLabel}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#F5EFE6" strokeWidth="17" />
        {total > 0 && data.map((d, i) => {
          const frac = d.value / total; const dash = frac * C; const offset = -acc * C; acc += frac
          return <circle key={d.label} cx="70" cy="70" r={R} fill="none" stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
            strokeWidth="17" strokeDasharray={`${Math.max(0, dash - 2)} ${C}`} strokeDashoffset={offset}
            transform="rotate(-90 70 70)" strokeLinecap="round" />
        })}
        <text x="70" y="66" textAnchor="middle" fontSize="11" fill="#78716C" fontWeight="600">{centerLabel}</text>
        <text x="70" y="86" textAnchor="middle" fontSize="16" fill="#1C1917" fontWeight="700">{format(total)}</text>
      </svg>
      <ul className="space-y-1.5 text-sm min-w-36">
        {data.slice(0, 7).map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <i className="w-3 h-3 rounded inline-block shrink-0" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            <span className="text-stone-600 flex-1">{d.label}</span>
            <b className="text-stone-800">{format(d.value)}</b>
          </li>
        ))}
        {data.length === 0 && <li className="text-stone-400">—</li>}
      </ul>
    </div>
  )
}

export function Sparkline({ values, color = '#EA580C' }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values); const w = 120, h = 36
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * w},${h - 3 - (v / max) * (h - 8)}`).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="max-w-full">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={`0,${h} ${pts} ${w},${h}`} fill={color} opacity="0.12" />
    </svg>
  )
}
