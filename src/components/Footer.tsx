import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { farmDisplayName } from '../lib/format'
import { ENTITY_META } from '../lib/entityMeta'
import Icon from './Icon'

/* Compact premium footer for the public home and the app panel.
   Centered max-width container, tight rows (plain icon + label,
   no giant chevron rows), balanced columns:
   - mobile: brand block, then quick links + sectors side by side
     in a 2-column grid, then compact contact
   - tablet: brand + link columns, contact below in 2 columns
   - desktop: 4 columns (brand / quick / sectors / contact)
   Login link hidden when logged in; no admin link ever —
   /fijir stays unlinked. In the panel (compact) extra bottom
   padding keeps the mobile bottom nav off the footer content. */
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

  const heading =
    'mb-3 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-honey-300'
  const linkCls =
    'group flex min-h-10 items-center gap-2 rounded-lg px-1.5 py-1.5 text-sm font-semibold leading-snug text-stone-300 transition hover:translate-x-0.5 hover:text-white active:scale-[.98]'
  const linkIcon = 'shrink-0 text-honey-400/90 transition group-hover:text-honey-300'

  const contactItems = (
    <>
      {s.phone.trim() && (
        <li>
          <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`} className={`${linkCls} tnum`}>
            <Icon name="phone" size={15} className={linkIcon} /> {s.phone}
          </a>
        </li>
      )}
      {s.email.trim() && (
        <li>
          <a href={`mailto:${s.email.trim()}`} className={`${linkCls} break-all`}>
            <Icon name="mail" size={15} className={linkIcon} /> {s.email}
          </a>
        </li>
      )}
      {s.address.trim() && (
        <li className="flex min-h-10 items-center gap-2 px-1.5 py-1.5 text-sm font-semibold leading-snug text-stone-300">
          <Icon name="mapPin" size={15} className="shrink-0 text-honey-400/90" /> {s.address}
        </li>
      )}
      <li>
        <a href={website} target="_blank" rel="noopener noreferrer" className={`${linkCls} break-all`}>
          <Icon name="globe" size={15} className={linkIcon} />
          {website.replace(/^https:\/\//i, '')}
        </a>
      </li>
      {s.established.trim() && (
        <li className="flex min-h-10 items-center gap-2 px-1.5 py-1.5 text-sm font-semibold leading-snug text-stone-300">
          <Icon name="calendar" size={15} className="shrink-0 text-honey-400/90" />
          {t(lang, 'established')} {s.established}
        </li>
      )}
    </>
  )

  return (
    <footer className="dark-panel no-print relative overflow-hidden">
      <div className="h-[3px] bg-gradient-to-r from-honey-400 via-brand-600 to-brand-950" aria-hidden="true" />
      <div className="pattern-dots pointer-events-none absolute inset-0 opacity-10" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 right-[10%] h-52 w-52 rounded-full bg-brand-600/20 blur-3xl" aria-hidden="true" />
      {/* Soft green hill strip echoing the 3D farm */}
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-9 w-full opacity-30" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 58 Q 220 14 460 44 T 900 40 T 1200 52 V90 H0 Z" fill="#2f6b3a" />
        <path d="M0 74 Q 300 40 600 62 T 1200 70 V90 H0 Z" fill="#3f8a4c" />
      </svg>

      <div
        className={`relative mx-auto max-w-6xl px-5 pt-10 sm:px-6 ${
          compact
            ? 'pb-[calc(8.5rem+env(safe-area-inset-bottom))] lg:pb-8'
            : 'pb-8'
        }`}
      >
        <div className="grid gap-x-8 gap-y-9 md:grid-cols-2 lg:grid-cols-[1.35fr_.75fr_.85fr_1.05fr] lg:gap-x-10">
          {/* Brand + about + social */}
          <div className="min-w-0">
            <a href="#/" className="flex items-center gap-3">
              <span className="grad-border grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 via-honey-400 to-honey-600 text-brand-950 shadow-lg shadow-honey-600/30">
                <Icon name="sprout" size={23} />
              </span>
              <span className="min-w-0">
                <span className="font-display block truncate text-lg font-black leading-tight text-white">
                  {farmDisplayName(s.farmName)}
                </span>
                <span className="block truncate text-xs font-bold text-honey-300">{t(lang, 'tagline')}</span>
              </span>
            </a>
            <p className="mt-3 line-clamp-3 max-w-xs text-[13px] leading-relaxed text-stone-300/85">
              {s.about.trim() || t(lang, 'tagline')}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2" aria-label={t(lang, 'followUs')}>
              {socials.map((soc) => (
                <a key={soc.label} href={soc.href} target="_blank" rel="noopener noreferrer"
                  aria-label={soc.label} title={soc.label}
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/[.08] text-honey-300 ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-gradient-to-br hover:from-brand-500 hover:to-brand-800 hover:text-white active:scale-95">
                  <Icon name={soc.icon} size={16} />
                </a>
              ))}
              <a href={website} target="_blank" rel="noopener noreferrer"
                className="ml-0.5 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-brand-500 to-brand-700 px-3.5 text-[13px] font-extrabold text-white shadow-lg shadow-brand-900/50 ring-1 ring-white/20 transition hover:shadow-xl active:scale-95">
                <Icon name="cart" size={14} /> {t(lang, 'onlineShop')}
                <Icon name="arrowUpRight" size={12} />
              </a>
            </div>
          </div>

          {/* Quick links + sectors: side by side on mobile/tablet,
              separate columns on desktop (lg:contents) */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-9 lg:contents">
            <nav aria-label={t(lang, 'quickLinks')} className="min-w-0">
              <h3 className={heading}>
                <span className="h-px w-4 shrink-0 bg-honey-400/70" aria-hidden="true" /> {t(lang, 'quickLinks')}
              </h3>
              <ul>
                {quickLinks.map((l) => (
                  <li key={l.href + l.label}>
                    <a href={l.href} className={linkCls}>
                      <Icon name={l.icon} size={15} className={linkIcon} />
                      <span className="min-w-0">{l.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label={t(lang, 'farmSectors')} className="min-w-0">
              <h3 className={heading}>
                <span className="h-px w-4 shrink-0 bg-honey-400/70" aria-hidden="true" /> {t(lang, 'farmSectors')}
              </h3>
              <ul>
                {sectors.map((e) => (
                  <li key={e.key}>
                    <a href={`#/app/${e.key}`} className={linkCls}>
                      <Icon name={e.icon} size={15} className={linkIcon} />
                      <span className="min-w-0">{bn ? e.bn : e.en}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Contact */}
          <div className="min-w-0 md:col-span-2 lg:col-span-1">
            <h3 className={heading}>
              <span className="h-px w-4 shrink-0 bg-honey-400/70" aria-hidden="true" /> {t(lang, 'contact')}
            </h3>
            <ul className="grid gap-x-6 min-[480px]:grid-cols-2 lg:grid-cols-1">
              {contactItems}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-9 flex flex-col items-center gap-1.5 border-t border-white/10 pt-5 text-center text-xs font-semibold text-stone-400 sm:flex-row sm:justify-between sm:text-left">
          <p>
            © {year} {farmDisplayName(s.farmName)} · {t(lang, 'allRights')}
          </p>
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-honey-400" aria-hidden="true" />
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
