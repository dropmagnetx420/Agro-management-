import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { StoreProvider, useStore } from './lib/store'
import { t, type TKey } from './lib/i18n'
import { ENTITY_META } from './lib/entityMeta'
import { slowConnection } from './lib/config'
import Icon from './components/Icon'
import { ToastProvider, useToast } from './components/toast'
const ProfileMenu = lazy(() => import('./components/ProfileMenu'))
const SearchPalette = lazy(() => import('./components/SearchPalette'))
import { SearchTrigger } from './components/SearchTrigger'
import { farmDisplayName, ownerDisplayName } from './lib/format'
import Footer from './components/Footer'
import { useBackLayer } from './lib/backStack'

/* Page-level code splitting: the shell loads first, each page is its own
   chunk fetched on navigation (or prefetched on nav hover/focus). */
const pageLoaders = {
  home: () => import('./components/Home'),
  login: () => import('./components/Login'),
  fijir: () => import('./components/Login').then((m) => ({ default: m.AdminGate })),
  dashboard: () => import('./components/Dashboard'),
  entity: () => import('./components/EntityPage'),
  investor: () => import('./components/InvestorPanel'),
  reports: () => import('./components/Reports'),
  settings: () => import('./components/Settings'),
}
const Home = lazy(pageLoaders.home)
const Login = lazy(pageLoaders.login)
const AdminGate = lazy(pageLoaders.fijir)
const Dashboard = lazy(pageLoaders.dashboard)
const EntityPage = lazy(pageLoaders.entity)
const InvestorPanel = lazy(pageLoaders.investor)
const Reports = lazy(pageLoaders.reports)
const Settings = lazy(pageLoaders.settings)

const prefetched = new Set<string>()
function prefetchPage(page: string) {
  if (slowConnection()) return // save data on 2G/3G / data-saver
  const key = page in pageLoaders ? page : 'entity'
  if (prefetched.has(key)) return
  prefetched.add(key)
  void pageLoaders[key as keyof typeof pageLoaders]()
}

function PageSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-16 w-2/3 max-w-md" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-32" />)}
      </div>
      <div className="skeleton h-72" />
    </div>
  )
}

const GROUPS: { key: string; label: TKey }[] = [
  { key: 'livestock', label: 'grpLivestock' },
  { key: 'money', label: 'grpMoney' },
  { key: 'investor', label: 'grpInvestor' },
  { key: 'ops', label: 'grpOps' },
]

function LogoMark({ size = 46 }: { size?: number }) {
  return (
    <span className="grad-border relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-honey-300 via-honey-400 to-honey-600 text-brand-950 shadow-lg shadow-honey-600/40"
      style={{ width: size, height: size }}>
      <span className="pattern-dots absolute inset-0 opacity-40" />
      <Icon name="sprout" size={size * 0.58} className="relative" />
    </span>
  )
}

/* Hash routing (works on GitHub Pages subpath and Vercel root):
     #/       public home — farm information, no login needed
     #/login  Google / email / phone login & signup
     #/fijir  owner/admin entry ONLY (never linked in the public UI)
     #/app    panel (admin edits; investor/public view-only)
   #/admin and unknown routes go home — they never expose the panel.
   Route obscurity is not security: Supabase Auth + RLS + the admin
   email allowlist are the real boundary (see README). */
type Route = 'home' | 'login' | 'fijir' | 'app'
/* Panel pages live in the hash (#/app/cattle) so the phone/browser
   Back button walks back through pages instead of leaving the app. */
