import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import Icon from './components/Icon'
import { Avatar } from './components/ui'
import { GROUP_LABEL, MODULES, moduleByKey } from './lib/entities'
import { t } from './lib/i18n'
import { useStore } from './lib/store'
import { supabaseConfigured } from './lib/supabase'

const Home = lazy(() => import('./components/Home'))
const Dashboard = lazy(() => import('./components/Dashboard'))
const EntityPage = lazy(() => import('./components/EntityPage'))
const Investor = lazy(() => import('./components/Investor'))
const Reports = lazy(() => import('./components/Reports'))

function useHashRoute() {
  const [hash, setHash] = useState(location.hash || '#/')
  useEffect(() => {
    const on = () => { setHash(location.hash || '#/'); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash.replace(/^#/, '') || '/'
}

function LangSwitch() {
  const { lang, setLang } = useStore()
  return (
    <div className="relative flex rounded-full bg-stone-900 p-1 shrink-0" role="group" aria-label="Language / ভাষা">
      {(['bn', 'en'] as const).map((l) => (
        <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}
          className={`relative px-2.5 py-1 rounded-full text-[12.5px] font-bold transition-all ${lang === l ? 'bg-orange-600 text-white shadow' : 'text-stone-400 hover:text-white'}`}>
          {l === 'bn' ? 'বাং' : 'EN'}
        </button>
      ))}
    </div>
  )
}

function SearchPalette({ onClose }: { onClose: () => void }) {
  const { lang, data } = useStore()
  const [q, setQ] = useState('')
  const results = useMemo(() => {
    const query = q.trim().toLowerCase()
    const pages = [
      { label: t(lang, 'home'), route: '#/', icon: 'home' },
      { label: t(lang, 'dashboard'), route: '#/dashboard', icon: 'grid' },
      { label: t(lang, 'investorPanel'), route: '#/investor', icon: 'users' },
      { label: t(lang, 'reports'), route: '#/reports', icon: 'report' },
      { label: t(lang, 'settings'), route: '#/settings', icon: 'settings' },
      ...MODULES.map((m) => ({ label: m[lang], route: `#/m/${m.key}`, icon: m.icon })),
    ].filter((p) => !query || p.label.toLowerCase().includes(query))
    const records = query.length < 2 ? [] : MODULES.flatMap((m) =>
      (data[m.key] || []).filter((r) => Object.values(r).join(' ').toLowerCase().includes(query))
        .slice(0, 3).map((r) => ({ label: `${String(r[m.titleKey] ?? m[lang])} — ${m[lang]}`, route: `#/m/${m.key}`, icon: m.icon })))
    return [...pages, ...records].slice(0, 14)
  }, [q, lang, data])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-[8dvh]" role="dialog" aria-modal="true" aria-label={t(lang, 'search')}>
      <button aria-label={t(lang, 'close')} className="absolute inset-0 bg-stone-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden pop">
        <label className="flex items-center gap-3 px-5 border-b border-[#F3EBDD]">
          <Icon name="search" className="text-orange-700 shrink-0" />
          <span className="sr-only">{t(lang, 'search')}</span>
          <input autoFocus className="flex-1 min-h-14 outline-none font-medium text-stone-900 bg-transparent"
            placeholder={t(lang, 'searchHint')} value={q} onChange={(e) => setQ(e.target.value)} />
          <kbd className="text-[11px] font-bold text-stone-400 border border-stone-200 rounded px-1.5 py-0.5">ESC</kbd>
        </label>
        <ul className="max-h-[55dvh] overflow-y-auto p-2">
          {results.length === 0 && <li className="p-4 text-center text-stone-400 font-medium">{t(lang, 'noResults')}</li>}
          {results.map((r, i) => (
            <li key={i}>
              <a href={r.route} onClick={onClose} className="flex items-center gap-3 px-3.5 py-3 rounded-2xl hover:bg-orange-50 font-semibold text-stone-700">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-700 grid place-items-center shrink-0"><Icon name={r.icon} size={18} /></span>
                <span className="truncate">{r.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function App() {
  const { lang, session, photo, settings, toast, data } = useStore()
  const route = useHashRoute()
  const [searchOpen, setSearchOpen] = useState(false)
  const farmName = settings.farmName || t(lang, 'farmName')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (route === '/' + 'admin') location.hash = '#/'
  }, [route])

  const moduleKey = route.startsWith('/m/') ? route.slice(3) : ''
  const def = moduleKey ? moduleByKey(moduleKey) : undefined
  const isActive = (r: string) => route === r || (r === '/m' && route.startsWith('/m/'))

  const navMain = [
    { route: '/', label: t(lang, 'home'), icon: 'home' },
    { route: '/dashboard', label: t(lang, 'dashboard'), icon: 'grid' },
    { route: '/investor', label: t(lang, 'investorPanel'), icon: 'users' },
    { route: '/reports', label: t(lang, 'reports'), icon: 'report' },
    { route: '/settings', label: t(lang, 'settings'), icon: 'settings' },
  ]

  let page: React.ReactNode
  if (route === '/' || route === '') page = <Home />
  else if (route === '/dashboard') page = <Dashboard />
  else if (route === '/investor') page = <Investor />
  else if (route === '/reports') page = <Reports />
  else if (route === '/settings') page = <ProfileSettingsWrapper which="settings" />
  else if (route === '/profile') page = <ProfileSettingsWrapper which="profile" />
  else if (route === '/login') page = <AuthWrapper which="login" />
  else if (route === '/fijir') page = <AuthWrapper which="admin" />
  else if (def) page = <EntityPage key={def.key} def={def} />
  else page = <Home />

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-40 glass shadow-[0_1px_0_#EDE4D8]">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-5 h-16 flex items-center gap-1.5 sm:gap-3">
          <a href="#/" className="flex items-center gap-2.5 min-w-0 mr-auto" aria-label={farmName}>
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-800 text-white grid place-items-center shadow-lg shadow-orange-600/25 shrink-0">
              <Icon name="leaf" size={21} />
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-stone-900 leading-tight truncate">{farmName}</span>
              <span className="hidden sm:flex items-center gap-1 text-[11px] font-semibold text-stone-400">
                <i className={`w-1.5 h-1.5 rounded-full inline-block ${supabaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {supabaseConfigured ? t(lang, 'liveDb') : t(lang, 'savedDevice')}
              </span>
            </span>
          </a>
          <nav className="hidden lg:flex items-center gap-1" aria-label={t(lang, 'panel')}>
            {navMain.map((n) => (
              <a key={n.route} href={`#${n.route}`}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${isActive(n.route) ? 'bg-orange-700 text-white shadow' : 'text-stone-600 hover:bg-orange-50 hover:text-orange-800'}`}>
                {n.label}
              </a>
            ))}
          </nav>
          <button className="icon-btn shrink-0" aria-label={t(lang, 'search')} onClick={() => setSearchOpen(true)}>
            <Icon name="search" size={21} />
          </button>
          <LangSwitch />
          {session ? (
            <>
              <a href="#/dashboard" className="btn btn-brand !min-h-10 !py-1.5 hidden sm:inline-flex">{t(lang, 'panel')}</a>
              <a href="#/profile" aria-label={t(lang, 'profile')} className="shrink-0 rounded-full hover:ring-4 ring-orange-100 transition-shadow">
                <Avatar photo={photo} name={session.name} size={40} />
              </a>
            </>
          ) : (
            <a href="#/login" className="btn btn-brand !min-h-11 !py-1.5 !px-3.5 sm:!px-5 shrink-0">{t(lang, 'login')}</a>
          )}
        </div>
      </header>

      <div className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-5 py-4 sm:py-6 flex gap-5 items-start">
        <aside className="hidden lg:block w-60 shrink-0 sticky top-24 card p-3 max-h-[calc(100dvh-8rem)] overflow-y-auto no-print">
          <nav aria-label={t(lang, 'modules')}>
            {navMain.map((n) => (
              <a key={n.route} href={`#${n.route}`} className={`nav-link ${isActive(n.route) ? 'active' : ''}`}>
                <Icon name={n.icon} size={19} />{n.label}
              </a>
            ))}
            {(['livestock', 'money', 'people', 'ops'] as const).map((group) => (
              <div key={group} className="mt-4">
                <p className="px-3 text-[11px] font-bold tracking-wide text-stone-400 uppercase">{GROUP_LABEL[group][lang]}</p>
                <div className="mt-1.5 space-y-0.5">
                  {MODULES.filter((m) => m.group === group).map((m) => (
                    <a key={m.key} href={`#/m/${m.key}`} className={`nav-link ${route === `/m/${m.key}` ? 'active' : ''}`}>
                      <Icon name={m.icon} size={18} />
                      <span className="flex-1 truncate">{m[lang]}</span>
                      <span className={`text-[11px] font-bold ${route === `/m/${m.key}` ? 'text-white/80' : 'text-stone-400'}`}>
                        {(data[m.key] || []).length}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>
        <main className="flex-1 min-w-0 pb-24 lg:pb-6">
          <Suspense fallback={<div aria-busy="true" aria-label={t(lang, 'loading')}><div className="skeleton h-9 w-56 mb-4" /><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[0,1,2,3].map((i) => <div key={i} className="skeleton h-28" />)}</div><div className="skeleton h-64 mt-3" /></div>}>
            {page}
          </Suspense>
        </main>
      </div>

      <footer className="bg-stone-950 text-stone-300 no-print">
        <div className="max-w-7xl mx-auto px-5 py-8 grid sm:grid-cols-3 gap-6">
          <div>
            <p className="flex items-center gap-2.5 font-bold text-white text-lg">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-orange-800 grid place-items-center"><Icon name="leaf" size={19} /></span>
              {farmName}
            </p>
            <p className="text-sm text-stone-400 mt-2.5 leading-relaxed">{t(lang, 'footerNote')}</p>
          </div>
          <nav aria-label={t(lang, 'quickAccess')} className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm font-medium content-start">
            {navMain.map((n) => <a key={n.route} href={`#${n.route}`} className="hover:text-orange-300 transition-colors py-0.5">{n.label}</a>)}
            <a href="#/m/income" className="hover:text-orange-300 transition-colors py-0.5">{t(lang, 'income')}</a>
            <a href="#/m/expenses" className="hover:text-orange-300 transition-colors py-0.5">{t(lang, 'expense')}</a>
          </nav>
          <div className="text-sm">
            <p className="font-bold text-white">{t(lang, 'contact')}</p>
            {settings.phone && <p className="text-stone-400 mt-2">{settings.phone}</p>}
            {settings.address && <p className="text-stone-400 mt-1">{settings.address}</p>}
            <p className="text-stone-500 mt-3">{t(lang, 'madeFor')}</p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="max-w-7xl mx-auto px-5 py-3.5 text-xs text-stone-500 font-medium">
            © {new Date().getFullYear()} {farmName} • {t(lang, 'rights')}
          </p>
        </div>
      </footer>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 glass border-t border-[#EDE4D8] no-print"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} aria-label={t(lang, 'panel')}>
        <div className="grid grid-cols-5">
          {[
            { route: '/', label: t(lang, 'home'), icon: 'home' },
            { route: '/dashboard', label: t(lang, 'dashboard'), icon: 'grid' },
            { route: '/investor', label: t(lang, 'investors'), icon: 'users' },
            { route: '/reports', label: t(lang, 'reports'), icon: 'report' },
            { route: session ? '/profile' : '/login', label: t(lang, 'profile'), icon: 'worker' },
          ].map((n) => (
            <a key={n.route + n.label} href={`#${n.route}`}
              className={`flex flex-col items-center gap-0.5 py-2 px-0.5 text-[11px] font-bold truncate transition-colors ${isActive(n.route) ? 'text-orange-700' : 'text-stone-500'}`}>
              <span className={`px-3.5 py-1 rounded-full ${isActive(n.route) ? 'bg-orange-100' : ''}`}><Icon name={n.icon} size={20} /></span>
              {n.label}
            </a>
          ))}
        </div>
      </nav>

      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
      {toast && (
        <div className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[60] bg-stone-900 text-white font-semibold text-sm px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 pop" role="status">
          <span className="text-orange-400"><Icon name="check" size={17} /></span>{toast}
        </div>
      )}
    </div>
  )
}

function AuthWrapper({ which }: { which: 'login' | 'admin' }) {
  const [Comp, setComp] = useState<any>(null)
  useEffect(() => { import('./components/Auth').then((m) => setComp(() => (which === 'login' ? m.Login : m.AdminEntry))) }, [which])
  return Comp ? <Comp /> : null
}
function ProfileSettingsWrapper({ which }: { which: 'profile' | 'settings' }) {
  const [Comp, setComp] = useState<any>(null)
  useEffect(() => { import('./components/ProfileSettings').then((m) => setComp(() => (which === 'profile' ? m.Profile : m.SettingsPage))) }, [which])
  return Comp ? <Comp /> : null
}
