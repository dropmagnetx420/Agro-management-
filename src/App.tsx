import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { StoreProvider, useStore } from './lib/store'
import { t, type TKey } from './lib/i18n'
import { ENTITIES, entityByKey } from './lib/entities'
import Icon from './components/Icon'
import { ToastProvider, useToast } from './components/ui'
import ProfileMenu from './components/ProfileMenu'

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
function parseRoute(): Route | 'unknown' {
  const h = window.location.hash.replace(/^#/, '').split('?')[0].replace(/\/$/, '')
  if (h === '' || h === '/') return 'home'
  if (h === '/login') return 'login'
  if (h === '/fijir') return 'fijir'
  if (h === '/app') return 'app'
  return 'unknown'
}

function Shell() {
  const { state, lang, role, canEdit, setLang, supabaseConfigured, authReady, enterPublic, logout } = useStore()
  const toast = useToast()
  const [route, setRoute] = useState<Route>(() => {
    const r = parseRoute()
    return r === 'unknown' ? 'home' : r
  })
  const [page, setPage] = useState('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [globalQuery, setGlobalQuery] = useState('')

  useEffect(() => {
    const onHash = () => {
      const r = parseRoute()
      if (r === 'unknown') {
        window.history.replaceState(null, '', '#/')
        setRoute('home')
        toast(t(lang, 'unknownRoute'), 'alert')
        return
      }
      setRoute(r)
      window.scrollTo({ top: 0 })
    }
    if (parseRoute() === 'unknown') onHash()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* Panel needs a role: public visitors continue view-only. */
  useEffect(() => {
    if (route === 'app' && authReady && !role) enterPublic()
  }, [route, authReady, role, enterPublic])

  useEffect(() => {
    if (role === 'investor') setPage('investor')
    if (role === 'admin') setPage('dashboard')
    if (!role) return
    // Warm the most likely next pages during idle time (never blocks paint).
    const ric = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }).requestIdleCallback
    const warm = () => { prefetchPage('dashboard'); prefetchPage('investor'); prefetchPage('entity') }
    if (ric) ric(warm, { timeout: 2500 })
    else window.setTimeout(warm, 1200)
  }, [role])

  const go = (p: string) => { setPage(p); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase()
    if (q.length < 2) return []
    return ENTITIES.filter((e) =>
      e.bn.includes(q) || e.en.toLowerCase().includes(q) ||
      (state.data[e.key] || []).some((r) => Object.values(r).join(' ').toLowerCase().includes(q)),
    ).slice(0, 6)
  }, [globalQuery, state.data])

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
  const def = entityByKey(page)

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
      <div className="relative flex items-center gap-3 px-5 pb-5 pt-6">
        <LogoMark />
        <div className="min-w-0">
          <p className="font-display truncate text-[1.15rem] font-black leading-tight text-white">{state.settings.farmName}</p>
          <p className="truncate text-[11px] font-semibold text-stone-300/70">{t(lang, 'appTag')}</p>
        </div>
      </div>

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
              {ENTITIES.filter((e) => e.group === g.key).map((e) =>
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
            {canEdit ? t(lang, 'adminPanel') : role === 'investor' ? t(lang, 'investorPanel') : t(lang, 'publicViewer')} · {state.settings.owner}
          </p>
          <span className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
            canEdit ? 'bg-honey-500/20 text-honey-300 ring-1 ring-honey-500/40' : 'bg-white/10 text-stone-100 ring-1 ring-white/20'
          }`}>
            <Icon name={canEdit ? 'shield' : 'eye'} size={12} />
            {canEdit ? `${t(lang, 'ownerAdmin')} · ${t(lang, 'fullControl')}` : t(lang, 'viewOnly')}
          </span>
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

      <header className="no-print sticky top-0 z-30 border-b border-brand-900/[.07] bg-cream/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <button className="icon-btn !h-11 !w-11 rounded-2xl bg-white/80 shadow-sm ring-1 ring-brand-900/10 lg:hidden" aria-label={t(lang, 'menu')} onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <LogoMark size={38} />
            <span className="font-display truncate text-base font-black text-brand-950">{state.settings.farmName}</span>
          </div>

          <div className="relative ml-auto hidden w-full max-w-md sm:block">
              <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input className="input !min-h-11 !rounded-full !bg-white/85 pl-10 pr-4 shadow-sm" type="search" value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={t(lang, 'search')} aria-label={t(lang, 'search')} />
              {searchResults.length > 0 && (
                <ul className="card sheet-up absolute inset-x-0 top-full z-40 mt-2 overflow-hidden p-1.5">
                  {searchResults.map((e) => (
                    <li key={e.key}>
                      <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-brand-950 transition hover:bg-brand-50"
                        onClick={() => { go(e.key); setGlobalQuery('') }}>
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-700">
                          <Icon name={e.icon} size={16} />
                        </span>
                        {lang === 'bn' ? e.bn : e.en}
                        <Icon name="chevronRight" size={15} className="ml-auto text-stone-300" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
          </div>

          <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold ring-1 md:inline-flex ${
            canEdit ? 'bg-brand-950 text-honey-300 ring-brand-950' : 'bg-honey-500/15 text-honey-700 ring-honey-500/40'
          }`}>
            <Icon name={canEdit ? 'shield' : 'eye'} size={13} />
            {canEdit ? t(lang, 'ownerAdmin') : t(lang, 'viewOnly')}
          </span>
          <span className={`hidden items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-extrabold ring-1 lg:inline-flex ${supabaseConfigured ? 'bg-success/10 text-success ring-success/30' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
            <span className={`h-2 w-2 rounded-full ${supabaseConfigured ? 'live-dot bg-honey-500' : 'bg-amber-500'}`} />
            {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'localMode')}
          </span>

          <div className="ml-auto flex rounded-full bg-brand-950/[.06] p-1 text-sm font-extrabold ring-1 ring-brand-900/10 sm:ml-0" role="group" aria-label={t(lang, 'language')}>
            {(['bn', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                className={`min-h-9 rounded-full px-3.5 transition active:scale-95 ${lang === l ? 'bg-gradient-to-b from-brand-700 to-brand-950 text-white shadow' : 'text-brand-800 hover:bg-white/70'}`}>
                {l === 'bn' ? 'বাংলা' : 'EN'}
              </button>
            ))}
          </div>
          <ProfileMenu />
        </div>
      </header>

      <main key={page + role} className="page-in mx-auto max-w-[1440px] px-4 pb-32 pt-5 sm:px-6 sm:pt-7 lg:pb-14">
        <Suspense fallback={<PageSkeleton />}>
          {page === 'dashboard' && <Dashboard go={go} />}
          {page === 'investor' && <InvestorPanel />}
          {page === 'reports' && <Reports />}
          {page === 'settings' && <Settings />}
          {def && <EntityPage key={def.key} def={def} />}
        </Suspense>
      </main>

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
