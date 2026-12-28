import { useRef, useState, type FormEvent } from 'react'
import { t } from '../lib/i18n'
import { useStore } from '../lib/store'
import { supabaseConfigured } from '../lib/supabase'
import { download, resizeImage } from '../lib/util'
import Icon from './Icon'
import { Avatar, Modal, PageHead } from './ui'

export function Profile() {
  const { lang, session, photo, setPhoto, logout, settings, showToast } = useStore()
  const [link, setLink] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  if (!session) {
    return (
      <div className="max-w-md mx-auto text-center card p-8">
        <p className="font-bold text-stone-800 mb-4">{t(lang, 'login')}</p>
        <a href="#/login" className="btn btn-brand">{t(lang, 'investorLogin')}</a>
      </div>
    )
  }
  const onFile = async (file?: File) => {
    if (!file) return
    try { setPhoto(await resizeImage(file)); showToast(t(lang, 'saved')) } catch { showToast(t(lang, 'error')) }
  }
  return (
    <div className="max-w-lg mx-auto">
      <PageHead title={t(lang, 'profile')} />
      <section className="card overflow-hidden rise">
        <div className="h-28 bg-gradient-to-r from-orange-700 via-orange-600 to-amber-500 relative">
          <span className="absolute right-5 top-5 text-white/70"><Icon name="leaf" size={40} /></span>
        </div>
        <div className="px-6 pb-6 -mt-12 relative">
          <Avatar photo={photo} name={session.name} size={96} />
          <h2 className="text-2xl font-bold text-stone-900 mt-3">{session.name}</h2>
          <p className="text-stone-500 font-medium">{session.email}</p>
          <p className="mt-2 flex gap-2 flex-wrap">
            <span className="chip bg-orange-50 text-orange-800">{session.role === 'admin' ? t(lang, 'admin') : t(lang, 'investor')}</span>
            <span className="chip bg-stone-100 text-stone-600">{settings.farmName || t(lang, 'farmName')}</span>
            <span className="chip bg-stone-100 text-stone-600">{supabaseConfigured ? t(lang, 'liveDb') : t(lang, 'savedDevice')}</span>
          </p>
          <div className="mt-6 pt-5 border-t border-[#F3EBDD]">
            <h3 className="font-bold text-stone-800 mb-3">{t(lang, 'changePhoto')}</h3>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label={t(lang, 'uploadPhoto')}
              onChange={(e) => onFile(e.target.files?.[0])} />
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              <Icon name="camera" size={18} />{t(lang, 'uploadPhoto')}
            </button>
            <form className="flex gap-2 mt-3" onSubmit={(e: FormEvent) => {
              e.preventDefault()
              if (/^https:\/\//.test(link.trim())) { setPhoto(link.trim()); setLink(''); showToast(t(lang, 'saved')) }
              else showToast(t(lang, 'error'))
            }}>
              <input className="input flex-1" placeholder={t(lang, 'photoLink')} value={link} onChange={(e) => setLink(e.target.value)} aria-label={t(lang, 'photoLink')} />
              <button className="btn btn-brand">{t(lang, 'save')}</button>
            </form>
          </div>
          <button className="btn btn-danger w-full mt-6" onClick={() => { logout(); location.hash = '#/' }}>
            {t(lang, 'logout')}
          </button>
        </div>
      </section>
    </div>
  )
}

export function SettingsPage() {
  const { lang, setLang, settings, saveSettings, canEdit, exportBackup, importBackup, resetAll, showToast } = useStore()
  const [form, setForm] = useState({ ...settings })
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (saveSettings({ ...form, profitShare: Math.min(100, Math.max(0, Number(form.profitShare) || 0)), setupDone: true }))
      showToast(t(lang, 'saved'))
  }
  const onImport = async (file?: File) => {
    if (!file) return
    try {
      const raw = JSON.parse(await file.text())
      showToast(importBackup(raw) ? t(lang, 'imported') : t(lang, 'invalidFile'))
    } catch { showToast(t(lang, 'invalidFile')) }
  }
  const field = (key: keyof typeof form, label: string, type = 'text') => (
    <div>
      <label className="label" htmlFor={`s-${key}`}>{label}</label>
      <input id={`s-${key}`} className="input" type={type} disabled={!canEdit}
        value={String(form[key] ?? '')}
        onChange={(e) => setForm({ ...form, [key]: type === 'number' ? Number(e.target.value) : e.target.value })} />
    </div>
  )
  return (
    <div className="max-w-2xl mx-auto">
      <PageHead title={t(lang, 'settings')} sub={supabaseConfigured ? t(lang, 'liveDb') : t(lang, 'supabasePending')} />
      <form onSubmit={submit} className="card p-5 sm:p-6 grid sm:grid-cols-2 gap-4 rise">
        {field('farmName', t(lang, 'farmNameLabel'))}
        {field('ownerName', t(lang, 'ownerName'))}
        {field('phone', t(lang, 'phone'), 'tel')}
        {field('address', t(lang, 'address'))}
        {field('profitShare', t(lang, 'profitShare'), 'number')}
        <div>
          <span className="label">{t(lang, 'language')}</span>
          <div className="flex rounded-full border border-[#E7DCCB] overflow-hidden w-fit" role="group" aria-label={t(lang, 'language')}>
            {(['bn', 'en'] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}
                className={`px-5 min-h-11 font-bold transition-colors ${lang === l ? 'bg-orange-700 text-white' : 'bg-white text-stone-500'}`}>
                {l === 'bn' ? 'বাংলা' : 'English'}
              </button>
            ))}
          </div>
        </div>
        {canEdit && <button className="btn btn-brand sm:col-span-2 justify-self-start"><Icon name="check" size={18} />{t(lang, 'save')}</button>}
        <p className="sm:col-span-2 text-[13px] text-stone-400 font-medium">{t(lang, 'approvedNote')}</p>
      </form>

      <section className="card p-5 sm:p-6 mt-3">
        <h2 className="font-bold text-stone-900 mb-3">{t(lang, 'dataMgmt')}</h2>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <>
              <button className="btn btn-ghost" onClick={() => download('biswas-agro-backup.json', exportBackup(), 'application/json')}>
                <Icon name="download" size={17} />{t(lang, 'backup')}
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label={t(lang, 'restore')}
                onChange={(e) => onImport(e.target.files?.[0])} />
              <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
                <Icon name="upload" size={17} />{t(lang, 'restore')}
              </button>
            </>
          )}
          <a href="#/reports" className="btn btn-ghost"><Icon name="print" size={17} />{t(lang, 'print')}</a>
        </div>
      </section>

      {canEdit && (
        <section className="card p-5 sm:p-6 mt-3 !border-red-200">
          <h2 className="font-bold text-red-700 mb-3">{t(lang, 'dangerZone')}</h2>
          <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>
            <Icon name="trash" size={17} />{t(lang, 'resetAll')}
          </button>
        </section>
      )}
      {confirmReset && (
        <Modal title={t(lang, 'resetAll')} onClose={() => setConfirmReset(false)}>
          <p className="text-stone-600 mb-5">{t(lang, 'resetConfirm')}</p>
          <div className="flex gap-2 justify-end">
            <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>{t(lang, 'cancel')}</button>
            <button className="btn !bg-red-600 text-white" onClick={() => {
              if (resetAll()) showToast(t(lang, 'deleted'))
              setConfirmReset(false)
            }}>{t(lang, 'del')}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
