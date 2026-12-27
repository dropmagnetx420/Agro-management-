import { useEffect, useMemo, useState } from 'react'
import { StoreProvider, useStore } from './lib/store'
import { t, type TKey } from './lib/i18n'
import { ENTITIES, entityByKey } from './lib/entities'
import Icon from './components/Icon'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import EntityPage from './components/EntityPage'
import InvestorPanel from './components/InvestorPanel'
import Reports from './components/Reports'
import Settings from './components/Settings'
import { ToastProvider } from './components/ui'

const GROUPS: { key: string; label: TKey }[] = [
  { key: 'livestock', label: 'grpLivestock' },
  { key: 'money', label: 'grpMoney' },
  { key: 'investor', label: 'grpInvestor' },
  { key: 'ops', label: 'grpOps' },
]

function LogoMark({ size = 46 }: { size?: number }) {
  return (
    <span className="grad-border relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-harvest-300 via-harvest-400 to-harvest-600 text-forest-950 shadow-lg shadow-harvest-600/40"
      style={{ width: size, height: size }}>
      <span className="pattern-dots absolute inset-0 opacity-40" />
      <Icon name="sprout" size={size * 0.58} className="relative" />
    </span>
  )
}

function Shell() {
  const { state, lang, role, setRole, setLang, supabaseConfigured } = useStore()
  const [page, setPage] = useState('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [globalQuery, setGlobalQuery] = useState('')

  useEffect(() => {
    if (role === 'investor') setPage('investor')
    if (role === 'admin') setPage('dashboard')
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

  if (!role) return <Login />

  const isInvestor = role === 'investor'
  const def = entityByKey(page)

  const navItem = (key: string, icon: string, label: string, badge?: number) => (
    <button key={key} onClick={() => go(key)} aria-current={page === key ? 'page' : undefined}
      className={`nav-item ${page === key ? 'nav-item-active' : ''}`}>
      <Icon name={icon} size={19} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className={`tnum rounded-full px-2 py-0.5 text-[11px] font-extrabold ${page === key ? 'bg-forest-950/15 text-forest-950' : 'bg-white/10 text-emerald-100/80'}`}>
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
          <p className="truncate text-[11px] font-semibold text-emerald-200/70">{t(lang, 'appTag')}</p>
        </div>
      </div>

      <nav className="scrollbar-thin relative flex-1 space-y-6 overflow-y-auto px-4 pb-4" aria-label="Main">
        {!isInvestor && (
          <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-harvest-300/70">{t(lang, 'overview')}</p>
            {navItem('dashboard', 'home', t(lang, 'dashboard'))}
            {navItem('investor', 'users', t(lang, 'investorPanel'), (state.data.investors || []).length)}
          </div>
        )}
        {isInvestor && (
          <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-harvest-300/70">{t(lang, 'overview')}</p>
            {navItem('investor', 'users', t(lang, 'investorPanel'))}
          </div>
        )}
        {!isInvestor && GROUPS.map((g) => (
          <div key={g.key}>
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-emerald-200/45">
              {t(lang, g.label)}
            </p>
            <div className="space-y-1">
              {ENTITIES.filter((e) => e.group === g.key).map((e) =>
                navItem(e.key, e.icon, lang === 'bn' ? e.bn : e.en, (state.data[e.key] || []).length),
              )}
            </div>
          </div>
        ))}
        {!isInvestor && (
          <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-emerald-200/45">{t(lang, 'reports')}</p>
            {navItem('reports', 'chart', t(lang, 'reports'))}
            {navItem('settings', 'settings', t(lang, 'settings'))}
          </div>
        )}
      </nav>

      <div className="relative p-4">
        <div className="glass grad-border rounded-3xl p-4">
          <div className="flex items-center gap-2.5">
            <span className={`h-2.5 w-2.5 rounded-full ${supabaseConfigured ? 'live-dot bg-emerald-400' : 'bg-amber-400'}`} />
            <p className="text-[13px] font-extrabold text-white">
              {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'demoMode')}
            </p>
          </div>
          <p className="mt-1 text-xs font-medium text-emerald-100/70">
            {isInvestor ? t(lang, 'investorPanel') : t(lang, 'adminPanel')} · {state.settings.owner}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => setRole(isInvestor ? 'admin' : 'investor')}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 text-[12.5px] font-bold text-white transition hover:bg-white/20 active:scale-95">
              <Icon name="refresh" size={14} /> {t(lang, 'switchRole')}
            </button>
            <button onClick={() => setRole(null)}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-harvest-400 px-2 text-[12.5px] font-extrabold text-forest-950 transition hover:bg-harvest-300 active:scale-95">
              <Icon name="logout" size={14} /> {t(lang, 'logout')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  const mobileTabs = isInvestor
    ? [{ key: 'investor', icon: 'users', label: t(lang, 'investorPanel') }]
    : [
        { key: 'dashboard', icon: 'home', label: t(lang, 'dashboard') },
        { key: 'cattle', icon: 'cow', label: lang === 'bn' ? 'গরু' : 'Cattle' },
        { key: 'income', icon: 'plus', label: t(lang, 'quickAdd'), center: true },
        { key: 'expenses', icon: 'trendDown', label: t(lang, 'expense') },
        { key: 'reports', icon: 'chart', label: t(lang, 'reports') },
      ]

  return (
    <div className="min-h-dvh lg:pl-[17.5rem]">
      <aside className="no-print dark-panel fixed inset-y-0 left-0 z-40 hidden w-[17.5rem] shadow-2xl shadow-forest-950/40 lg:block">
        {sidebar}
      </aside>

      {menuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button className="fade-in absolute inset-0 bg-forest-950/65 backdrop-blur-sm" aria-label={t(lang, 'cancel')} onClick={() => setMenuOpen(false)} />
          <aside className="dark-panel sheet-up absolute inset-y-0 left-0 w-[19rem] max-w-[86vw] shadow-2xl" style={{ animationName: 'fadeIn' }}>
            <button className="icon-btn absolute right-3 top-4 z-10 !text-white hover:!bg-white/10" aria-label={t(lang, 'cancel')} onClick={() => setMenuOpen(false)}>
              <Icon name="x" size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <header className="no-print sticky top-0 z-30 border-b border-forest-900/[.07] bg-[#f7f3e9]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <button className="icon-btn !h-11 !w-11 rounded-2xl bg-white/80 shadow-sm ring-1 ring-forest-900/10 lg:hidden" aria-label={t(lang, 'menu')} onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <LogoMark size={38} />
            <span className="font-display truncate text-base font-black text-forest-950">{state.settings.farmName}</span>
          </div>

          {!isInvestor && (
            <div className="relative ml-auto hidden w-full max-w-md sm:block">
              <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input className="input !min-h-11 !rounded-full !bg-white/85 pl-10 pr-4 shadow-sm" type="search" value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={t(lang, 'search')} aria-label={t(lang, 'search')} />
              {searchResults.length > 0 && (
                <ul className="card sheet-up absolute inset-x-0 top-full z-40 mt-2 overflow-hidden p-1.5">
                  {searchResults.map((e) => (
                    <li key={e.key}>
                      <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-forest-950 transition hover:bg-forest-50"
                        onClick={() => { go(e.key); setGlobalQuery('') }}>
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest-50 text-forest-700">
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
          )}

          <span className={`hidden items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-extrabold ring-1 md:inline-flex ${supabaseConfigured ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200'} ${isInvestor ? 'ml-auto' : ''}`}>
            <span className={`h-2 w-2 rounded-full ${supabaseConfigured ? 'live-dot bg-emerald-500' : 'bg-amber-500'}`} />
            {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'demoMode')}
          </span>

          <div className={`flex rounded-full bg-forest-950/[.06] p-1 text-sm font-extrabold ring-1 ring-forest-900/10 ${isInvestor ? '' : 'ml-auto sm:ml-0'}`} role="group" aria-label={t(lang, 'language')}>
            {(['bn', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                className={`min-h-9 rounded-full px-3.5 transition active:scale-95 ${lang === l ? 'bg-gradient-to-b from-forest-700 to-forest-950 text-white shadow' : 'text-forest-800 hover:bg-white/70'}`}>
                {l === 'bn' ? 'বাংলা' : 'EN'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main key={page + role} className="page-in mx-auto max-w-[1440px] px-4 pb-32 pt-5 sm:px-6 sm:pt-7 lg:pb-14">
        {page === 'dashboard' && !isInvestor && <Dashboard go={go} />}
        {page === 'investor' && <InvestorPanel />}
        {page === 'reports' && !isInvestor && <Reports />}
        {page === 'settings' && !isInvestor && <Settings />}
        {def && !isInvestor && <EntityPage key={def.key} def={def} />}
        {isInvestor && page !== 'investor' && <InvestorPanel />}
      </main>

      <nav className="no-print fixed inset-x-3 bottom-3 z-40 lg:hidden" aria-label="Mobile">
        <div className="dark-panel grad-border mx-auto grid max-w-lg rounded-[1.6rem] px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-2xl shadow-forest-950/50"
          style={{ gridTemplateColumns: `repeat(${mobileTabs.length}, 1fr)` }}>
          {mobileTabs.map((tab) => tab.center ? (
            <button key={tab.key} onClick={() => go(tab.key)} aria-label={tab.label}
              className="relative -mt-7 flex flex-col items-center gap-1 text-[11px] font-extrabold text-harvest-300">
              <span className="grad-border grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-harvest-300 to-harvest-600 text-forest-950 shadow-xl shadow-harvest-600/50 ring-4 ring-[#f3efe2] transition active:scale-90">
                <Icon name="plus" size={26} />
              </span>
              {tab.label}
            </button>
          ) : (
            <button key={tab.key} onClick={() => go(tab.key)} aria-current={page === tab.key ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                page === tab.key ? 'bg-white/12 text-harvest-300' : 'text-emerald-100/60'
              }`}>
              <Icon name={tab.icon} size={21} />
              <span className="max-w-full truncate">{tab.label}</span>
              {page === tab.key && <span className="h-1 w-6 rounded-full bg-harvest-400 shadow-[0_0_8px_rgba(251,191,36,.9)]" />}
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
