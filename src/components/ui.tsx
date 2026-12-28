import type { ReactNode } from 'react'
import { t } from '../lib/i18n'
import { useStore } from '../lib/store'
import Icon from './Icon'
import { CountUp } from './CountUp'

export function PageHead({ title, sub, action, back = true }: { title: string; sub?: string; action?: ReactNode; back?: boolean }) {
  const { lang } = useStore()
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-5 rise">
      {back && (
        <button className="icon-btn bg-white border border-[#EDE4D8] shrink-0" aria-label={t(lang, 'back')}
          onClick={() => (history.length > 1 ? history.back() : (location.hash = '#/'))}>
          <Icon name="back" size={20} />
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1 className="text-[19px] sm:text-2xl font-bold text-stone-900 leading-tight break-words">{title}</h1>
        {sub && <p className="text-[13px] sm:text-sm text-stone-500 leading-snug tabular-nums">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Kpi({ icon, label, value, format, tone = 'brand', sub }: {
  icon: string; label: string; value: number; format: (n: number) => string; tone?: 'brand' | 'dark' | 'soft'; sub?: string
}) {
  const tones = {
    brand: 'bg-gradient-to-br from-orange-600 to-orange-800 text-white',
    dark: 'bg-stone-900 text-white',
    soft: 'bg-white text-stone-900 border border-[#EDE4D8]',
  }
  return (
    <div className={`card !rounded-3xl p-4 sm:p-5 ${tone !== 'soft' ? '!border-0 ' + tones[tone] : ''} rise`}>
      <div className="flex items-start justify-between gap-2">
        <p className={`text-[13px] font-semibold ${tone === 'soft' ? 'text-stone-500' : 'text-white/80'}`}>{label}</p>
        <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${tone === 'soft' ? 'bg-orange-50 text-orange-700' : 'bg-white/15 text-white'}`}>
          <Icon name={icon} size={19} />
        </span>
      </div>
      <p className="kpi-value font-bold mt-1 leading-tight"><CountUp value={value} format={format} /></p>
      {sub && <p className={`text-xs mt-1 ${tone === 'soft' ? 'text-stone-400' : 'text-white/70'}`}>{sub}</p>}
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { lang } = useStore()
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label={t(lang, 'close')} className="absolute inset-0 bg-stone-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-[#FFFCF7] w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl pop">
        <div className="sticky top-0 bg-[#FFFCF7]/95 backdrop-blur px-5 py-4 flex items-center justify-between border-b border-[#EDE4D8] z-10">
          <h2 className="font-bold text-lg text-stone-900">{title}</h2>
          <button className="icon-btn" aria-label={t(lang, 'close')} onClick={onClose}><Icon name="x" /></button>
        </div>
        <div className="p-4 sm:p-5" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>{children}</div>
      </div>
    </div>
  )
}

export function Empty({ icon = 'leaf' }: { icon?: string }) {
  const { lang } = useStore()
  return (
    <div className="text-center py-14 px-4">
      <div className="w-16 h-16 mx-auto rounded-full bg-orange-50 text-orange-600 grid place-items-center" style={{ animation: 'floaty 3s ease-in-out infinite' }}>
        <Icon name={icon} size={30} />
      </div>
      <p className="font-bold text-stone-700 mt-4">{t(lang, 'empty')}</p>
      <p className="text-sm text-stone-400 mt-1">{t(lang, 'emptyHint')}</p>
    </div>
  )
}

export function Avatar({ photo, name, size = 40 }: { photo: string; name: string; size?: number }) {
  if (photo) return <img src={photo} alt={name} width={size} height={size} className="rounded-full object-cover border-2 border-orange-200" style={{ width: size, height: size }} />
  return (
    <span className="rounded-full bg-gradient-to-br from-orange-500 to-orange-800 text-white grid place-items-center font-bold border-2 border-orange-200 shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.42 }} aria-label={name}>
      {(name || 'ব').trim().charAt(0).toUpperCase()}
    </span>
  )
}
