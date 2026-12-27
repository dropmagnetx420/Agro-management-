import { useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { downloadJSON, todayISO } from '../lib/format'
import { pullAll, pushAll, supabaseConfigured } from '../lib/supabase'
import type { AppState, Lang } from '../lib/types'
import Icon from './Icon'

export default function Settings() {
  const { state, lang, updateSettings, replaceAll, resetDemo } = useStore()
  const s = state.settings
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const flash = (m: string) => { setMsg(m); window.setTimeout(() => setMsg(''), 4500) }

  const importFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as AppState
      if (!parsed || typeof parsed !== 'object' || !parsed.data || !parsed.settings) throw new Error('bad')
      replaceAll(parsed)
      flash(t(lang, 'importDone'))
    } catch {
      flash(t(lang, 'importFail'))
    }
  }

  const sync = async (dir: 'push' | 'pull') => {
    setBusy(true)
    try {
      if (dir === 'push') {
        await pushAll(state.data)
      } else {
        const remote = await pullAll()
        replaceAll({ ...state, data: { ...state.data, ...remote } })
      }
      flash(t(lang, 'syncOk'))
    } catch (err) {
      console.error(err)
      flash(t(lang, 'syncFail'))
    } finally {
      setBusy(false)
    }
  }

  const field = (label: string, key: 'farmName' | 'owner' | 'phone' | 'address') => (
    <div>
      <label className="label" htmlFor={`set-${key}`}>{label}</label>
      <input id={`set-${key}`} className="input" value={s[key]}
        onChange={(e) => updateSettings({ [key]: e.target.value })} />
    </div>
  )

  return (
    <div className="space-y-5">
      <header className="rise">
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-forest-900 sm:text-3xl">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-800 text-harvest-400">
            <Icon name="settings" size={22} />
          </span>
          {t(lang, 'settings')}
        </h1>
      </header>

      {msg && (
        <p className="rise rounded-2xl bg-forest-800 px-4 py-3 text-sm font-bold text-white" role="status">{msg}</p>
      )}

      <section className="card rise p-5 sm:p-6">
        <h2 className="mb-4 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'farmName')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field(t(lang, 'farmName'), 'farmName')}
          {field(t(lang, 'owner'), 'owner')}
          {field(t(lang, 'phone'), 'phone')}
          {field(t(lang, 'address'), 'address')}
          <div>
            <label className="label" htmlFor="set-lang">{t(lang, 'language')}</label>
            <select id="set-lang" className="input" value={s.lang}
              onChange={(e) => updateSettings({ lang: e.target.value as Lang })}>
              <option value="bn">বাংলা</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-stone-700">
              <input type="checkbox" className="h-5 w-5 accent-emerald-700" checked={s.bnNumerals}
                onChange={(e) => updateSettings({ bnNumerals: e.target.checked })} />
              {t(lang, 'bnNumerals')}
            </label>
          </div>
        </div>
      </section>

      <section className="card rise rise-1 p-5 sm:p-6">
        <h2 className="mb-2 flex items-center gap-2 text-base font-extrabold text-forest-900 sm:text-lg">
          <Icon name="database" size={19} className="text-forest-700" /> {t(lang, 'supabaseStatus')}
        </h2>
        <p className="mb-4 max-w-2xl text-sm leading-relaxed text-stone-500">
          {supabaseConfigured ? t(lang, 'configured') : t(lang, 'notConfigured')}
        </p>
        <span className={`mb-4 inline-block rounded-full px-3 py-1 text-xs font-extrabold ${supabaseConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
          {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'demoMode')}
        </span>
        {supabaseConfigured && (
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" disabled={busy} onClick={() => sync('push')}>
              <Icon name="upload" size={16} /> {busy ? t(lang, 'syncing') : t(lang, 'syncPush')}
            </button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => sync('pull')}>
              <Icon name="download" size={16} /> {busy ? t(lang, 'syncing') : t(lang, 'syncPull')}
            </button>
          </div>
        )}
      </section>

      <section className="card rise rise-2 p-5 sm:p-6">
        <h2 className="mb-4 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'backup')}</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={() => downloadJSON(`biswas-agro-backup-${todayISO()}.json`, state)}>
            <Icon name="download" size={16} /> {t(lang, 'exportJson')}
          </button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={16} /> {t(lang, 'importJson')}
          </button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden"
            aria-label={t(lang, 'importJson')}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = '' }} />
          <button className="btn btn-danger"
            onClick={() => { if (window.confirm(t(lang, 'resetConfirm'))) { resetDemo(); flash(lang === 'bn' ? 'ডেমো ডেটা ফিরিয়ে আনা হয়েছে।' : 'Demo data restored.') } }}>
            <Icon name="refresh" size={16} /> {t(lang, 'resetDemo')}
          </button>
        </div>
      </section>
    </div>
  )
}
