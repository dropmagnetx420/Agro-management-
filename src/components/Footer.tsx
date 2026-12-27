import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { farmDisplayName, ownerDisplayName } from '../lib/format'
import Icon from './Icon'

/* Professional footer for the public home and the app panel.
   Farm name/logo, tagline, quick links, contact from settings,
   copyright. No admin link — /fijir stays unlinked. */
export default function Footer({ compact = false }: { compact?: boolean }) {
  const { state, lang } = useStore()
  const s = state.settings
  const year = new Date().getFullYear()
  const bn = lang === 'bn'

  const links = [
    { href: '#/', label: t(lang, 'home'), icon: 'home' },
    { href: '#/login', label: t(lang, 'login'), icon: 'user' },
    { href: '#/app', label: bn ? 'প্যানেল' : 'Panel', icon: 'chart' },
  ]

  return (
    <footer className="dark-panel no-print relative overflow-hidden">
      <div className="pattern-dots pointer-events-none absolute inset-0 opacity-15" />
      <div className="pointer-events-none absolute -top-24 right-[10%] h-56 w-56 rounded-full bg-brand-600/25 blur-3xl" aria-hidden="true" />
      <div className={`relative mx-auto max-w-7xl px-4 sm:px-6 ${compact ? 'py-8' : 'py-12 sm:py-14'}`}>
        <div className="grid gap-9 md:grid-cols-[1.3fr_.7fr_1fr] md:gap-8">
          {/* brand */}
          <div>
            <a href="#/" className="flex items-center gap-3">
              <span className="grad-border grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 via-honey-400 to-honey-600 text-brand-950 shadow-lg shadow-honey-600/30">
                <Icon name="sprout" size={25} />
              </span>
              <span className="min-w-0">
                <span className="font-display block truncate text-xl font-black leading-tight text-white">
                  {farmDisplayName(s.farmName)}
                </span>
                <span className="block truncate text-xs font-bold text-honey-300">
                  {ownerDisplayName(s.owner)} · {t(lang, 'tagline')}
                </span>
              </span>
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-300/85">
              {s.about.trim() || t(lang, 'tagline')}
            </p>
            <a href="https://bishwasagro.com" target="_blank" rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-r from-brand-500 to-brand-700 px-5 text-sm font-extrabold text-white shadow-lg shadow-brand-900/50 ring-1 ring-white/20 transition hover:shadow-xl active:scale-95">
              <Icon name="cart" size={16} /> bishwasagro.com
              <Icon name="arrowUpRight" size={14} />
            </a>
          </div>

          {/* quick links */}
          <nav aria-label={bn ? 'দ্রুত লিংক' : 'Quick links'}>
            <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-honey-300">
              {bn ? 'দ্রুত লিংক' : 'Quick links'}
            </h3>
            <ul className="space-y-1">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href}
                    className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-sm font-bold text-stone-200 transition hover:bg-white/[.07] hover:text-white active:scale-[.98]">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.08] text-honey-300 ring-1 ring-white/10">
                      <Icon name={l.icon} size={15} />
                    </span>
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <a href="https://bishwasagro.com" target="_blank" rel="noopener noreferrer"
                  className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-sm font-bold text-stone-200 transition hover:bg-white/[.07] hover:text-white active:scale-[.98]">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.08] text-honey-300 ring-1 ring-white/10">
                    <Icon name="globe" size={15} />
                  </span>
                  {bn ? 'অনলাইন বাজার' : 'Online shop'}
                </a>
              </li>
            </ul>
          </nav>

          {/* contact */}
          <div>
            <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-honey-300">
              {t(lang, 'contact')}
            </h3>
            <ul className="space-y-2.5 text-sm font-bold text-stone-200">
              <li className="flex items-center gap-2.5">
                <Icon name="user" size={16} className="shrink-0 text-honey-400" />
                {ownerDisplayName(s.owner)}
              </li>
              {s.phone.trim() && (
                <li>
                  <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`}
                    className="tnum flex min-h-11 items-center gap-2.5 rounded-xl px-1 transition hover:text-honey-300 sm:min-h-0 sm:py-1">
                    <Icon name="phone" size={16} className="shrink-0 text-honey-400" /> {s.phone}
                  </a>
                </li>
              )}
              {s.email.trim() && (
                <li>
                  <a href={`mailto:${s.email.trim()}`}
                    className="flex min-h-11 items-center gap-2.5 break-all rounded-xl px-1 transition hover:text-honey-300 sm:min-h-0 sm:py-1">
                    <Icon name="mail" size={16} className="shrink-0 text-honey-400" /> {s.email}
                  </a>
                </li>
              )}
              <li className="flex items-start gap-2.5 px-1">
                <Icon name="mapPin" size={16} className="mt-0.5 shrink-0 text-honey-400" />
                <span>{s.address}</span>
              </li>
              <li className="flex items-center gap-2.5 px-1">
                <Icon name="sprout" size={16} className="shrink-0 text-honey-400" />
                {t(lang, 'tagline')}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-2 border-t border-white/10 pt-6 text-center text-[13px] font-semibold text-stone-400 sm:flex-row sm:justify-between sm:text-left">
          <p>
            © {year} {farmDisplayName(s.farmName)} · {bn ? 'সর্বস্বত্ব সংরক্ষিত' : 'All rights reserved'}
          </p>
          <p className="flex items-center gap-1.5">
            <span className="live-dot h-2 w-2 rounded-full bg-honey-400" aria-hidden="true" />
            {t(lang, 'tagline')} · bishwasagro.com
          </p>
        </div>
      </div>
    </footer>
  )
}
