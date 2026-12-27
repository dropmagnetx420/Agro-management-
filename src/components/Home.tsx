import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { publicStats } from '../lib/calc'
import { farmDisplayName, num, todayISO } from '../lib/format'
import { fetchPublicStats, supabaseConfigured } from '../lib/supabase'
import type { PublicStats } from '../lib/types'
import Icon from './Icon'
import ProfileButton from './ProfileButton'
const SearchPalette = lazy(() => import('./SearchPalette'))
import { SearchTrigger } from './SearchTrigger'
import Footer from './Footer'
import Farm3DDeferred from './Farm3DDeferred'
import { CountUp } from './ui'
import { LangSwitch } from './LangSwitch'

/* Public home (#/): no login needed. Shows live farm information —
   how many cows, chickens, goats, ducks, today's milk/eggs, investors.
   Counts only, never financial data. In live mode the snapshot comes
   from farm_public_stats (anon-readable); otherwise local records. */
export default function Home() {
  const { state, lang, role, enterPublic, isLoggedIn, authReady } = useStore()
  const s = state.settings
  const bnNum = s.bnNumerals
  const local = useMemo(
    () => publicStats(state.data, todayISO(), s),
    [state.data, s],
  )
  const [remote, setRemote] = useState<PublicStats | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)

  /* ⌘K / Ctrl+K opens search (icon-only trigger, shortcut kept). */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!supabaseConfigured) return
    let alive = true
    void fetchPublicStats()
      .then((r) => { if (alive && r) setRemote(r) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [])

  const stats = remote ?? local
  const profile = { ...s, ...(remote?.profile || {}) }
  const isEmpty = stats.livestock === 0 && stats.investors === 0

  const cards = [
    { icon: 'cow', label: t(lang, 'cattleCount'), value: stats.cattle, unit: t(lang, 'heads'), tile: 'from-brand-500 to-brand-900' },
    { icon: 'egg', label: t(lang, 'poultryCount'), value: stats.chickens, unit: t(lang, 'pieces'), tile: 'from-honey-400 to-honey-700' },
    { icon: 'goat', label: t(lang, 'goatCount'), value: stats.goats, unit: t(lang, 'heads'), tile: 'from-clay-400 to-brand-700' },
    { icon: 'egg', label: t(lang, 'duckCount'), value: stats.ducks, unit: t(lang, 'pieces'), tile: 'from-stone-500 to-brand-800' },
    { icon: 'users', label: t(lang, 'investors'), value: stats.investors, unit: lang === 'bn' ? 'জন' : '', tile: 'from-brand-600 to-brand-950' },
    { icon: 'sprout', label: t(lang, 'livestockTotal'), value: stats.livestock, unit: t(lang, 'pieces'), tile: 'from-honey-500 to-brand-700' },
  ]

  const sectors = [
    { icon: 'cow', title: t(lang, 'cattleCount'), desc: t(lang, 'sectorCattleDesc'), value: stats.cattle, unit: t(lang, 'heads') },
    { icon: 'egg', title: t(lang, 'poultryCount'), desc: t(lang, 'sectorPoultryDesc'), value: stats.chickens, unit: t(lang, 'pieces') },
    { icon: 'goat', title: t(lang, 'goatCount'), desc: t(lang, 'sectorGoatDesc'), value: stats.goats, unit: t(lang, 'heads') },
    { icon: 'milk', title: lang === 'bn' ? 'উৎপাদন' : 'Production', desc: t(lang, 'sectorProductionDesc'), value: stats.todayMilk, unit: t(lang, 'litre') },
  ]

  return (
    <div className="min-h-dvh">
      {/* Header — profile option at the top-right for everyone */}
      <header className="no-print sticky top-0 z-40 bg-cream/90 shadow-[0_12px_32px_-20px_rgba(154,52,18,.45)] backdrop-blur-xl">
        <div className="h-[3px] bg-gradient-to-r from-honey-400 via-brand-600 to-brand-950" aria-hidden="true" />
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-2 gap-y-2 border-b py-2 lg:h-16 lg:flex-nowrap lg:py-0 border-brand-900/[.07] px-3 sm:gap-3 sm:px-6">
          <a href="#/" className="flex min-w-0 items-center gap-2.5" aria-label={t(lang, 'home')}>
            <span className="grad-border grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 via-honey-400 to-honey-600 text-brand-950 shadow-lg shadow-honey-600/30">
              <Icon name="sprout" size={24} />
            </span>
            <span className="min-w-0">
              <span className="font-display block max-w-[7.5rem] truncate text-[1.05rem] font-black leading-tight text-brand-950 min-[420px]:max-w-none min-[420px]:text-lg">{farmDisplayName(profile.farmName)}</span>
              <span className="hidden truncate text-[11px] font-bold text-stone-500 min-[420px]:block">{t(lang, 'tagline')}</span>
            </span>
          </a>
          <nav className="ml-4 hidden items-center gap-1 text-sm font-extrabold text-brand-900 lg:flex" aria-label="Main">
            <a href="#/" className="rounded-full px-3.5 py-2 transition hover:bg-brand-600/10 hover:text-brand-700">{t(lang, 'home')}</a>
            <a href="#farm-stats" onClick={(e) => { e.preventDefault(); document.getElementById('farm-stats')?.scrollIntoView({ behavior: 'smooth' }) }} className="rounded-full px-3.5 py-2 transition hover:bg-brand-600/10 hover:text-brand-700">{t(lang, 'liveStats')}</a>
            <a href="#farm-about" onClick={(e) => { e.preventDefault(); document.getElementById('farm-about')?.scrollIntoView({ behavior: 'smooth' }) }} className="rounded-full px-3.5 py-2 transition hover:bg-brand-600/10 hover:text-brand-700">{t(lang, 'aboutFarm')}</a>
            <a href="https://bishwasagro.com" target="_blank" rel="noreferrer" className="rounded-full px-3.5 py-2 transition hover:bg-brand-600/10 hover:text-brand-700">bishwasagro.com</a>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SearchTrigger onOpen={() => setPaletteOpen(true)} />
            <LangSwitch />
            {authReady && (isLoggedIn ? (
              <a href="#/app" className="btn btn-primary !min-h-11 !px-3.5 sm:!px-5">
                <Icon name="chart" size={16} /> {t(lang, 'panel')}
              </a>
            ) : (
              <a href="#/login" className="btn btn-primary !min-h-11 !px-3.5 sm:!px-5">
                <Icon name="user" size={16} /> {t(lang, 'login')}
              </a>
            ))}
            <ProfileButton />
          </div>
        </div>
      </header>

      {/* Hero with 3D farm */}
      <section className="dark-panel relative overflow-hidden">
        <div className="pattern-dots pointer-events-none absolute inset-0 opacity-20" />
        <div className="relative mx-auto grid max-w-[90rem] items-center gap-6 px-4 pb-8 pt-7 sm:px-6 lg:min-h-[30rem] lg:grid-cols-[0.92fr_1.08fr] lg:gap-10 lg:px-8 lg:py-10">
          <div className="rise text-white">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold text-honey-300 ring-1 ring-white/20">
              <span className="live-dot h-2 w-2 rounded-full bg-honey-400" /> {t(lang, 'liveStats')}
            </p>
            <h1 className="font-display text-[2rem] font-black leading-[1.1] tracking-tight min-[400px]:text-4xl sm:text-6xl">
              {farmDisplayName(profile.farmName)}
              <span className="text-gradient-brand block">{t(lang, 'tagline')}</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-stone-200/90 sm:text-lg">
              {profile.about}
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <span className="glass rounded-full px-4 py-2 text-sm font-extrabold">
                {t(lang, 'cattleCount')} <span className="tnum text-honey-300">{num(stats.cattle, lang, bnNum)}</span>
              </span>
              <span className="glass rounded-full px-4 py-2 text-sm font-extrabold">
                {t(lang, 'poultryCount')} <span className="tnum text-honey-300">{num(stats.chickens, lang, bnNum)}</span>
              </span>
              <span className="glass rounded-full px-4 py-2 text-sm font-extrabold">
                {t(lang, 'goatCount')} <span className="tnum text-honey-300">{num(stats.goats, lang, bnNum)}</span>
              </span>
              <span className="glass rounded-full px-4 py-2 text-sm font-extrabold">
                {t(lang, 'todayMilk')} <span className="tnum text-honey-300">{num(stats.todayMilk, lang, bnNum)} {t(lang, 'litre')}</span>
              </span>
              <span className="glass rounded-full px-4 py-2 text-sm font-extrabold">
                {t(lang, 'todayEggs')} <span className="tnum text-honey-300">{num(stats.todayEggs, lang, bnNum)}</span>
              </span>
            </div>
            <div className="mt-7 grid gap-2.5 min-[480px]:flex min-[480px]:flex-wrap sm:mt-8 sm:gap-3">
              {isLoggedIn ? (
                <a href="#/app" className="btn btn-cta !min-h-[52px] !px-6 !text-[15px]">
                  <Icon name="chart" size={18} /> {t(lang, 'panel')}
                </a>
              ) : authReady ? (
                <>
                  <a href="#/login" className="btn btn-cta !min-h-[52px] !px-6 !text-[15px]">
                    <Icon name="users" size={18} /> {t(lang, 'investorEntry')}
                  </a>
                  <button
                    onClick={() => { if (!role) enterPublic(); window.location.hash = '#/app' }}
                    className="btn !min-h-[52px] !px-6 !text-[15px] bg-white/10 text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20 active:scale-95"
                  >
                    <Icon name="eye" size={18} /> {t(lang, 'viewPanel')}
                  </button>
                </>
              ) : null}
              <a href="https://bishwasagro.com" target="_blank" rel="noreferrer"
                className="btn !min-h-[52px] !px-6 !text-[15px] bg-transparent text-honey-300 ring-1 ring-honey-500/50 transition hover:bg-honey-500/10 active:scale-95">
                <Icon name="cart" size={18} /> {t(lang, 'visitShop')}
              </a>
            </div>
          </div>
          <div className="rise rise-1 relative">
            <div className="grad-border relative overflow-hidden rounded-[2rem] shadow-2xl shadow-black/50 ring-1 ring-white/15">
              <Farm3DDeferred className="h-[20rem] w-full min-[400px]:h-[22.5rem] sm:h-[26rem] lg:h-[28rem]" />
              <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-2xl bg-brand-950/55 px-3.5 py-2.5 shadow-lg ring-1 ring-white/20 backdrop-blur-md sm:left-5 sm:top-5 sm:px-4">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-extrabold text-white sm:text-sm">
                  <span>{t(lang, 'farmToday')}</span>
                  <span className="tnum text-honey-300">{t(lang, 'todayMilk')}: {num(stats.todayMilk, lang, bnNum)} {t(lang, 'litre')}</span>
                  <span className="tnum text-honey-300">{t(lang, 'todayEggs')}: {num(stats.todayEggs, lang, bnNum)} {t(lang, 'pieces')}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live farm statistics */}
      <main id="farm-stats" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:py-16">
        <div className="rise mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-honey-700">{t(lang, 'liveStats')}</p>
            <h2 className="font-display text-3xl font-black tracking-tight text-brand-950 sm:text-4xl">{t(lang, 'farmToday')}</h2>
          </div>
          {remote?.updatedAt && (
            <p className="text-xs font-bold text-stone-400">
              {t(lang, 'updatedAt')}: {new Date(remote.updatedAt).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB')}
            </p>
          )}
        </div>

        {isEmpty && (
          <p className="rise mb-6 flex items-center gap-2.5 rounded-2xl bg-brand-50 px-4 py-3.5 text-sm font-bold text-brand-900 ring-1 ring-brand-100" role="status">
            <Icon name="sprout" size={18} className="shrink-0 text-brand-600" /> {t(lang, 'comingSoon')}
          </p>
        )}

        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6" aria-label={t(lang, 'liveStats')}>
          {cards.map((c, i) => (
            <article key={c.label} className={`card card-hover rise rise-${Math.min(i, 3)} p-4 sm:p-5`}>
              <span className={`mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${c.tile} text-white shadow-lg`}>
                <Icon name={c.icon} size={23} />
              </span>
              <p className="tnum text-[1.65rem] font-black leading-none tracking-tight text-brand-950 sm:text-4xl">
                <CountUp value={c.value} format={(v) => num(Math.round(v), lang, bnNum)} />
                {c.unit && <span className="ml-1.5 text-sm font-extrabold text-stone-400">{c.unit}</span>}
              </p>
              <p className="mt-1 text-sm font-extrabold text-stone-500">{c.label}</p>
            </article>
          ))}
        </section>

        {/* Sectors */}
        <h2 className="font-display rise mb-6 mt-14 text-3xl font-black tracking-tight text-brand-950 sm:text-4xl">{t(lang, 'farmSectors')}</h2>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {sectors.map((x, i) => (
            <article key={x.title} className={`card card-hover rise rise-${Math.min(i, 3)} p-6`}>
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                <Icon name={x.icon} size={23} />
              </span>
              <h3 className="font-display text-xl font-black text-brand-950">{x.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-500 sm:min-h-10">{x.desc}</p>
              <p className="tnum mt-4 text-2xl font-black text-brand-700">
                {num(x.value, lang, bnNum)} <span className="text-sm font-extrabold text-stone-400">{x.unit}</span>
              </p>
            </article>
          ))}
        </section>

        {/* About + contact */}
        <section id="farm-about" className="mt-14 grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
          <article className="card rise p-6 sm:p-8">
            <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-honey-700">{t(lang, 'aboutFarm')}</p>
            <h2 className="font-display text-2xl font-black tracking-tight text-brand-950 sm:text-3xl">{farmDisplayName(profile.farmName)}</h2>
            <p className="mt-3 leading-relaxed text-stone-600">{profile.about}</p>
            <ul className="mt-6 grid gap-3 text-sm font-bold text-brand-950 sm:grid-cols-2">
              {[t(lang, 'feat1'), t(lang, 'feat2'), t(lang, 'feat3'), t(lang, 'feat4')].map((f) => (
                <li key={f} className="flex items-center gap-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                    <Icon name="check" size={13} />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </article>
          <article className="dark-panel grad-border rise rise-1 relative overflow-hidden rounded-[1.5rem] p-6 text-white shadow-xl sm:p-8">
            <div className="pattern-dots pointer-events-none absolute inset-0 opacity-20" />
            <div className="relative">
              <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-honey-300">{t(lang, 'contact')}</p>
              <h2 className="font-display text-2xl font-black tracking-tight">{farmDisplayName(profile.farmName)}</h2>
              <dl className="mt-5 space-y-3.5 text-sm font-bold">
                {profile.phone && (
                  <div className="flex items-center gap-3">
                    <Icon name="phone" size={17} className="text-honey-400" />
                    <a href={`tel:${profile.phone}`} className="tnum hover:text-honey-300">{profile.phone}</a>
                  </div>
                )}
                {profile.email && (
                  <div className="flex items-center gap-3">
                    <Icon name="mail" size={17} className="text-honey-400" />
                    <a href={`mailto:${profile.email}`} className="break-all hover:text-honey-300">{profile.email}</a>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <Icon name="mapPin" size={17} className="mt-0.5 shrink-0 text-honey-400" />
                  <span>{profile.address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Icon name="globe" size={17} className="text-honey-400" />
                  <a href="https://bishwasagro.com" target="_blank" rel="noreferrer" className="hover:text-honey-300">bishwasagro.com</a>
                </div>
              </dl>
              {isLoggedIn ? (
                <a href="#/app" className="btn btn-cta mt-7 w-full !min-h-[52px]">
                  <Icon name="chart" size={17} /> {t(lang, 'panel')}
                </a>
              ) : authReady ? (
                <a href="#/login" className="btn btn-cta mt-7 w-full !min-h-[52px]">
                  <Icon name="users" size={17} /> {t(lang, 'investorEntry')}
                </a>
              ) : null}
            </div>
          </article>
        </section>
      </main>

      <Footer />
      {paletteOpen && (
        <Suspense fallback={null}>
          <SearchPalette open={paletteOpen} onClose={() => setPaletteOpen(false)}
            onNavigate={(page) => {
              try { sessionStorage.setItem('biswas-agro-target-page', page) } catch { /* noop */ }
              if (!role) enterPublic()
              window.location.hash = '#/app'
            }} />
        </Suspense>
      )}
    </div>
  )
}
