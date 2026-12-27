import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { publicStats } from '../lib/calc'
import { farmDisplayName, num, ownerDisplayName, todayISO } from '../lib/format'
import { fetchPublicStats, supabaseConfigured } from '../lib/supabase'
import type { PublicStats, Settings } from '../lib/types'
import Icon from './Icon'
import Footer from './Footer'
import { LangSwitch } from './LangSwitch'
import { SearchTrigger } from './SearchTrigger'
import ProfileButton from './ProfileButton'
import { BackButton, CountUp, useToast } from './ui'
import ProfileAvatar from './ProfileAvatar'
import { fileToAvatarDataUrl, isSafeAvatarUrl } from '../lib/avatar'
import { Suspense, lazy } from 'react'
const SearchPalette = lazy(() => import('./SearchPalette'))

/* Dedicated farm profile page (#/profile). Everyone can view it;
   only the owner/admin can edit (store guard backs this up). */
export default function ProfilePage() {
  const { state, lang, canEdit, user, updateSettings, logout, isLoggedIn, authReady, myAvatar, setMyAvatar } = useStore()
  const s = state.settings
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Settings>(s)
  const [remote, setRemote] = useState<PublicStats | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null)
  const [photoLink, setPhotoLink] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const pickPhoto = async (file?: File) => {
    if (!file) return
    try {
      setPendingPhoto(await fileToAvatarDataUrl(file))
      setPhotoLink('')
    } catch (err) {
      toast(t(lang, err instanceof Error && err.message === 'too-large' ? 'photoTooLarge' : 'photoInvalid'))
    }
  }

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

  const local = useMemo(() => publicStats(state.data, todayISO(), s), [state.data, s])
  const stats = remote ?? local
  /* Local settings win for the owner editing on this device; remote
     profile fills gaps for public visitors on other devices. */
  const profile: Settings = { ...s, ...(remote?.profile || {}), ...(canEdit ? s : {}) }
  const bnNum = s.bnNumerals
  const loggedIn = isLoggedIn

  const statCards = [
    { icon: 'cow', label: t(lang, 'cattleCount'), value: stats.cattle, tile: 'from-brand-500 to-brand-900' },
    { icon: 'egg', label: t(lang, 'poultryCount'), value: stats.chickens, tile: 'from-honey-400 to-honey-700' },
    { icon: 'goat', label: t(lang, 'goatCount'), value: stats.goats, tile: 'from-clay-400 to-brand-700' },
    { icon: 'users', label: t(lang, 'investors'), value: stats.investors, tile: 'from-brand-600 to-brand-950' },
  ]

  const info: { icon: string; label: string; value: string; href?: string }[] = [
    { icon: 'user', label: t(lang, 'owner'), value: ownerDisplayName(profile.owner) },
    { icon: 'phone', label: t(lang, 'phone'), value: profile.phone, href: profile.phone ? `tel:${profile.phone.replace(/[^+\d]/g, '')}` : undefined },
    { icon: 'mail', label: t(lang, 'email'), value: profile.email, href: profile.email ? `mailto:${profile.email}` : undefined },
    { icon: 'mapPin', label: t(lang, 'address'), value: profile.address },
    { icon: 'calendar', label: t(lang, 'established'), value: profile.established },
    {
      icon: 'globe', label: t(lang, 'website'), value: profile.website,
      href: /^https:\/\//i.test(profile.website) ? profile.website : undefined,
    },
  ].filter((r) => r.value.trim())

  const field = (label: string, key: keyof Settings, type = 'text', placeholder = '') => (
    <div>
      <label className="label" htmlFor={`pf-${key}`}>{label}</label>
      <input id={`pf-${key}`} className="input" type={type} placeholder={placeholder}
        value={String(draft[key] ?? '')}
        onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))} />
    </div>
  )

  return (
    <div className="min-h-dvh">
      {/* Header — same professional bar as home */}
      <header className="no-print sticky top-0 z-40 bg-cream/90 shadow-[0_12px_32px_-20px_rgba(154,52,18,.45)] backdrop-blur-xl">
        <div className="h-[3px] bg-gradient-to-r from-honey-400 via-brand-600 to-brand-950" aria-hidden="true" />
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-2 gap-y-2 border-b border-brand-900/[.07] px-3 py-2 sm:gap-3 sm:px-6 lg:h-16 lg:flex-nowrap lg:py-0">
          <a href="#/" className="flex min-w-0 items-center gap-2.5" aria-label={t(lang, 'home')}>
            <span className="grad-border grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 via-honey-400 to-honey-600 text-brand-950 shadow-lg shadow-honey-600/30">
              <Icon name="sprout" size={24} />
            </span>
            <span className="min-w-0">
              <span className="font-display block max-w-[7.5rem] truncate text-[1.05rem] font-black leading-tight text-brand-950 min-[420px]:max-w-none min-[420px]:text-lg">{farmDisplayName(profile.farmName)}</span>
              <span className="hidden truncate text-[11px] font-bold text-stone-500 min-[420px]:block">{t(lang, 'tagline')}</span>
            </span>
          </a>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SearchTrigger onOpen={() => setPaletteOpen(true)} />
            <LangSwitch />
            {authReady && (loggedIn ? (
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

      <main className="page-in mx-auto max-w-6xl px-3.5 pb-16 pt-4 min-[400px]:px-4 sm:px-6 sm:pt-7">
        {/* Back lives inside the page, next to its title */}
        <div className="mb-4 flex items-center gap-2">
          <BackButton fallback="#/" />
          <div>
            <h1 className="font-display text-2xl font-black leading-tight tracking-tight text-brand-950 sm:text-3xl">{t(lang, 'farmProfile')}</h1>
            <p className="text-sm font-medium text-stone-500">{t(lang, 'tagline')}</p>
          </div>
          {canEdit && !editing && (
            <button className="btn btn-primary ml-auto shrink-0" onClick={() => { setDraft(s); setEditing(true) }}>
              <Icon name="edit" size={15} /> <span className="hidden min-[420px]:inline">{t(lang, 'editProfile')}</span>
            </button>
          )}
        </div>

        {/* Cover banner */}
        <section className="dark-panel relative overflow-hidden rounded-[2rem] shadow-2xl shadow-brand-950/30">
          <div className="pattern-dots pointer-events-none absolute inset-0 opacity-25" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-honey-500/25 blur-3xl" aria-hidden="true" />
          {/* Static farm strip along the bottom of the cover */}
          <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full sm:h-24" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 78 Q 200 30 420 62 T 840 58 T 1200 70 V120 H0 Z" fill="#2f6b3a" opacity="0.85" />
            <path d="M0 96 Q 260 58 520 84 T 1200 92 V120 H0 Z" fill="#3f8a4c" opacity="0.9" />
            <circle cx="1060" cy="34" r="22" fill="#F59E0B" opacity="0.9" />
          </svg>
          <div className="relative px-5 pb-24 pt-8 sm:px-8 sm:pb-28 sm:pt-10">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold text-honey-300 ring-1 ring-white/20">
              <span className="live-dot h-2 w-2 rounded-full bg-honey-400" /> {t(lang, 'liveStats')}
            </p>
            <h2 className="font-display mt-4 text-3xl font-black leading-tight tracking-tight text-white min-[400px]:text-4xl sm:text-5xl">
              {farmDisplayName(profile.farmName)}
            </h2>
            <p className="text-gradient-brand font-display mt-1 text-lg font-black sm:text-2xl">{t(lang, 'tagline')}</p>
          </div>
        </section>

        {/* Identity card overlapping the cover */}
        <section className="card relative z-10 mx-2 -mt-16 p-5 sm:mx-6 sm:-mt-20 sm:p-7">
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <span className="rounded-full ring-4 ring-white shadow-xl">
              <ProfileAvatar photo={profile.photo} size={92} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display truncate text-2xl font-black leading-tight text-brand-950 sm:text-3xl">{farmDisplayName(profile.farmName)}</h3>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-stone-500">
                <span className="inline-flex items-center gap-1"><Icon name="user" size={14} className="text-brand-600" /> {ownerDisplayName(profile.owner)}</span>
                {profile.address.trim() && (
                  <span className="inline-flex items-center gap-1"><Icon name="mapPin" size={14} className="text-brand-600" /> {profile.address}</span>
                )}
                {profile.established.trim() && (
                  <span className="inline-flex items-center gap-1"><Icon name="calendar" size={14} className="text-brand-600" /> {t(lang, 'established')} {profile.established}</span>
                )}
              </p>
              {user && (
                <p className="mt-1.5 truncate text-xs font-bold text-stone-400">
                  {t(lang, 'loggedInAs')}: {user.email || user.phone || user.name}
                </p>
              )}
            </div>
            <div className="flex w-full flex-wrap gap-2 min-[560px]:w-auto">
              {profile.phone.trim() && (
                <a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`} className="btn btn-primary flex-1 min-[560px]:flex-none">
                  <Icon name="phone" size={15} /> {t(lang, 'callNow')}
                </a>
              )}
              {/^https:\/\//i.test(profile.website) && (
                <a href={profile.website} target="_blank" rel="noreferrer" className="btn btn-ghost flex-1 min-[560px]:flex-none">
                  <Icon name="globe" size={15} /> {t(lang, 'website')}
                </a>
              )}
              {loggedIn ? (
                <>
                  <a href="#/app" className="btn btn-ghost flex-1 min-[560px]:flex-none">
                    <Icon name="chart" size={15} /> {t(lang, 'panel')}
                  </a>
                  <button className="btn btn-ghost flex-1 min-[560px]:flex-none"
                    onClick={() => void logout().then(() => { window.location.hash = '#/' })}>
                    <Icon name="logout" size={15} /> {t(lang, 'logout')}
                  </button>
                </>
              ) : authReady ? (
                <a href="#/login" className="btn btn-ghost flex-1 min-[560px]:flex-none">
                  <Icon name="user" size={15} /> {t(lang, 'login')}
                </a>
              ) : null}
            </div>
          </div>
          {profile.about.trim() && (
            <p className="mt-5 border-t border-brand-900/[.07] pt-4 text-[15px] leading-relaxed text-stone-600">{profile.about}</p>
          )}
        </section>

        {editing && canEdit ? (
          <form
            className="card rise mx-2 mt-5 p-5 sm:mx-6 sm:p-7"
            onSubmit={(e) => {
              e.preventDefault()
              if (!canEdit) return
              updateSettings({
                farmName: draft.farmName, owner: draft.owner, phone: draft.phone,
                email: draft.email, address: draft.address, about: draft.about,
                established: draft.established, website: draft.website, photo: draft.photo,
              })
              setEditing(false)
              toast(t(lang, 'savedMsg'))
            }}
          >
            <h3 className="font-display mb-4 flex items-center gap-2 text-xl font-black text-brand-950">
              <Icon name="edit" size={20} className="text-brand-600" /> {t(lang, 'editProfile')}
            </h3>
            <div className="mb-4 flex items-center gap-4">
              <ProfileAvatar photo={draft.photo} size={64} />
              <p className="text-sm font-medium text-stone-500">{t(lang, 'profilePhoto')}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {field(t(lang, 'farmName'), 'farmName')}
              {field(t(lang, 'owner'), 'owner')}
              {field(t(lang, 'phone'), 'phone', 'tel')}
              {field(t(lang, 'email'), 'email', 'email')}
              {field(t(lang, 'address'), 'address')}
              {field(t(lang, 'established'), 'established')}
              {field(t(lang, 'website'), 'website', 'url', 'https://bishwasagro.com')}
              {field(t(lang, 'profilePhoto'), 'photo', 'url', 'https://…')}
            </div>
            <div className="mt-4">
              <label className="label" htmlFor="pf-about">{t(lang, 'aboutFarm')}</label>
              <textarea id="pf-about" className="input" rows={4} value={draft.about}
                onChange={(e) => setDraft((d) => ({ ...d, about: e.target.value }))} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button type="button" className="btn btn-ghost sm:!px-8" onClick={() => setEditing(false)}>
                {t(lang, 'cancel')}
              </button>
              <button type="submit" className="btn btn-primary sm:!px-8">
                <Icon name="check" size={15} /> {t(lang, 'save')}
              </button>
            </div>
          </form>
        ) : (
          <>

            {/* My photo — each logged-in user's OWN picture */}
            {loggedIn && (
              <section className="mx-2 mt-7 sm:mx-6" aria-label={t(lang, 'myPhoto')}>
                <h3 className="font-display mb-3.5 flex items-center gap-2 text-xl font-black text-brand-950">
                  <Icon name="camera" size={20} className="text-brand-600" /> {t(lang, 'myPhoto')}
                </h3>
                <div className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                  <button type="button" onClick={() => fileRef.current?.click()}
                    aria-label={t(lang, 'changePhoto')} title={t(lang, 'changePhoto')}
                    className="group relative mx-auto shrink-0 rounded-full transition hover:scale-[1.03] active:scale-95 sm:mx-0">
                    <ProfileAvatar photo={pendingPhoto ?? myAvatar} size={104} />
                    <span className="absolute -bottom-1 -right-1 grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-lg ring-[3px] ring-white transition group-hover:scale-110">
                      <Icon name="camera" size={17} />
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-relaxed text-stone-500">{t(lang, 'myPhotoNote')}</p>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden"
                      aria-label={t(lang, 'uploadPhoto')}
                      onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = '' }} />
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()}>
                        <Icon name="image" size={15} /> {t(lang, 'uploadPhoto')}
                      </button>
                      {(pendingPhoto ?? myAvatar) && (
                        <button type="button" className="btn btn-ghost" onClick={() => {
                          setPendingPhoto(null); setPhotoLink(''); setMyAvatar(null); toast(t(lang, 'photoRemoved'))
                        }}>
                          <Icon name="trash" size={15} /> {t(lang, 'removePhoto')}
                        </button>
                      )}
                    </div>
                    <div className="mt-3.5 flex gap-2">
                      <input className="input min-w-0 flex-1" type="url" inputMode="url" placeholder="https://…"
                        aria-label={t(lang, 'photoLink')} value={photoLink}
                        onChange={(e) => {
                          setPhotoLink(e.target.value)
                          const v = e.target.value.trim()
                          setPendingPhoto(v && isSafeAvatarUrl(v) ? v : null)
                        }} />
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-stone-400">{t(lang, 'photoLink')}</p>
                    {pendingPhoto && pendingPhoto !== myAvatar && (
                      <div className="rise mt-4 flex gap-2.5">
                        <button type="button" className="btn btn-ghost flex-1 sm:flex-none sm:!px-7"
                          onClick={() => { setPendingPhoto(null); setPhotoLink('') }}>
                          {t(lang, 'cancel')}
                        </button>
                        <button type="button" className="btn btn-primary flex-1 sm:flex-none sm:!px-7"
                          onClick={() => {
                            setMyAvatar(pendingPhoto); setPendingPhoto(null); setPhotoLink('')
                            toast(t(lang, 'photoSaved'))
                          }}>
                          <Icon name="check" size={15} /> {t(lang, 'save')}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Farm stats */}
            <section className="mx-2 mt-7 sm:mx-6" aria-label={t(lang, 'farmAtGlance')}>
              <h3 className="font-display mb-3.5 flex items-center gap-2 text-xl font-black text-brand-950">
                <Icon name="sprout" size={20} className="text-brand-600" /> {t(lang, 'farmAtGlance')}
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {statCards.map((c) => (
                  <div key={c.label} className="card p-4 sm:p-5">
                    <span className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${c.tile}`}>
                      <Icon name={c.icon} size={21} />
                    </span>
                    <p className="font-display mt-3 text-3xl font-black leading-none text-brand-950">
                      <CountUp value={c.value} format={(v) => num(Math.round(v), lang, bnNum)} />
                    </p>
                    <p className="mt-1 text-sm font-bold text-stone-500">{c.label}</p>
                  </div>
                ))}
              </div>
              <div className="card mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm font-bold text-stone-600 sm:mt-4 sm:p-5">
                <span className="inline-flex items-center gap-2">
                  <Icon name="milk" size={17} className="text-brand-600" />
                  {t(lang, 'todayMilk')}: <span className="tnum text-brand-950">{num(stats.todayMilk, lang, bnNum)} {t(lang, 'litre')}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Icon name="egg" size={17} className="text-brand-600" />
                  {t(lang, 'todayEggs')}: <span className="tnum text-brand-950">{num(stats.todayEggs, lang, bnNum)}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Icon name="sprout" size={17} className="text-brand-600" />
                  {t(lang, 'livestockTotal')}: <span className="tnum text-brand-950">{num(stats.livestock, lang, bnNum)}</span>
                </span>
              </div>
            </section>

            {/* Contact / info */}
            <section className="mx-2 mt-7 sm:mx-6" aria-label={t(lang, 'contactInfo')}>
              <h3 className="font-display mb-3.5 flex items-center gap-2 text-xl font-black text-brand-950">
                <Icon name="phone" size={19} className="text-brand-600" /> {t(lang, 'contactInfo')}
              </h3>
              <dl className="card grid gap-x-8 gap-y-1 p-3 sm:grid-cols-2 sm:p-4">
                {info.map((r) => {
                  const inner = (
                    <>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                        <Icon name={r.icon} size={17} />
                      </span>
                      <span className="min-w-0">
                        <dt className="text-[11px] font-extrabold uppercase tracking-wide text-stone-400">{r.label}</dt>
                        <dd className="break-words font-bold text-brand-950">{r.value}</dd>
                      </span>
                    </>
                  )
                  const cls = 'flex min-h-14 items-center gap-3 rounded-2xl px-2 py-2 text-left'
                  return r.href ? (
                    <a key={r.label} href={r.href}
                      {...(r.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                      className={`${cls} transition hover:bg-brand-50 active:scale-[.99]`}>{inner}</a>
                  ) : (
                    <div key={r.label} className={cls}>{inner}</div>
                  )
                })}
              </dl>
            </section>
          </>
        )}
      </main>

      <Footer />
      {paletteOpen && (
        <Suspense fallback={null}>
          <SearchPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onNavigate={(p) => {
              setPaletteOpen(false)
              try { sessionStorage.setItem('biswas-agro-target-page', p) } catch { /* noop */ }
              window.location.hash = '#/app'
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
