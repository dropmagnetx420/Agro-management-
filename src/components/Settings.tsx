import { useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { downloadJSON, todayISO } from '../lib/format'
import { publishPublicStats, pullAll, pushAll, supabaseConfigured } from '../lib/supabase'
import { publicStats } from '../lib/calc'
import type { AppState, Lang } from '../lib/types'
import Icon from './Icon'
import { PageHeader, useToast } from './ui'

export default function Settings() {
  const { state, lang, canEdit, updateSettings, replaceAll, eraseAll } = useStore()
  const s = state.settings
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const flash = (m: string) => { setMsg(m); toast(m); window.setTimeout(() => setMsg(''), 4500) }

  const importFile = async (file: File) => {
    if (!canEdit) return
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
    if (!canEdit) return
    setBusy(true)
    try {
      if (dir === 'push') {
        await pushAll(state.data)
        await publishPublicStats(publicStats(state.data, todayISO(), state.settings))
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

  const field = (label: string, key: 'farmName' | 'owner' | 'phone' | 'address' | 'email' | 'established' | 'website') => (
    <div>
      <label className="label" htmlFor={`set-${key}`}>{label}</label>
      <input id={`set-${key}`} className="input" value={s[key]} disabled={!canEdit}
        onChange={(e) => updateSettings({ [key]: e.target.value })} />
    </div>
  )

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader icon="settings" title={t(lang, 'settings')} sub={`${s.farmName} · ${s.address}`}>
        {!canEdit && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-950 px-3.5 py-2 text-xs font-extrabold text-honey-300">
            <Icon name="eye" size={14} /> {t(lang, 'viewOnly')}
          </span>
        )}
      </PageHeader>

      {!canEdit && (
        <p className="rise flex items-center gap-2.5 rounded-2xl bg-brand-50 px-4 py-3.5 text-sm font-bold text-brand-900 ring-1 ring-brand-100" role="status">
          <Icon name="lock" size={17} className="shrink-0 text-honey-700" /> {t(lang, 'viewOnlyNote')}
        </p>
      )}

      {msg && (
        <p className="rise grad-border flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-brand-800 to-brand-950 px-4 py-3.5 text-sm font-bold text-white shadow-lg" role="status">{msg}</p>
      )}

      <section className="card rise p-5 sm:p-7">
        <h2 className="font-display mb-5 text-lg font-black tracking-tight text-brand-950 sm:text-xl">{t(lang, 'farmName')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field(t(lang, 'farmName'), 'farmName')}
          {field(t(lang, 'owner'), 'owner')}
          {field(t(lang, 'phone'), 'phone')}
          {field(t(lang, 'email'), 'email')}
          {field(t(lang, 'address'), 'address')}
          {field(t(lang, 'established'), 'established')}
          {field(t(lang, 'website'), 'website')}
          <div className="sm:col-span-2">
            <label className="label" htmlFor="set-about">{t(lang, 'aboutFarm')}</label>
            <textarea id="set-about" className="input" rows={3} value={s.about} disabled={!canEdit}
              onChange={(e) => updateSettings({ about: e.target.value })} />
            <p className="mt-1.5 text-xs font-semibold text-stone-400">{t(lang, 'profileViewNote')}</p>
          </div>
          <div>
            <label className="label" htmlFor="set-lang">{t(lang, 'language')}</label>
            <select id="set-lang" className="input" value={s.lang} disabled={!canEdit}
              onChange={(e) => updateSettings({ lang: e.target.value as Lang })}>
              <option value="bn">বাংলা</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="flex items-end pb-1">
            <button type="button" role="switch" aria-checked={s.bnNumerals} disabled={!canEdit}
              onClick={() => updateSettings({ bnNumerals: !s.bnNumerals })}
              className="flex min-h-11 items-center gap-3 text-sm font-bold text-stone-700">
              <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ${s.bnNumerals ? 'bg-gradient-to-r from-brand-600 to-brand-800' : 'bg-stone-300'}`}>
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${s.bnNumerals ? 'left-6' : 'left-1'}`} />
              </span>
              {t(lang, 'bnNumerals')}
            </button>
          </div>
        </div>
      </section>

      <section className="card rise rise-1 p-5 sm:p-7">
        <h2 className="font-display mb-2 flex items-center gap-2.5 text-lg font-black tracking-tight text-brand-950 sm:text-xl">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-900 text-honey-400 shadow-md"><Icon name="database" size={17} /></span> {t(lang, 'supabaseStatus')}
        </h2>
        <p className="mb-4 max-w-2xl text-sm leading-relaxed text-stone-500">
          {supabaseConfigured ? t(lang, 'configured') : t(lang, 'notConfigured')}
        </p>
        <span className={`mb-4 inline-block rounded-full px-3 py-1 text-xs font-extrabold ${supabaseConfigured ? 'bg-success/10 text-success' : 'bg-amber-100 text-amber-800'}`}>
          {supabaseConfigured ? t(lang, 'supabaseOn') : t(lang, 'localMode')}
        </span>
        {supabaseConfigured && canEdit && (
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

      <section className="card rise rise-2 p-5 sm:p-7">
        <h2 className="font-display mb-5 text-lg font-black tracking-tight text-brand-950 sm:text-xl">{t(lang, 'backup')}</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={() => downloadJSON(`biswas-agro-backup-${todayISO()}.json`, state)}>
            <Icon name="download" size={16} /> {t(lang, 'exportJson')}
          </button>
          {canEdit && (
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              <Icon name="upload" size={16} /> {t(lang, 'importJson')}
            </button>
          )}
          <input ref={fileRef} type="file" accept="application/json" className="hidden"
            aria-label={t(lang, 'importJson')}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = '' }} />
        </div>
      </section>

      {canEdit && (
        <section className="card rise rise-3 border-[#F0C9BC] p-5 sm:p-7">
          <h2 className="font-display mb-2 flex items-center gap-2.5 text-lg font-black tracking-tight text-[#C0392B] sm:text-xl">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FDF0EC] text-[#C0392B] ring-1 ring-[#F0C9BC]"><Icon name="trash" size={17} /></span>
            {t(lang, 'dangerZone')}
          </h2>
          <p className="mb-4 max-w-2xl text-sm leading-relaxed text-stone-500">{t(lang, 'dangerNote')}</p>
          <button className="btn btn-danger"
            onClick={() => {
              if (!window.confirm(t(lang, 'eraseConfirm'))) return
              if (!window.confirm(t(lang, 'eraseAll') + '?')) return
              eraseAll(); flash(t(lang, 'eraseDone'))
            }}>
            <Icon name="trash" size={16} /> {t(lang, 'eraseAll')}
          </button>
        </section>
      )}
    </div>
  )
}
