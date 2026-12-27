import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { useBackLayer } from '../lib/backStack'
import { t } from '../lib/i18n'
import type { Settings } from '../lib/types'
import Icon from './Icon'
import { Avatar, useToast } from './ui'
import { farmDisplayName, ownerDisplayName } from '../lib/format'

/* Header profile (top-right): everyone can VIEW the farm profile;
   only the owner/admin can change it (store-level guard in
   updateSettings backs this up). Profile lives in settings, so it is
   included in the JSON backup and published with public stats. */
export default function ProfileMenu({ dark = false }: { dark?: boolean }) {
  const { state, lang, role, canEdit, user, updateSettings, logout } = useStore()
  const s = state.settings
  const toast = useToast()
  const [open, setOpen] = useState(false)
  useBackLayer(open, () => setOpen(false))
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Settings>(s)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const roleLabel = canEdit
    ? t(lang, 'ownerAdmin')
    : role === 'investor' ? t(lang, 'investorPanel') : t(lang, 'publicViewer')

  const rows: { icon: string; label: string; value: string }[] = [
    { icon: 'user', label: t(lang, 'owner'), value: ownerDisplayName(s.owner) },
    { icon: 'phone', label: t(lang, 'phone'), value: s.phone },
    { icon: 'mail', label: t(lang, 'email'), value: s.email },
    { icon: 'mapPin', label: t(lang, 'address'), value: s.address },
    { icon: 'calendar', label: t(lang, 'established'), value: s.established },
    { icon: 'globe', label: t(lang, 'website'), value: s.website },
  ].filter((r) => r.value.trim())

  const field = (label: string, key: keyof Settings, type = 'text') => (
    <div>
      <label className="label" htmlFor={`profile-${key}`}>{label}</label>
      <input id={`profile-${key}`} className="input" type={type} value={String(draft[key] ?? '')}
        onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))} />
    </div>
  )

  return (
    <div className="relative" ref={boxRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog" aria-expanded={open}
        aria-label={t(lang, 'profile')}
        className={`flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-3 shadow-sm ring-1 transition active:scale-95 ${
          dark
            ? 'bg-white/10 text-white ring-white/20 hover:bg-white/20'
            : 'bg-white/85 text-brand-950 ring-brand-900/10 hover:bg-white'
        }`}
      >
        <Avatar name={farmDisplayName(s.farmName)} size={34} />
        <span className="max-w-[5.2rem] truncate text-[13px] font-extrabold min-[420px]:max-w-32">
          {ownerDisplayName(s.owner)}
        </span>
        <Icon name="chevronDown" size={15} className={`hidden min-[420px]:block ${dark ? 'text-stone-300' : 'text-stone-400'}`} />
      </button>

      {open && (
        <div role="dialog" aria-label={t(lang, 'farmProfile')}
          className="card sheet-up fixed inset-x-3 top-[4.25rem] z-[60] max-h-[calc(100dvh-5.5rem)] overflow-hidden sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[21rem] sm:max-w-[92vw]">
          <div className="dark-panel relative px-5 pb-5 pt-6">
            <div className="pattern-dots pointer-events-none absolute inset-0 opacity-25" />
            <div className="relative flex items-center gap-3.5">
              <Avatar name={farmDisplayName(s.farmName)} size={54} />
              <div className="min-w-0">
                <p className="font-display truncate text-lg font-black leading-tight text-white">{farmDisplayName(s.farmName)}</p>
                <p className="truncate text-xs font-bold text-honey-300">{ownerDisplayName(s.owner)} · {t(lang, 'tagline')}</p>
                <span className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                  canEdit ? 'bg-honey-500/25 text-honey-300 ring-1 ring-honey-500/50' : 'bg-white/10 text-stone-100 ring-1 ring-white/25'
                }`}>
                  <Icon name={canEdit ? 'shield' : 'eye'} size={11} /> {roleLabel}
                </span>
              </div>
            </div>
            {user && (
              <p className="relative mt-3 truncate rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-stone-100">
                {t(lang, 'loggedInAs')}: {user.email || user.phone || user.name}
              </p>
            )}
          </div>

          <div className="max-h-[calc(100dvh-16rem)] overflow-y-auto px-5 py-4 pb-[max(env(safe-area-inset-bottom),1rem)] sm:max-h-[55dvh]">
            {!editing ? (
              <>
                {s.about.trim() && (
                  <div className="mb-4">
                    <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-honey-700">{t(lang, 'aboutFarm')}</p>
                    <p className="text-sm leading-relaxed text-stone-600">{s.about}</p>
                  </div>
                )}
                <dl className="space-y-2.5">
                  {rows.map((r) => (
                    <div key={r.label} className="flex items-start gap-3 text-sm">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                        <Icon name={r.icon} size={15} />
                      </span>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-bold uppercase tracking-wide text-stone-400">{r.label}</dt>
                        <dd className="break-words font-bold text-brand-950">{r.value}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  {canEdit && (
                    <button className="btn btn-primary flex-1"
                      onClick={() => { setDraft(s); setEditing(true) }}>
                      <Icon name="edit" size={15} /> {t(lang, 'editProfile')}
                    </button>
                  )}
                  {(role || user) && (
                    <button className="btn btn-ghost flex-1"
                      onClick={() => { setOpen(false); void logout().then(() => { window.location.hash = '#/' }) }}>
                      <Icon name="logout" size={15} /> {t(lang, 'logout')}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!canEdit) return
                  updateSettings({
                    farmName: draft.farmName, owner: draft.owner, phone: draft.phone,
                    email: draft.email, address: draft.address, about: draft.about,
                    established: draft.established, website: draft.website,
                  })
                  setEditing(false)
                  toast(t(lang, 'savedMsg'))
                }}
                className="space-y-3.5"
              >
                {field(t(lang, 'farmName'), 'farmName')}
                {field(t(lang, 'owner'), 'owner')}
                {field(t(lang, 'phone'), 'phone', 'tel')}
                {field(t(lang, 'email'), 'email', 'email')}
                {field(t(lang, 'address'), 'address')}
                {field(t(lang, 'established'), 'established')}
                {field(t(lang, 'website'), 'website', 'url')}
                <div>
                  <label className="label" htmlFor="profile-about">{t(lang, 'aboutFarm')}</label>
                  <textarea id="profile-about" className="input" rows={3} value={draft.about}
                    onChange={(e) => setDraft((d) => ({ ...d, about: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                    {t(lang, 'cancel')}
                  </button>
                  <button type="submit" className="btn btn-primary">
                    <Icon name="check" size={15} /> {t(lang, 'save')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
