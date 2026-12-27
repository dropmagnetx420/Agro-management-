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

const GROUPS: { key: string; label: TKey }[] = [
  { key: 'livestock', label: 'grpLivestock' },
  { key: 'money', label: 'grpMoney' },
  { key: 'investor', label: 'grpInvestor' },
  { key: 'ops', label: 'grpOps' },
]

function Shell() {
  const { state, lang, role, setRole, setLang, supabaseConfigured } = useStore()
  const [page, setPage] = useState('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [globalQuery, setGlobalQuery] = useState('')

  useEffect(() => {
    if (role === 'investor') setPage('investor')
    if (role === 'admin') setPage('dashboard')
  }, [role])

  const go = (p: string) => { setPage(p); setMenuOpen(false); window.scrollTo({ top: 0 }) }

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

  const navItem = (key: string, icon: string, label: string) => (
    <button
      key={key}
      onClick={() => go(key)}
      aria-current={page === key ? 'page' : undefined}
      className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold transition ${
        page === key
          ? 'bg-harvest-400 text-forest-950 shadow-lg shadow-black/20'
          : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
      }`}
    >
      <Icon name={icon} size={19} className="shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  )

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-harvest-400 text-forest-950">
          <Icon name="leaf" size={24} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold leading-tight text-white">{state.settings.farmName}</p>
          <p className="truncate text-[11px] font-semibold text-emerald-200/70">{t(lang, 'appTag')}</p>
        </div>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Main">
        {!isInvestor && (
          <div className="space-y-1">
            {navItem('dashboard', 'home', t(lang, 'dashboard'))}
            {navItem('investor', 'users', t(lang, 'investorPanel'))}
          </div>
        )}
        {isInvestor && <div className="space-y-1">{navItem('investor', 'users', t(lang, 'investorPanel'))}</div>}
        {!isInvestor && GROUPS.map((g) => (
          <div key={g.key}>
            <p className="px-3.5 pb-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-200/50">
              {t(lang, g.label)}
            </p>
            <div className="space-y-1">
              {ENTITIES.filter((e) => e.group === g.key).map((e) =>
                navItem(e.key, e.icon, lang === 'bn' ? e.bn : e.en),
              )}
            </div>
          </div>
        ))}
        {!isInvestor && (
          <div className="space-y-1">
            {navItem('reports', 'chart', t(lang, 'reports'))}
            {navItem('settings', 'settings', t(lang, 'settings'))}
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 p-4">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-emerald-100">
          <span className={`h-2 w-2 rounded-full ${supabaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'demoMode')}
          {' · '}{isInvestor ? t(lang, 'investorPanel') : t(lang, 'adminPanel')}
        </p>
        <button onClick={() => setRole(null)}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold text-emerald-50/85 transition hover:bg-white/10 hover:text-white">
          <Icon name="logout" size={19} /> {t(lang, 'logout')}
        </button>
      </div>
    </div>
  )

  const mobileTabs = isInvestor
    ? [{ key: 'investor', icon: 'users', label: t(lang, 'investorPanel') }]
    : [
        { key: 'dashboard', icon: 'home', label: t(lang, 'dashboard') },
        { key: 'cattle', icon: 'cow', label: lang === 'bn' ? 'গরু' : 'Cattle' },
        { key: 'income', icon: 'trendUp', label: t(lang, 'income') },
        { key: 'expenses', icon: 'trendDown', label: t(lang, 'expense') },
        { key: 'reports', icon: 'chart', label: t(lang, 'reports') },
      ]

  return (
    <div className="min-h-dvh lg:pl-72">
      {/* desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-72 bg-gradient-to-b from-forest-900 via-forest-950 to-[#071a10] lg:block">
        {sidebar}
      </aside>

      {/* mobile drawer */}
      {menuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-forest-950/60 backdrop-blur-[2px]" aria-label={t(lang, 'cancel')} onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-gradient-to-b from-forest-900 to-forest-950 shadow-2xl">
            <button className="icon-btn absolute right-3 top-3 !text-white hover:!bg-white/10" aria-label={t(lang, 'cancel')} onClick={() => setMenuOpen(false)}>
              <Icon name="x" size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      {/* topbar */}
      <header className="no-print sticky top-0 z-30 border-b border-forest-900/10 bg-[#f4f1e8]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <button className="icon-btn lg:hidden" aria-label="Menu" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          <div className="flex items-center gap-2 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest-800 text-harvest-400">
              <Icon name="leaf" size={19} />
            </span>
            <span className="font-extrabold text-forest-900">{state.settings.farmName}</span>
          </div>

          {!isInvestor && (
            <div className="relative ml-auto hidden w-full max-w-sm sm:block">
              <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                className="input !min-h-11 pl-9" type="search" value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={t(lang, 'search')} aria-label={t(lang, 'search')}
              />
              {searchResults.length > 0 && (
                <ul className="card absolute inset-x-0 top-full z-40 mt-2 overflow-hidden p-1.5">
                  {searchResults.map((e) => (
                    <li key={e.key}>
                      <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold hover:bg-forest-50"
                        onClick={() => { go(e.key); setGlobalQuery('') }}>
                        <Icon name={e.icon} size={17} className="text-forest-700" />
                        {lang === 'bn' ? e.bn : e.en}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className={`flex rounded-full bg-forest-900/5 p-1 text-sm font-bold ring-1 ring-forest-900/10 ${isInvestor ? 'ml-auto' : ''}`} role="group" aria-label={t(lang, 'language')}>
            {(['bn', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                className={`min-h-9 rounded-full px-3.5 ${lang === l ? 'bg-forest-800 text-white' : 'text-forest-800'}`}>
                {l === 'bn' ? 'বাংলা' : 'EN'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-12">
        {page === 'dashboard' && !isInvestor && <Dashboard go={go} />}
        {page === 'investor' && <InvestorPanel />}
        {page === 'reports' && !isInvestor && <Reports />}
        {page === 'settings' && !isInvestor && <Settings />}
        {def && !isInvestor && <EntityPage key={def.key} def={def} />}
        {isInvestor && page !== 'investor' && <InvestorPanel />}
      </main>

      {/* mobile bottom nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-forest-900/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Mobile">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${mobileTabs.length}, 1fr)` }}>
          {mobileTabs.map((tab) => (
            <button key={tab.key} onClick={() => go(tab.key)} aria-current={page === tab.key ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-bold ${
                page === tab.key ? 'text-forest-800' : 'text-stone-400'
              }`}>
              <Icon name={tab.icon} size={21} />
              <span className="max-w-full truncate">{tab.label}</span>
              {page === tab.key && <span className="h-1 w-6 rounded-full bg-harvest-500" />}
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
      <Shell />
    </StoreProvider>
  )
}
