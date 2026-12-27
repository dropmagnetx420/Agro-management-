import { lazy, Suspense } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import Icon from './Icon'

const Farm3D = lazy(() => import('./Farm3D'))

export default function Login() {
  const { state, lang, setRole, setLang, supabaseConfigured } = useStore()

  return (
    <div className="min-h-dvh bg-forest-950 text-white">
      <div className="mx-auto grid min-h-dvh max-w-7xl lg:grid-cols-[1.15fr_1fr]">
        <section className="relative min-h-[46dvh] overflow-hidden lg:min-h-dvh">
          <Suspense fallback={<div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,#a8d8ea,#dff0d8 60%,#3f7d4a)' }} />}>
            <Farm3D className="absolute inset-0 h-full w-full" />
          </Suspense>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-950/85 via-forest-950/30 to-transparent p-6 pt-24 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-harvest-300">{state.settings.address}</p>
            <h1 className="mt-2 max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t(lang, 'loginTitle')}
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-emerald-50/90 sm:text-base">{t(lang, 'loginSub')}</p>
          </div>
        </section>

        <section className="flex flex-col justify-center p-6 sm:p-10">
          <div className="rise mx-auto w-full max-w-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-harvest-400 text-forest-950">
                  <Icon name="leaf" size={26} />
                </span>
                <div>
                  <p className="text-xl font-extrabold leading-tight">{state.settings.farmName}</p>
                  <p className="text-xs font-semibold text-emerald-200/80">{t(lang, 'appTag')}</p>
                </div>
              </div>
              <div className="flex rounded-full bg-white/10 p-1 text-sm font-bold" role="group" aria-label={t(lang, 'language')}>
                {(['bn', 'en'] as const).map((l) => (
                  <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                    className={`min-h-9 rounded-full px-3.5 ${lang === l ? 'bg-harvest-400 text-forest-950' : 'text-emerald-50'}`}>
                    {l === 'bn' ? 'বাংলা' : 'EN'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <button onClick={() => setRole('admin')}
                className="group flex w-full items-center gap-4 rounded-3xl bg-white p-5 text-left text-forest-950 shadow-xl transition hover:-translate-y-0.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-forest-800 text-harvest-400">
                  <Icon name="shield" size={24} />
                </span>
                <span className="flex-1">
                  <span className="block text-base font-extrabold sm:text-lg">{t(lang, 'enterAdmin')}</span>
                  <span className="block text-sm text-stone-500">{t(lang, 'adminDesc')}</span>
                </span>
                <Icon name="arrowRight" size={20} className="text-forest-700 transition group-hover:translate-x-1" />
              </button>

              <button onClick={() => setRole('investor')}
                className="group flex w-full items-center gap-4 rounded-3xl bg-white/10 p-5 text-left ring-1 ring-white/20 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/15">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-harvest-400 text-forest-950">
                  <Icon name="coins" size={24} />
                </span>
                <span className="flex-1">
                  <span className="block text-base font-extrabold sm:text-lg">{t(lang, 'enterInvestor')}</span>
                  <span className="block text-sm text-emerald-100/80">{t(lang, 'investorDesc')}</span>
                </span>
                <Icon name="arrowRight" size={20} className="text-harvest-300 transition group-hover:translate-x-1" />
              </button>
            </div>

            <ul className="mt-8 grid gap-2.5 text-sm font-semibold text-emerald-50/90 sm:grid-cols-2">
              {[t(lang, 'feat1'), t(lang, 'feat2'), t(lang, 'feat3'), t(lang, 'feat4')].map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Icon name="check" size={16} className="mt-0.5 shrink-0 text-harvest-400" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-emerald-100">
              <span className={`h-2 w-2 rounded-full ${supabaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'demoMode')}
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
