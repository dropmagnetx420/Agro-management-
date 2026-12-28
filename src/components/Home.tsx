import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { alerts, livestock, todayProduction, totals } from '../lib/calc'
import { MODULES } from '../lib/entities'
import { t } from '../lib/i18n'
import { useStore } from '../lib/store'
import { fmtMoney, fmtNum } from '../lib/util'
import Icon from './Icon'
import { CountUp } from './Charts'
import GoogleButton from './GoogleButton'

const Farm3D = lazy(() => import('./Farm3D'))

export default function Home() {
  const { lang, data, settings, session, publicStats } = useStore()
  const farmName = settings.farmName || t(lang, 'farmName')
  const stock = livestock(data); const today = todayProduction(data); const all = totals(data)
  const ps = publicStats
  const stats = [
    { icon: 'cow', label: t(lang, 'cows'), value: ps?.cattle ?? stock.cattle },
    { icon: 'chicken', label: t(lang, 'chickens'), value: ps?.poultry ?? stock.poultry },
    { icon: 'goat', label: t(lang, 'goats'), value: ps?.goats ?? stock.goats },
    { icon: 'duck', label: t(lang, 'ducks'), value: ps?.ducks ?? stock.ducks },
    { icon: 'milk', label: t(lang, 'todayMilk'), value: ps?.today_milk ?? today.milk },
    { icon: 'users', label: t(lang, 'investors'), value: ps?.investors ?? (data.investors || []).length },
  ]
  const quick = [
    { icon: 'income', label: t(lang, 'income'), route: '#/m/income', value: fmtMoney(lang, all.income) },
    { icon: 'expense', label: t(lang, 'expense'), route: '#/m/expenses', value: fmtMoney(lang, all.expense) },
    { icon: 'tag', label: t(lang, 'sales'), route: '#/m/sales', value: fmtMoney(lang, all.sales) },
    { icon: 'cart', label: t(lang, 'purchases'), route: '#/m/purchases', value: fmtMoney(lang, all.purchases) },
    { icon: 'milk', label: t(lang, 'production'), route: '#/m/production', value: `${fmtNum(lang, today.milk)} L • ${fmtNum(lang, today.eggs)}` },
    { icon: 'report', label: t(lang, 'reports'), route: '#/reports', value: fmtMoney(lang, all.profit) },
  ]
  const alertList = alerts(data)
  const heroRef = useRef<HTMLDivElement>(null)
  const [show3d, setShow3d] = useState(false)
  const [slowNet, setSlowNet] = useState(false)
  useEffect(() => {
    // Super-fast first paint: static hero renders instantly; the heavy
    // Three.js chunk loads only when the browser is idle (or on tap on
    // slow / data-saver connections).
    const conn = (navigator as any).connection
    const slow = Boolean(conn?.saveData) || /2g/.test(conn?.effectiveType || '')
    setSlowNet(slow)
    if (slow) return
    let idle = 0
    const load = () => setShow3d(true)
    if ('requestIdleCallback' in window) idle = (window as any).requestIdleCallback(load, { timeout: 2200 })
    const timer = window.setTimeout(load, 1800)
    return () => { window.clearTimeout(timer); if (idle) (window as any).cancelIdleCallback?.(idle) }
  }, [])

  return (
    <div>
      <section ref={heroRef} className="relative overflow-hidden rounded-[28px] shadow-xl shadow-orange-900/10 rise"
        style={{ background: 'linear-gradient(180deg,#BEE3F8 0%,#D9F2E2 55%,#A7D8A8 100%)' }}>
        <div className="relative h-[380px] xs:h-[400px] sm:h-[440px]">
          {show3d ? (
            <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-orange-900 font-bold">{t(lang, 'loading')}</div>}>
              <Farm3D farmName={farmName} />
            </Suspense>
          ) : (
            <div className="absolute inset-0 hero-poster" aria-hidden="true">
              <span className="absolute right-[8%] bottom-[16%] text-emerald-900/25" style={{ animation: 'floaty 3s ease-in-out infinite' }}><Icon name="leaf" size={72} /></span>
              {slowNet && (
                <button onClick={() => setShow3d(true)}
                  className="absolute right-4 bottom-4 btn glass text-stone-800 !min-h-11 pointer-events-auto">
                  <Icon name="sun" size={17} />{t(lang, 'load3d')}
                </button>
              )}
            </div>
          )}
          <div className="absolute top-0 left-0 p-5 sm:p-8 max-w-md pointer-events-none">
            <p className="chip bg-white/85 text-orange-800 shadow-sm"><Icon name="sun" size={14} />{t(lang, 'liveStats')}</p>
            <h1 className="display-font text-[34px] leading-[1.08] sm:text-6xl font-bold text-stone-900 mt-3 drop-shadow-sm">{farmName}</h1>
            <p className="text-stone-700 font-medium mt-2 text-[15px] sm:text-base">{t(lang, 'tagline')}</p>
            <div className="flex flex-wrap gap-2 mt-5 pointer-events-auto max-w-[320px] sm:max-w-none">
              <a href={session ? '#/dashboard' : '#/login'} className="btn btn-brand">{session ? t(lang, 'viewPanel') : t(lang, 'joinInvestor')}</a>
              <a href="#/m/cattle" className="btn glass text-stone-800">{t(lang, 'heroCta')}</a>
              {!session && <div className="w-full sm:w-auto"><GoogleButton compact /></div>}
            </div>
          </div>
        </div>
      </section>

      {/* 6 quick cards directly under the 3D card */}
      <section aria-label={t(lang, 'quickAccess')} className="grid grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 mt-3">
        {quick.map((q, i) => (
          <a key={q.route} href={q.route} className="card p-3.5 sm:p-4 hover:-translate-y-0.5 hover:shadow-lg transition-all rise"
            style={{ animationDelay: `${i * 50}ms` }}>
            <span className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-700 grid place-items-center"><Icon name={q.icon} size={20} /></span>
            <p className="font-bold text-stone-800 mt-2.5 text-[15px]">{q.label}</p>
            <p className="text-[13px] text-stone-500 font-semibold truncate">{q.value}</p>
          </a>
        ))}
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between gap-3 mb-3">
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900">{t(lang, 'liveStats')}</h2>
          <p className="text-xs sm:text-[13px] text-stone-400 font-medium text-right">{t(lang, 'statNote')}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {stats.map((s) => (
            <div key={s.label} className="card p-4 text-center">
              <span className="w-11 h-11 mx-auto rounded-full bg-gradient-to-br from-orange-500 to-orange-800 text-white grid place-items-center">
                <Icon name={s.icon} size={21} />
              </span>
              <p className="text-2xl font-bold text-stone-900 mt-2"><CountUp value={s.value} format={(n) => fmtNum(lang, n)} /></p>
              <p className="text-[13px] font-semibold text-stone-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {alertList.length > 0 && (
        <section className="card p-5 mt-6 !border-amber-200 bg-amber-50/60">
          <h2 className="font-bold text-stone-900 flex items-center gap-2"><span className="text-amber-600"><Icon name="bell" /></span>{t(lang, 'alerts')}</h2>
          <ul className="mt-3 grid sm:grid-cols-2 gap-2">
            {alertList.map((a, i) => (
              <li key={i}><a href={a.route} className="flex items-center gap-2 bg-white rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-700 border border-amber-100 hover:border-amber-300 transition-colors">
                <Icon name="alert" size={16} className="text-amber-600 shrink-0" />{lang === 'bn' ? a.bn : a.en}</a></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-xl sm:text-2xl font-bold text-stone-900">{t(lang, 'modules')}</h2>
        <p className="text-sm text-stone-400 font-medium mb-3 mt-0.5">{t(lang, 'modulesSub')}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {MODULES.map((m) => (
            <a key={m.key} href={`#/m/${m.key}`} className="card p-4 flex items-center gap-3 hover:-translate-y-0.5 hover:shadow-lg transition-all">
              <span className="w-10 h-10 rounded-2xl bg-stone-900 text-orange-300 grid place-items-center shrink-0"><Icon name={m.icon} size={19} /></span>
              <span className="min-w-0">
                <span className="block font-bold text-stone-800 text-[14.5px] leading-tight truncate">{m[lang]}</span>
                <span className="block text-xs text-stone-400 font-semibold">{fmtNum(lang, (data[m.key] || []).length)} {t(lang, 'records')}</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
