import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { money, num, todayISO } from '../lib/format'
import { totals } from '../lib/calc'
import Icon from './Icon'
import { CountUp } from './ui'
import Farm3DDeferred from './Farm3DDeferred'


export default function Login() {
  const { state, lang, setRole, setLang, supabaseConfigured } = useStore()
  const bnNum = state.settings.bnNumerals
  const tot = useMemo(() => totals(state.data, todayISO()), [state.data])

  const stats = [
    { icon: 'cow', label: t(lang, 'cattleCount'), value: tot.cattle, fmt: (v: number) => num(Math.round(v), lang, bnNum) },
    { icon: 'egg', label: t(lang, 'poultryCount'), value: tot.poultry, fmt: (v: number) => num(Math.round(v), lang, bnNum) },
    { icon: 'users', label: t(lang, 'investors'), value: (state.data.investors || []).length, fmt: (v: number) => num(Math.round(v), lang, bnNum) },
    { icon: 'coins', label: t(lang, 'netProfit'), value: tot.profit, fmt: (v: number) => money(v, lang, bnNum) },
  ]

  return (
    <div className="dark-panel relative min-h-dvh overflow-hidden text-white">
      <div className="pattern-dots pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(70%_60%_at_30%_20%,black,transparent)]" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-honey-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-52 -left-32 h-[30rem] w-[30rem] rounded-full bg-clay-500/25 blur-3xl" />

      <div className="relative mx-auto grid min-h-dvh max-w-[1500px] lg:grid-cols-[1.25fr_1fr]">
        {/* 3D hero */}
        <section className="relative min-h-[52dvh] overflow-hidden lg:min-h-dvh">
          <Farm3DDeferred className="absolute inset-0 h-full w-full" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141110] via-transparent to-[#141110]/30" />
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-40 bg-gradient-to-l from-[#141110] to-transparent lg:block" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <p className="rise inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-honey-300 ring-1 ring-white/20 backdrop-blur">
              <Icon name="mapPin" size={13} /> {state.settings.address}
              <span className="live-dot h-2 w-2 rounded-full bg-honey-400" />
              <span className="normal-case tracking-normal text-brand-100">{t(lang, 'tagline')}</span>
            </p>
            <h1 className="rise rise-1 font-display mt-4 max-w-2xl text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl">
              {t(lang, 'loginTitle')}
            </h1>
            <p className="rise rise-2 mt-3 max-w-xl text-[15px] leading-relaxed text-stone-100/85 sm:text-base">
              {t(lang, 'loginSub')}
            </p>

            <div className="rise rise-3 mt-6 grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-4">
              {stats.map((s, i) => (
                <div key={s.label} className={`glass grad-border rounded-2xl px-3.5 py-3 ${i % 2 ? 'floaty-slow' : 'floaty'}`} style={{ animationDelay: `${i * 0.7}s` }}>
                  <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-stone-200/70">
                    <Icon name={s.icon} size={13} className="text-honey-300" /> {s.label}
                  </p>
                  <p className="mt-1 truncate text-lg font-extrabold leading-tight sm:text-xl">
                    <CountUp value={s.value} format={s.fmt} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* role picker */}
        <section className="relative flex flex-col justify-center p-6 sm:p-10 lg:py-14">
          <div className="mx-auto w-full max-w-md">
            <div className="rise flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <span className="grad-border relative grid h-14 w-14 place-items-center overflow-hidden rounded-[1.1rem] bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 text-white shadow-xl shadow-brand-700/40">
                  <span className="pattern-dots absolute inset-0 opacity-40" />
                  <Icon name="sprout" size={30} className="relative" />
                </span>
                <div>
                  <p className="font-display text-2xl font-black leading-tight">{state.settings.farmName}</p>
                  <p className="text-xs font-semibold text-stone-300/75">{t(lang, 'appTag')}</p>
                </div>
              </div>
              <div className="flex rounded-full bg-white/10 p-1 text-sm font-extrabold ring-1 ring-white/15" role="group" aria-label={t(lang, 'language')}>
                {(['bn', 'en'] as const).map((l) => (
                  <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                    className={`min-h-9 rounded-full px-3.5 transition active:scale-95 ${lang === l ? 'bg-gradient-to-b from-brand-400 to-brand-600 text-white shadow' : 'text-stone-100 hover:bg-white/10'}`}>
                    {l === 'bn' ? 'বাংলা' : 'EN'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-9 space-y-3.5">
              <button onClick={() => setRole('admin')}
                className="rise rise-1 group relative flex w-full items-center gap-4 overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-white to-cream p-5 text-left text-brand-950 shadow-2xl shadow-black/40 transition duration-300 hover:-translate-y-1 hover:shadow-honey-600/30 active:scale-[.985]">
                <span className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-honey-400/25 blur-2xl transition group-hover:bg-honey-400/45" />
                <span className="grad-border relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-950 text-honey-400 shadow-lg">
                  <Icon name="shield" size={27} />
                </span>
                <span className="relative flex-1">
                  <span className="block text-lg font-extrabold tracking-tight">{t(lang, 'enterAdmin')}</span>
                  <span className="block text-sm font-medium text-stone-500">{t(lang, 'adminDesc')}</span>
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-950 px-2.5 py-1 text-[11px] font-extrabold text-honey-300">
                    <Icon name="shield" size={12} /> {t(lang, 'fullControl')}
                  </span>
                </span>
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-950 text-honey-400 transition group-hover:translate-x-1">
                  <Icon name="arrowRight" size={18} />
                </span>
              </button>

              <button onClick={() => setRole('investor')}
                className="rise rise-2 glass grad-border group relative flex w-full items-center gap-4 overflow-hidden rounded-[1.6rem] p-5 text-left transition duration-300 hover:-translate-y-1 hover:bg-white/[.14] active:scale-[.985]">
                <span className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-clay-400/20 blur-2xl transition group-hover:bg-clay-400/35" />
                <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 to-honey-600 text-brand-950 shadow-lg shadow-honey-600/40">
                  <Icon name="coins" size={27} />
                </span>
                <span className="relative flex-1">
                  <span className="block text-lg font-extrabold tracking-tight">{t(lang, 'enterInvestor')}</span>
                  <span className="block text-sm font-medium text-stone-200/75">{t(lang, 'investorDesc')}</span>
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-honey-500/20 px-2.5 py-1 text-[11px] font-extrabold text-honey-300 ring-1 ring-honey-500/40">
                    <Icon name="eye" size={12} /> {t(lang, 'viewOnly')}
                  </span>
                </span>
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-honey-400 text-brand-950 transition group-hover:translate-x-1">
                  <Icon name="arrowRight" size={18} />
                </span>
              </button>
            </div>

            <ul className="rise rise-3 mt-8 flex flex-wrap gap-2">
              {[t(lang, 'feat1'), t(lang, 'feat2'), t(lang, 'feat3'), t(lang, 'feat4')].map((f) => (
                <li key={f} className="inline-flex items-center gap-1.5 rounded-full bg-white/[.08] px-3 py-1.5 text-[12.5px] font-bold text-stone-100/90 ring-1 ring-white/12 backdrop-blur">
                  <Icon name="sparkles" size={13} className="text-honey-300" /> {f}
                </li>
              ))}
            </ul>

            <p className="rise rise-4 mt-8 inline-flex items-center gap-2 rounded-full bg-white/[.08] px-3.5 py-1.5 text-xs font-extrabold text-stone-200 ring-1 ring-white/12">
              <span className={`h-2 w-2 rounded-full ${supabaseConfigured ? 'live-dot bg-honey-400' : 'bg-amber-400'}`} />
              {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'localMode')}
              {state.settings.phone && <span className="font-semibold text-stone-200/60">· {state.settings.phone}</span>}
            </p>
            <p className="mt-4 text-xs font-semibold text-stone-300/70">
              {state.settings.farmName} ·{' '}
              <a href="https://bishwasagro.com" target="_blank" rel="noreferrer" className="font-extrabold text-brand-200 underline decoration-brand-400/60 underline-offset-4 transition hover:text-white">
                bishwasagro.com
              </a>
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
