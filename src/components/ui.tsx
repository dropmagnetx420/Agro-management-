import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import Icon from './Icon'

/* ---------------- Toast ---------------- */
interface ToastItem { id: number; msg: string; icon: string }
const ToastCtx = createContext<(msg: string, icon?: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const push = useCallback((msg: string, icon = 'check') => {
    const id = Date.now() + Math.random()
    setItems((xs) => [...xs.slice(-2), { id, msg, icon }])
    window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3400)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-8" aria-live="polite">
        {items.map((it) => (
          <div key={it.id} className="toast-in grad-border flex items-center gap-2.5 rounded-2xl bg-forest-950/95 py-3 pl-3.5 pr-5 text-sm font-bold text-white shadow-2xl backdrop-blur">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-harvest-300 to-harvest-500 text-forest-950">
              <Icon name={it.icon} size={15} />
            </span>
            {it.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------------- CountUp ---------------- */
export function CountUp({ value, format, duration = 1100 }: {
  value: number; format: (v: number) => string; duration?: number
}) {
  const [shown, setShown] = useState(0)
  const prev = useRef(0)
  useEffect(() => {
    const from = prev.current
    const to = value
    prev.current = value
    if (from === to) { setShown(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 4)
      setShown(from + (to - from) * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <span className="tnum">{format(shown)}</span>
}

/* ---------------- Sparkline ---------------- */
export function Sparkline({ data, color = '#2f8157', width = 96, height = 34 }: {
  data: number[]; color?: string; width?: number; height?: number
}) {
  if (data.length < 2) return null
  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const x = (i: number) => (i / (data.length - 1)) * (width - 6) + 3
  const y = (v: number) => height - 4 - ((v - min) / (max - min || 1)) * (height - 10)
  const line = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const id = `sp-${color.replace('#', '')}-${data.length}`
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${x(data.length - 1)},${height} L${x(0)},${height} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
        style={{ strokeDasharray: 400, ['--dash' as string]: 400, animation: 'drawLine 1.2s ease both' }} />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r="3" fill={color} stroke="#fff" strokeWidth="1.6" />
    </svg>
  )
}

/* ---------------- Donut ---------------- */
export function Donut({ segments, size = 168, thickness = 22, centerTop, centerBottom }: {
  segments: { label: string; value: number; color: string }[]
  size?: number; thickness?: number; centerTop?: string; centerBottom?: string
}) {
  const total = segments.reduce((s, x) => s + Math.max(x.value, 0), 0) || 1
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  let acc = 0
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={segments.map((s) => s.label).join(', ')}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(14,51,34,.08)" strokeWidth={thickness} />
        {segments.map((s) => {
          const frac = Math.max(s.value, 0) / total
          const dash = Math.max(frac * c - 3, 0)
          const offset = -acc * c
          acc += frac
          return (
            <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke={s.color} strokeWidth={thickness} strokeLinecap="round"
              strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={offset}
              style={{ transition: 'stroke-dasharray 1s cubic-bezier(.22,.8,.3,1), stroke-dashoffset 1s cubic-bezier(.22,.8,.3,1)' }} />
          )
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          {centerTop && <p className="tnum text-xl font-extrabold tracking-tight text-forest-950">{centerTop}</p>}
          {centerBottom && <p className="px-6 text-[11px] font-bold uppercase tracking-wide text-stone-500">{centerBottom}</p>}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Avatar ---------------- */
const AVATAR_TONES = [
  'from-emerald-500 to-forest-700', 'from-amber-400 to-harvest-600',
  'from-teal-500 to-emerald-700', 'from-lime-500 to-forest-600',
  'from-orange-400 to-amber-600', 'from-forest-500 to-forest-800',
]
export function Avatar({ name, size = 38 }: { name: string; size?: number }) {
  const clean = String(name || '?').trim()
  const initial = clean.charAt(0).toUpperCase()
  let h = 0
  for (const ch of clean) h = (h * 31 + ch.charCodeAt(0)) % 997
  return (
    <span aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-extrabold text-white shadow-inner ring-2 ring-white ${AVATAR_TONES[h % AVATAR_TONES.length]}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {initial}
    </span>
  )
}

/* ---------------- Page header ---------------- */
export function PageHeader({ icon, title, sub, children }: {
  icon: string; title: string; sub?: ReactNode; children?: ReactNode
}) {
  return (
    <header className="rise mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-4">
        <span className="grad-border grid h-14 w-14 shrink-0 place-items-center rounded-[1.15rem] bg-gradient-to-br from-forest-700 via-forest-900 to-forest-950 text-harvest-400 shadow-lg shadow-forest-900/30">
          <Icon name={icon} size={26} />
        </span>
        <div>
          <h1 className="font-display text-[1.7rem] font-black leading-tight tracking-tight text-forest-950 sm:text-4xl">{title}</h1>
          {sub && <p className="mt-0.5 text-sm font-medium text-stone-500">{sub}</p>}
        </div>
      </div>
      {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

/* ---------------- Trend pill ---------------- */
export function TrendPill({ pctValue, label }: { pctValue: number; label?: string }) {
  const up = pctValue >= 0
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${up ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
      <Icon name={up ? 'arrowUpRight' : 'arrowDownRight'} size={12} />
      {up ? '+' : ''}{pctValue.toFixed(0)}%{label ? <span className="font-semibold opacity-70"> {label}</span> : null}
    </span>
  )
}

/* ---------------- Confirm dialog ---------------- */
export function ConfirmDialog({ title, body, confirmLabel, cancelLabel, onConfirm, onClose }: {
  title: string; body: string; confirmLabel: string; cancelLabel: string
  onConfirm: () => void; onClose: () => void
}) {
  return (
    <div className="fade-in fixed inset-0 z-[70] grid place-items-end bg-forest-950/60 p-0 backdrop-blur-sm sm:place-items-center sm:p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="sheet-up w-full max-w-sm rounded-t-[1.75rem] bg-white p-6 shadow-2xl sm:rounded-[1.75rem]">
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
          <Icon name="trash" size={22} />
        </span>
        <h2 className="text-lg font-extrabold text-forest-950">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-stone-500">{body}</p>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button className="btn btn-ghost" onClick={onClose}>{cancelLabel}</button>
          <button className="btn bg-gradient-to-b from-red-500 to-red-600 text-white shadow-lg shadow-red-600/30" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
