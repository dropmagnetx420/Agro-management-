import { useState, type FormEvent } from 'react'
import { t } from '../lib/i18n'
import { useStore } from '../lib/store'
import { getSupabase, supabaseConfigured } from '../lib/supabase'
import { hashPin } from '../lib/util'
import Icon from './Icon'
import GoogleButton from './GoogleButton'
import { PageHead } from './ui'

const PIN_KEY = 'ba2_pin', FAIL_KEY = 'ba2_pin_fail'

export function AdminEntry() {
  const { lang, login, settings, showToast } = useStore()
  const hasPin = Boolean(localStorage.getItem(PIN_KEY))
  const [pin, setPin] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    if (!/^\d{4,8}$/.test(pin)) { setError(t(lang, 'pinTooShort')); return }
    const fail = JSON.parse(localStorage.getItem(FAIL_KEY) || '{"count":0,"until":0}')
    if (fail.until > Date.now()) { setError(t(lang, 'pinLocked')); return }
    setBusy(true)
    try {
      if (!hasPin) {
        const salt = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
        localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash: await hashPin(pin, salt) }))
      } else {
        const saved = JSON.parse(localStorage.getItem(PIN_KEY)!)
        const hash = await hashPin(pin, saved.salt)
        if (hash !== saved.hash) {
          const count = (fail.count || 0) + 1
          localStorage.setItem(FAIL_KEY, JSON.stringify({ count, until: count >= 5 ? Date.now() + 5 * 60000 : 0 }))
          setError(count >= 5 ? t(lang, 'pinLocked') : t(lang, 'wrongPin')); return
        }
        localStorage.removeItem(FAIL_KEY)
      }
      login({ role: 'admin', name: settings.ownerName || 'Foisal', email: 'owner@biswasagro.local', via: 'pin', approved: true })
      showToast(t(lang, 'welcome'))
      location.hash = '#/dashboard'
    } finally { setBusy(false) }
  }
  return (
    <div className="max-w-md mx-auto">
      <PageHead title={t(lang, 'adminEntry')} />
      <form onSubmit={submit} className="card p-5 sm:p-7 rise">
        <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-orange-500 to-orange-800 text-white grid place-items-center">
          <Icon name="settings" size={30} />
        </div>
        <p className="text-sm text-stone-500 text-center mt-4">{t(lang, 'pinHint')}</p>
        <div className="mt-5"><GoogleButton /></div>
        <p className="text-xs text-stone-400 text-center mt-2.5">{t(lang, 'googleSecure')}</p>
        <div className="flex items-center gap-3 my-5" aria-hidden="true">
          <span className="flex-1 h-px bg-[#EDE4D8]" /><span className="text-xs font-bold text-stone-400">{t(lang, 'orDivider')}</span><span className="flex-1 h-px bg-[#EDE4D8]" />
        </div>
        <label className="label mt-5" htmlFor="pin">{hasPin ? t(lang, 'enterPin') : t(lang, 'setPin')}</label>
        <input id="pin" className="input text-center text-2xl tracking-[.4em] font-bold" type="password" inputMode="numeric"
          autoComplete="current-password" maxLength={8} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
        {error && <p className="text-sm font-semibold text-red-600 mt-3 text-center" role="alert">{error}</p>}
        <button className="btn btn-brand w-full mt-5" disabled={busy}>{t(lang, 'continueBtn')}</button>
        {supabaseConfigured && <p className="text-xs text-stone-400 text-center mt-3">{t(lang, 'liveDb')}</p>}
      </form>
    </div>
  )
}

export function Login() {
  const { lang, login, showToast } = useStore()
  const [name, setName] = useState(''); const [email, setEmail] = useState('')
  const [password, setPassword] = useState(''); const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState(''); const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('')
    try { await fn() } catch (err: any) { setError(err?.message || t(lang, 'error')) } finally { setBusy(false) }
  }
  const emailLogin = (e: FormEvent) => {
    e.preventDefault()
    if (!supabaseConfigured) {
      if (!name.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setError(t(lang, 'required')); return }
      login({ role: 'investor', name: name.trim(), email: email.trim().toLowerCase(), via: 'local', approved: true })
      showToast(t(lang, 'welcome')); location.hash = '#/investor'; return
    }
    run(async () => {
      const sb = await getSupabase()
      let res = await sb.auth.signInWithPassword({ email, password })
      if (res.error) res = await sb.auth.signUp({ email, password, options: { data: { full_name: name } } })
      if (res.error) throw res.error
      location.hash = '#/investor'
    })
  }
  const sendOtp = () => run(async () => {
    const sb = await getSupabase()
    const { error } = await sb.auth.signInWithOtp({ phone })
    if (error) throw error
    setOtpSent(true)
  })
  const verifyOtp = () => run(async () => {
    const sb = await getSupabase()
    const { error } = await sb.auth.verifyOtp({ phone, token: otp, type: 'sms' })
    if (error) throw error
    location.hash = '#/investor'
  })

  return (
    <div className="max-w-md mx-auto">
      <PageHead title={t(lang, 'investorLogin')} />
      <div className="card p-5 sm:p-7 rise">
        <div className="w-16 h-16 mx-auto rounded-full bg-stone-900 text-orange-300 grid place-items-center">
          <Icon name="users" size={30} />
        </div>
        <div className="mt-5"><GoogleButton onNotice={setError} /></div>
        <p className="text-xs text-stone-400 text-center mt-2.5">{t(lang, 'googleSecure')}</p>
        <div className="flex items-center gap-3 my-5" aria-hidden="true">
          <span className="flex-1 h-px bg-[#EDE4D8]" /><span className="text-xs font-bold text-stone-400">{t(lang, 'orDivider')}</span><span className="flex-1 h-px bg-[#EDE4D8]" />
        </div>
        {!supabaseConfigured && <p className="text-sm text-stone-500 text-center">{t(lang, 'localInvestorHint')}</p>}
        <form onSubmit={emailLogin} className="mt-4 space-y-3">
          <div><label className="label" htmlFor="name">{t(lang, 'yourName')}</label>
            <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label" htmlFor="email">{t(lang, 'email')}</label>
            <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {supabaseConfigured && (
            <div><label className="label" htmlFor="password">{t(lang, 'password')}</label>
              <input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          )}
          <button className="btn btn-brand w-full !min-h-12" disabled={busy}>
            {supabaseConfigured ? t(lang, 'emailLogin') : t(lang, 'continueBtn')}
          </button>
        </form>
        {supabaseConfigured && (
          <div className="mt-5 pt-5 border-t border-[#F3EBDD] space-y-3">
            <div><label className="label" htmlFor="phone">{t(lang, 'phone')} (+880…)</label>
              <input id="phone" className="input" type="tel" autoComplete="tel" placeholder="+8801XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            {!otpSent ? (
              <button className="btn btn-ghost w-full" onClick={sendOtp} disabled={busy || !phone}>{t(lang, 'phoneLogin')}</button>
            ) : (
              <>
                <div><label className="label" htmlFor="otp">{t(lang, 'otp')}</label>
                  <input id="otp" className="input text-center tracking-[.35em] font-bold" inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value)} /></div>
                <button className="btn btn-brand w-full" onClick={verifyOtp} disabled={busy}>{t(lang, 'verify')}</button>
              </>
            )}
          </div>
        )}
        {error && <p className="text-sm font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 mt-4 text-center" role="alert">{error}</p>}
      </div>
    </div>
  )
}
