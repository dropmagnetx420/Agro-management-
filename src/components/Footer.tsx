import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { farmDisplayName } from '../lib/format'
import { ENTITY_META } from '../lib/entityMeta'
import Icon from './Icon'

/* Premium footer for the public home and the app panel.
   Four columns: brand + social, quick links, farm sectors/modules,
   contact. Login link hidden when logged in; no admin link ever —
   /fijir stays unlinked. */
export default function Footer({ compact = false }: { compact?: boolean }) {
  const { state, lang, isLoggedIn, authReady } = useStore()
  const s = state.settings
  const year = new Date().getFullYear()
  const bn = lang === 'bn'
  const website = /^https:\/\//i.test(s.website.trim()) ? s.website.trim() : 'https://bishwasagro.com'

  const quickLinks = [
    { href: '#/', label: t(lang, 'home'), icon: 'home' },
    { href: '#/profile', label: t(lang, 'profile'), icon: 'user' },
    ...(authReady && !isLoggedIn
      ? [{ href: '#/login', label: t(lang, 'login'), icon: 'key' }]
      : []),
    { href: '#/app', label: t(lang, 'panel'), icon: 'chart' },
    { href: '#/app/reports', label: t(lang, 'reports'), icon: 'pie' },
  ]

  const sectorKeys = ['cattle', 'poultry', 'goats', 'production', 'investors', 'distributions']
  const sectors = ENTITY_META.filter((e) => sectorKeys.includes(e.key))

  const socials = [
    { href: 'https://www.facebook.com/bishwasagro', icon: 'facebook', label: 'Facebook' },
    { href: 'https://www.youtube.com/@bishwasagro', icon: 'youtube', label: 'YouTube' },
    { href: 'https://www.instagram.com/bishwasagro', icon: 'instagram', label: 'Instagram' },
    { href: website, icon: 'globe', label: t(lang, 'website') },
  ]

  const heading = 'mb-4 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-honey-300'
  const linkCls =
    'group flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-sm font-bold text-stone-200 transition hover:bg-white/[.07] hover:text-white active:scale-[.98] sm:min-h-10'
  const linkIcon =
    'grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.08] text-honey-300 ring-1 ring-white/10 transition group-hover:bg-brand-600 group-hover:text-white'

  return (
    <footer className="dark-panel no-print relative overflow-hidden">
      <div className="h-[3px] bg-gradient-to-r from-honey-400 via-brand-600 to-brand-950" aria-hidden="true" />
      <div className="pattern-dots pointer-events-none absolute inset-0 opacity-15" />
      <div className="pointer-events-none absolute -top-28 right-[8%] h-64 w-64 rounded-full bg-brand-600/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 left-[4%] h-56 w-56 rounded-full bg-honey-500/15 blur-3xl" aria-hidden="true" />
      {/* Soft green hill strip echoing the 3D farm */}
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full opacity-40" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 58 Q 220 14 460 44 T 900 40 T 1200 52 V90 H0 Z" fill="#2f6b3a" />
        <path d="M0 74 Q 300 40 600 62 T 1200 70 V90 H0 Z" fill="#3f8a4c" />
      </svg>

      <div className={`relative mx-auto max-w-7xl px-4 sm:px-6 ${compact ? 'pb-20 pt-10 md:pb-10' : 'py-12 sm:py-14'}`}>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_.75fr_.85fr_1fr] lg:gap-8">
          {/* Brand + about + social */}
          <div>
            <a href="#/" className="flex items-center gap-3">
              <span className="grad-border grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 via-honey-400 to-honey-600 text-brand-950 shadow-lg shadow-honey-600/30">
                <Icon name="sprout" size={25} />
              </span>
              <span className="min-w-0">
                <span className="font-display block truncate text-xl font-black leading-tight text-white">
                  {farmDisplayName(s.farmName)}
                </span>
                <span className="block truncate text-xs font-bold text-honey-300">{t(lang, 'tagline')}</span>
              </span>
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-300/85">
              {s.about.trim() || t(lang, 'tagline')}
            </p>
            <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-stone-400">
              {t(lang, 'followUs')}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              {socials.map((soc) => (
                <a key={soc.label} href={soc.href} target="_blank" rel="noopener noreferrer"
                  aria-label={soc.label} title={soc.label}
                  className="grid h-11 w-11 place-items-center rounded-full bg-white/[.08] text-honey-300 ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-gradient-to-br hover:from-brand-500 hover:to-brand-800 hover:text-white active:scale-95">
                  <Icon name={soc.icon} size={18} />
                </a>
              ))}
              <a href={website} target="_blank" rel="noopener noreferrer"
                className="ml-1 inline-flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-r from-brand-500 to-brand-700 px-4 text-sm font-extrabold text-white shadow-lg shadow-brand-900/50 ring-1 ring-white/20 transition hover:shadow-xl active:scale-95">
                <Icon name="cart" size={15} /> {t(lang, 'onlineShop')}
                <Icon name="arrowUpRight" size={13} />
              </a>
            </div>
          </div>

          {/* Quick links */}
          <nav aria-label={t(lang, 'quickLinks')}>
            <h3 className={heading}>
              <span className="h-px w-5 bg-honey-400/70" aria-hidden="true" /> {t(lang, 'quickLinks')}
            </h3>
            <ul className="space-y-0.5">
              {quickLinks.map((l) => (
                <li key={l.href + l.label}>
                  <a href={l.href} className={linkCls}>
                    <span className={linkIcon}><Icon name={l.icon} size={15} /></span>
                    {l.label}
                    <Icon name="chevronRight" size={14} className="ml-auto text-stone-500 transition group-hover:translate-x-0.5 group-hover:text-honey-300" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Farm sectors / modules */}
          <nav aria-label={t(lang, 'farmSectors')}>
            <h3 className={heading}>
              <span className="h-px w-5 bg-honey-400/70" aria-hidden="true" /> {t(lang, 'farmSectors')}
            </h3>
            <ul className="space-y-0.5">
              {sectors.map((e) => (
                <li key={e.key}>
                  <a href={`#/app/${e.key}`} className={linkCls}>
                    <span className={linkIcon}><Icon name={e.icon} size={15} /></span>
                    {bn ? e.bn : e.en}
                    <Icon name="chevronRight" size={14} className="ml-auto text-stone-500 transition group-hover:translate-x-0.5 group-hover:text-honey-300" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div>
            <h3 className={heading}>
              <span className="h-px w-5 bg-honey-400/70" aria-hidden="true" /> {t(lang, 'contact')}
            </h3>
            <ul className="space-y-1 text-sm font-bold text-stone-200">
              {s.phone.trim() && (
                <li>
                  <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`} className={`${linkCls} tnum`}>
                    <span className={linkIcon}><Icon name="phone" size={15} /></span> {s.phone}
                  </a>
                </li>
              )}
              {s.email.trim() && (
                <li>
                  <a href={`mailto:${s.email.trim()}`} className={`${linkCls} break-all`}>
                    <span className={linkIcon}><Icon name="mail" size={15} /></span> {s.email}
                  </a>
                </li>
              )}
              {s.address.trim() && (
                <li className="flex min-h-11 items-center gap-2.5 px-2 sm:min-h-10">
                  <span className={linkIcon}><Icon name="mapPin" size={15} /></span> {s.address}
                </li>
              )}
              <li>
                <a href={website} target="_blank" rel="noopener noreferrer" className={`${linkCls} break-all`}>
                  <span className={linkIcon}><Icon name="globe" size={15} /></span>
                  {website.replace(/^https:\/\//i, '')}
                </a>
              </li>
              {s.established.trim() && (
                <li className="flex min-h-11 items-center gap-2.5 px-2 sm:min-h-10">
                  <span className={linkIcon}><Icon name="calendar" size={15} /></span>
                  {t(lang, 'established')} {s.established}
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-11 flex flex-col items-center gap-2.5 border-t border-white/10 pt-6 text-center text-[13px] font-semibold text-stone-400 sm:flex-row sm:justify-between sm:text-left">
          <p>
            © {year} {farmDisplayName(s.farmName)} · {t(lang, 'allRights')}
          </p>
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="live-dot h-2 w-2 rounded-full bg-honey-400" aria-hidden="true" />
            <span>{t(lang, 'tagline')}</span>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <a href={website} target="_blank" rel="noopener noreferrer"
              className="font-extrabold text-honey-300 transition hover:text-honey-200">
              bishwasagro.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
