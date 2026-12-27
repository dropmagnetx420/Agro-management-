import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { ENTITY_META } from '../lib/entityMeta'
import Icon from './Icon'
import { farmDisplayName } from '../lib/format'
import { useBackLayer } from '../lib/backStack'

/* Unique command-palette search: floating pill trigger with an orange
   gradient icon + ⌘K chip; opens a premium overlay (module + record
   search, quick links, recent searches, keyboard navigation).
   Mobile: icon tap opens a full-width sheet. */

const RECENT_KEY = 'biswas-agro-recent-search-v1'

interface Hit { page: string; icon: string; title: string; sub: string }

export default function SearchPalette({ open, onClose, onNavigate }: {
  open: boolean
  onClose: () => void
  onNavigate: (page: string) => void
}) {
  const { state, lang } = useStore()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as string[] } catch { return [] }
  })
  const inputRef = useRef<HTMLInputElement>(null)
  useBackLayer(open, onClose)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(0)
    const id = window.setTimeout(() => inputRef.current?.focus(), 60)
    document.body.style.overflow = 'hidden'
    return () => { window.clearTimeout(id); document.body.style.overflow = '' }
  }, [open])

  const quick: Hit[] = useMemo(() => [
    { page: 'dashboard', icon: 'home', title: t(lang, 'dashboard'), sub: farmDisplayName(state.settings.farmName) },
    { page: 'investor', icon: 'users', title: t(lang, 'investorPanel'), sub: t(lang, 'portfolio') },
    { page: 'reports', icon: 'chart', title: t(lang, 'reports'), sub: t(lang, 'netProfit') },
    { page: 'income', icon: 'trendUp', title: t(lang, 'income'), sub: t(lang, 'grpMoney') },
    { page: 'cattle', icon: 'cow', title: t(lang, 'cattleCount'), sub: t(lang, 'grpLivestock') },
    { page: 'settings', icon: 'settings', title: t(lang, 'settings'), sub: farmDisplayName(state.settings.farmName) },
  ], [lang, state.settings.farmName])

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 1) return quick
    const out: Hit[] = []
    for (const e of ENTITY_META) {
      if (e.bn.includes(q) || e.en.toLowerCase().includes(q)) {
        out.push({
          page: e.key, icon: e.icon, title: lang === 'bn' ? e.bn : e.en,
          sub: `${(state.data[e.key] || []).length} ${t(lang, 'records')}`,
        })
      }
    }
    for (const e of ENTITY_META) {
      for (const rec of state.data[e.key] || []) {
        const vals = Object.entries(rec)
          .filter(([k]) => k !== 'id')
          .map(([, v]) => String(v ?? ''))
        const hit = vals.find((v) => v.toLowerCase().includes(q))
        if (hit) {
          out.push({
            page: e.key, icon: e.icon,
            title: vals.find((v) => v.trim()) || hit,
            sub: `${lang === 'bn' ? e.bn : e.en} · ${hit.slice(0, 42)}`,
          })
        }
        if (out.length >= 14) break
      }
      if (out.length >= 14) break
    }
    return out.slice(0, 14)
  }, [query, quick, state.data, lang])

  useEffect(() => { setActive(0) }, [query])

  if (!open) return null

  const choose = (hit: Hit) => {
    const q = query.trim()
    if (q) {
      const next = [q, ...recent.filter((r) => r !== q)].slice(0, 5)
      setRecent(next)
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)) } catch { /* noop */ }
    }
    onClose()
    onNavigate(hit.page)
  }

  return (
    <div className="fade-in fixed inset-0 z-[90] bg-brand-950/55 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={t(lang, 'search')}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet-up mx-auto mt-0 flex max-h-[100dvh] w-full flex-col overflow-hidden bg-[#FFFDF9] shadow-2xl sm:mt-[8dvh] sm:max-h-[82dvh] sm:max-w-xl sm:rounded-[1.75rem] sm:ring-1 sm:ring-brand-900/10">
        <div className="dark-panel relative shrink-0 px-4 pb-4 pt-[max(env(safe-area-inset-top),1rem)] sm:px-5 sm:pt-5">
          <div className="pattern-dots pointer-events-none absolute inset-0 opacity-25" />
          <div className="relative flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 via-brand-500 to-brand-800 text-white shadow-lg shadow-brand-600/50">
              <Icon name="search" size={20} />
            </span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onClose()
                if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)) }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
                if (e.key === 'Enter' && hits[active]) choose(hits[active])
              }}
              type="search"
              inputMode="search"
              autoComplete="off"
              placeholder={lang === 'bn' ? 'কী খুঁজছেন? গরু, আয়, নাম…' : 'What are you looking for?'}
              aria-label={t(lang, 'search')}
              className="min-h-12 min-w-0 flex-1 rounded-2xl bg-white/12 px-4 text-base font-bold text-white placeholder:font-semibold placeholder:text-stone-300/70 ring-1 ring-white/25 backdrop-blur transition focus:bg-white/18 focus:outline-none focus:ring-2 focus:ring-honey-400"
            />
            <button onClick={onClose} aria-label={t(lang, 'cancel')}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white/20 active:scale-90">
              <Icon name="x" size={19} />
            </button>
          </div>
          {recent.length > 0 && !query && (
            <div className="relative mt-3.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-stone-300/70">
                {lang === 'bn' ? 'সাম্প্রতিক' : 'Recent'}
              </span>
              {recent.map((r) => (
                <button key={r} onClick={() => setQuery(r)}
                  className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20 active:scale-95">
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-y-auto p-2.5 pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:p-3">
          {!query && (
            <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-stone-400">
              {lang === 'bn' ? 'দ্রুত যান' : 'Quick links'}
            </p>
          )}
          {hits.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm font-semibold text-stone-500">{t(lang, 'noMatch')}</p>
          ) : (
            <ul role="listbox" aria-label={t(lang, 'search')}>
              {hits.map((h, i) => (
                <li key={`${h.page}-${h.title}-${i}`}>
                  <button
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(h)}
                    className={`flex min-h-[3.4rem] w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition active:scale-[.99] ${
                      i === active ? 'bg-gradient-to-r from-brand-50 to-amber-50 ring-1 ring-brand-100' : ''
                    }`}>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm ${
                      i === active
                        ? 'bg-gradient-to-br from-brand-500 to-brand-800 text-white'
                        : 'bg-brand-50 text-brand-700 ring-1 ring-brand-100'
                    }`}>
                      <Icon name={h.icon} size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-extrabold text-brand-950">{h.title}</span>
                      <span className="block truncate text-xs font-semibold text-stone-500">{h.sub}</span>
                    </span>
                    <Icon name="chevronRight" size={16} className={i === active ? 'text-brand-600' : 'text-stone-300'} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="hidden px-2.5 pb-1 pt-3 text-[11px] font-bold text-stone-400 sm:block">
            ↑↓ {lang === 'bn' ? 'বেছে নিন' : 'navigate'} · Enter {lang === 'bn' ? 'খুলুন' : 'open'} · Esc {t(lang, 'cancel')}
          </p>
        </div>
      </div>
    </div>
  )
}