function parseRoute(): { route: Route | 'unknown'; page: string } {
  const h = window.location.hash.replace(/^#/, '').split('?')[0].replace(/\/$/, '')
  if (h === '' || h === '/') return { route: 'home', page: 'dashboard' }
  if (h === '/login') return { route: 'login', page: 'dashboard' }
  if (h === '/fijir') return { route: 'fijir', page: 'dashboard' }
  if (h === '/app') return { route: 'app', page: 'dashboard' }
  if (h.startsWith('/app/')) return { route: 'app', page: h.slice(5) || 'dashboard' }
  return { route: 'unknown', page: 'dashboard' }
}

function Shell() {
  const { state, lang, role, canEdit, setLang, supabaseConfigured, authReady, enterPublic, logout } = useStore()
  const toast = useToast()
  const [route, setRoute] = useState<Route>(() => {
    const r = parseRoute().route
    return r === 'unknown' ? 'home' : r
  })
  const [page, setPage] = useState(() => parseRoute().page)
  const [menuOpen, setMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onHash = () => {
      const { route: r, page: pg } = parseRoute()
      if (r === 'unknown') {
        window.history.replaceState(null, '', '#/')
        setRoute('home')
        toast(t(lang, 'unknownRoute'), 'alert')
        return
      }
      setRoute(r)
      if (r === 'app') setPage(pg)
      setMenuOpen(false)
      window.scrollTo({ top: 0 })
    }
    if (parseRoute().route === 'unknown') onHash()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* Panel needs a role: public visitors continue view-only. */
  useEffect(() => {
    if (route === 'app' && authReady && !role) enterPublic()
  }, [route, authReady, role, enterPublic])

  useEffect(() => {
    if (role === 'investor' && parseRoute().page === 'dashboard') {
      window.history.replaceState(null, '', '#/app/investor')
      setPage('investor')
    }
    if (!role) return
    // Warm the most likely next pages during idle time (never blocks paint).
    const ric = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }).requestIdleCallback
    const warm = () => { prefetchPage('dashboard'); prefetchPage('investor'); prefetchPage('entity') }
    if (ric) ric(warm, { timeout: 2500 })
    else window.setTimeout(warm, 1200)
  }, [role])

  const go = (p: string) => {
    setMenuOpen(false)
    const target = p === 'dashboard' ? '#/app' : `#/app/${p}`
    if (window.location.hash === target) { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }
    else window.location.hash = target // pushes history -> Back returns here
  }
  /* No back button in the header — each sub-page carries its own small
     back button next to its title (PageHeader). Browser/phone Back
     walks the hash history; modal layers close first (backStack). */
  useBackLayer(menuOpen, () => setMenuOpen(false))

  /* ⌘K / Ctrl+K opens the command-palette search. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* Home-page search hands over its target module via sessionStorage. */
  useEffect(() => {
    if (route !== 'app') return
    try {
      const target = sessionStorage.getItem('biswas-agro-target-page')
      if (target) { sessionStorage.removeItem('biswas-agro-target-page'); window.location.hash = target === 'dashboard' ? '#/app' : `#/app/${target}` }
    } catch { /* noop */ }
  }, [route])


  if (route === 'home') return <Suspense fallback={<div className="min-h-dvh" />}><Home /></Suspense>
  if (route === 'login') return <Suspense fallback={<div className="dark-panel min-h-dvh" />}><Login /></Suspense>
  if (route === 'fijir' && role !== 'admin') {
    return <Suspense fallback={<div className="dark-panel min-h-dvh" />}><AdminGate /></Suspense>
  }
  if (!role) {
    return (
      <div className="grid min-h-dvh place-items-center px-4">
        <p className="text-sm font-extrabold text-stone-500">{t(lang, 'loading')}</p>
      </div>
    )
  }

  const isInvestor = role !== 'admin'
  const def = ENTITY_META.find((e) => e.key === page)
  const pageLabel = def
    ? (lang === 'bn' ? def.bn : def.en)
    : page === 'investor' ? t(lang, 'investorPanel')
    : page === 'reports' ? t(lang, 'reports')
    : page === 'settings' ? t(lang, 'settings')
    : t(lang, 'dashboard')

  const navItem = (key: string, icon: string, label: string, badge?: number) => (
    <button key={key} onClick={() => go(key)} aria-current={page === key ? 'page' : undefined}
      onMouseEnter={() => prefetchPage(key)} onFocus={() => prefetchPage(key)} onTouchStart={() => prefetchPage(key)}
      className={`nav-item ${page === key ? 'nav-item-active' : ''}`}>
      <Icon name={icon} size={19} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className={`tnum rounded-full px-2 py-0.5 text-[11px] font-extrabold ${page === key ? 'bg-white/20 text-white' : 'bg-white/10 text-stone-200/80'}`}>
          {badge}
        </span>
      )}
    </button>
  )

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-hidden">
      <div className="pattern-dots pointer-events-none absolute inset-x-0 top-0 h-44 opacity-30 [mask-image:linear-gradient(180deg,black,transparent)]" />
      <a href="#/" className="relative flex items-center gap-3 px-5 pb-5 pt-6" aria-label={t(lang, 'home')}>
        <LogoMark />
        <div className="min-w-0">
          <p className="font-display truncate text-[1.15rem] font-black leading-tight text-white">{farmDisplayName(state.settings.farmName)}</p>
          <p className="truncate text-[11px] font-semibold text-stone-300/70">{t(lang, 'appTag')}</p>
        </div>
      </a>

      <nav className="scrollbar-thin relative flex-1 space-y-6 overflow-y-auto px-4 pb-4" aria-label="Main">
        <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-honey-300/70">{t(lang, 'overview')}</p>
            {navItem('dashboard', 'home', t(lang, 'dashboard'))}
            {navItem('investor', 'users', t(lang, 'investorPanel'), (state.data.investors || []).length)}
          </div>
        {GROUPS.map((g) => (
          <div key={g.key}>
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-stone-300/45">
              {t(lang, g.label)}
            </p>
            <div className="space-y-1">
              {ENTITY_META.filter((e) => e.group === g.key).map((e) =>
                navItem(e.key, e.icon, lang === 'bn' ? e.bn : e.en, (state.data[e.key] || []).length),
              )}
            </div>
          </div>
        ))}
        <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-stone-300/45">{t(lang, 'reports')}</p>
            {navItem('reports', 'chart', t(lang, 'reports'))}
            {navItem('settings', 'settings', t(lang, 'settings'))}
          </div>
      </nav>

      <div className="relative p-4">
        <div className="glass grad-border rounded-3xl p-4">
          <div className="flex items-center gap-2.5">
            <span className={`h-2.5 w-2.5 rounded-full ${supabaseConfigured ? 'live-dot bg-honey-400' : 'bg-amber-400'}`} />
            <p className="text-[13px] font-extrabold text-white">
              {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'localMode')}
            </p>
          </div>
          <p className="mt-1 text-xs font-medium text-stone-200/70">
            {canEdit ? t(lang, 'adminPanel') : role === 'investor' ? t(lang, 'investorPanel') : t(lang, 'publicViewer')} · {ownerDisplayName(state.settings.owner)}
          </p>
          {canEdit && (
            <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-honey-500/20 px-2.5 py-1 text-[11px] font-extrabold text-honey-300 ring-1 ring-honey-500/40">
              <Icon name="shield" size={12} /> {t(lang, 'ownerAdmin')}
            </span>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href="#/"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 text-[12.5px] font-bold text-white transition hover:bg-white/20 active:scale-95">
              <Icon name="home" size={14} /> {t(lang, 'home')}
            </a>
            <button onClick={() => void logout().then(() => { window.location.hash = '#/' })}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-honey-400 px-2 text-[12.5px] font-extrabold text-brand-950 transition hover:bg-honey-300 active:scale-95">
              <Icon name="logout" size={14} /> {t(lang, 'logout')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  const mobileTabs = isInvestor
    ? [
        { key: 'dashboard', icon: 'home', label: t(lang, 'dashboard') },
        { key: 'cattle', icon: 'cow', label: lang === 'bn' ? 'গরু' : 'Cattle' },
        { key: 'reports', icon: 'chart', label: t(lang, 'reports'), center: true },
        { key: 'investor', icon: 'users', label: t(lang, 'portfolio') },
        { key: 'settings', icon: 'settings', label: t(lang, 'settings') },
      ]
    : [
        { key: 'dashboard', icon: 'home', label: t(lang, 'dashboard') },
        { key: 'cattle', icon: 'cow', label: lang === 'bn' ? 'গরু' : 'Cattle' },
        { key: 'income', icon: 'plus', label: t(lang, 'quickAdd'), center: true },
        { key: 'expenses', icon: 'trendDown', label: t(lang, 'expense') },
        { key: 'reports', icon: 'chart', label: t(lang, 'reports') },
      ]

  return (
    <div className="min-h-dvh lg:pl-[17.5rem]">
      <aside className="no-print dark-panel fixed inset-y-0 left-0 z-40 hidden w-[17.5rem] shadow-2xl shadow-brand-950/40 lg:block">
        {sidebar}
      </aside>

      {menuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button className="fade-in absolute inset-0 bg-brand-950/65 backdrop-blur-sm" aria-label={t(lang, 'cancel')} onClick={() => setMenuOpen(false)} />
          <aside className="dark-panel sheet-up absolute inset-y-0 left-0 w-[19rem] max-w-[86vw] shadow-2xl" style={{ animationName: 'fadeIn' }}>
            <button className="icon-btn absolute right-3 top-4 z-10 !text-white hover:!bg-white/10" aria-label={t(lang, 'cancel')} onClick={() => setMenuOpen(false)}>
              <Icon name="x" size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <header className="no-print sticky top-0 z-30 bg-cream/90 shadow-[0_12px_32px_-20px_rgba(154,52,18,.45)] backdrop-blur-xl">
        <div className="h-[3px] bg-gradient-to-r from-honey-400 via-brand-600 to-brand-950" aria-hidden="true" />
        <div className="mx-auto flex min-h-16 max-w-[1440px] flex-wrap items-center gap-2 border-b py-2 lg:h-16 lg:flex-nowrap lg:py-0 border-brand-900/[.07] px-3 sm:gap-3 sm:px-6">
          <button className="icon-btn !h-11 !w-11 shrink-0 rounded-2xl bg-white/80 shadow-sm ring-1 ring-brand-900/10 lg:hidden" aria-label={t(lang, 'menu')} onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          {/* Mobile brand / desktop page context */}
          <a href="#/" className="flex min-w-0 items-center gap-2.5 lg:hidden" aria-label={t(lang, 'home')}>
            <LogoMark size={38} />
            <span className="min-w-0">
              <span className="font-display block max-w-[8.5rem] truncate text-[15px] font-black leading-tight text-brand-950 min-[420px]:max-w-none">{farmDisplayName(state.settings.farmName)}</span>
              <span className="hidden truncate text-[10.5px] font-bold text-stone-500 min-[420px]:block">{t(lang, 'tagline')}</span>
            </span>
          </a>
          <div className="hidden min-w-0 lg:block" aria-label="Breadcrumb">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-stone-400">
              {farmDisplayName(state.settings.farmName)}
              <Icon name="chevronRight" size={12} className="text-brand-500" />
              <span className="text-brand-700">{pageLabel}</span>
            </p>
            <p className="font-display truncate text-lg font-black leading-tight text-brand-950">{pageLabel}</p>
          </div>

          <div className="ml-auto hidden min-w-0 flex-1 justify-end md:flex">
            <SearchTrigger onOpen={() => setPaletteOpen(true)} />
          </div>

          <span className={`hidden h-8 shrink-0 items-center gap-2 rounded-full px-3 text-[11px] font-extrabold ring-1 xl:inline-flex ${supabaseConfigured ? 'bg-success/10 text-success ring-success/30' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
            <span className={`h-2 w-2 rounded-full ${supabaseConfigured ? 'live-dot bg-honey-500' : 'bg-amber-500'}`} />
            {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'localMode')}
          </span>

          <span className="ml-auto shrink-0 md:hidden">
            <SearchTrigger compact onOpen={() => setPaletteOpen(true)} />
          </span>
          <div className="flex shrink-0 rounded-full bg-brand-950/[.06] p-1 text-[13px] font-extrabold ring-1 ring-brand-900/10 sm:text-sm" role="group" aria-label={t(lang, 'language')}>
            {(['bn', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                className={`min-h-9 rounded-full px-2.5 transition active:scale-95 sm:px-3.5 ${lang === l ? 'bg-gradient-to-b from-brand-700 to-brand-950 text-white shadow' : 'text-brand-800 hover:bg-white/70'}`}>
                {l === 'bn' ? 'বাংলা' : 'EN'}
              </button>
            ))}
          </div>
          <Suspense fallback={<span className="h-11 w-11 shrink-0 rounded-full bg-white/70 ring-1 ring-brand-900/10" aria-hidden="true" />}><ProfileMenu /></Suspense>
        </div>
      </header>

      <main key={page + role} className="page-in mx-auto max-w-[1440px] px-3.5 pb-[calc(8.5rem+env(safe-area-inset-bottom))] pt-4 min-[400px]:px-4 sm:px-6 sm:pt-7 lg:pb-14">
        <Suspense fallback={<PageSkeleton />}>
          {page === 'dashboard' && <Dashboard go={go} />}
          {page === 'investor' && <InvestorPanel />}
          {page === 'reports' && <Reports />}
          {page === 'settings' && <Settings />}
          {def && <EntityPage key={def.key} defKey={def.key} />}
        </Suspense>
      </main>

      <div className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <Footer compact />
      </div>

      <nav className="no-print fixed inset-x-3 bottom-3 z-40 lg:hidden" aria-label="Mobile">
        <div className="dark-panel grad-border mx-auto grid max-w-lg rounded-[1.6rem] px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-2xl shadow-brand-950/50"
          style={{ gridTemplateColumns: `repeat(${mobileTabs.length}, 1fr)` }}>
          {mobileTabs.map((tab) => tab.center ? (
            <button key={tab.key} onClick={() => go(tab.key)} aria-label={tab.label}
              className="relative -mt-7 flex flex-col items-center gap-1 text-[11px] font-extrabold text-honey-300">
              <span className="grad-border grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-honey-300 to-honey-600 text-brand-950 shadow-xl shadow-honey-600/50 ring-4 ring-cream transition active:scale-90">
                <Icon name={tab.icon} size={26} />
              </span>
              {tab.label}
            </button>
          ) : (
            <button key={tab.key} onClick={() => go(tab.key)} aria-current={page === tab.key ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                page === tab.key ? 'bg-white/12 text-honey-300' : 'text-stone-300/70'
              }`}>
              <Icon name={tab.icon} size={21} />
              <span className="max-w-full truncate">{tab.label}</span>
              {page === tab.key && <span className="h-1 w-6 rounded-full bg-honey-400 shadow-[0_0_8px_rgba(194,65,12,.9)]" />}
            </button>
          ))}
        </div>
      </nav>
      {paletteOpen && (
        <Suspense fallback={null}>
          <SearchPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onNavigate={go} />
        </Suspense>
      )}
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </StoreProvider>
  )
}
