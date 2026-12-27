import { Suspense, lazy, useEffect, useState, type FormEvent } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import {
  sendMagicLink, sendPhoneOtp, signInWithEmail, signInWithGoogle,
  signUpWithEmail, supabaseConfigured, verifyPhoneOtp,
} from '../lib/supabase'
import { hasLocalPin, pinLockRemainingMs, setLocalPin, verifyLocalPin } from '../lib/localAdmin'
import Icon from './Icon'
import { BackButton } from './ui'
import { farmDisplayName, ownerDisplayName } from '../lib/format'
const ProfileMenu = lazy(() => import('./ProfileMenu'))

/* Login / signup + the owner-only /fijir gate.
   Role is NEVER self-selected: admin = allowlisted Gmail (deploy-time
   VITE_ADMIN_EMAILS) or profiles.role, via Supabase Auth + RLS.
   Before Supabase is connected, /fijir uses a device-local PIN and
   everyone else gets view-only access. */

function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useStore()
  return (
    <div className={`flex rounded-full p-1 text-sm font-extrabold ring-1 ${dark ? 'bg-white/10 ring-white/20' : 'bg-brand-950/[.06] ring-brand-900/10'}`}
      role="group" aria-label={t(lang, 'language')}>
      {(['bn', 'en'] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={`min-h-9 rounded-full px-3.5 transition active:scale-95 ${
            lang === l ? 'bg-gradient-to-b from-brand-600 to-brand-800 text-white shadow' : dark ? 'text-stone-200' : 'text-brand-800'
          }`}>
          {l === 'bn' ? 'বাংলা' : 'EN'}
        </button>
      ))}
    </div>
  )
}

function GoogleMark() {
  return (
    <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
    </svg>
  )
}

type Tab = 'google' | 'email' | 'phone'

function AuthForms({ redirectHash }: { redirectHash: string }) {
  const { lang, enterPublic } = useStore()
  const [tab, setTab] = useState<Tab>('google')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setErr(''); setMsg('')
    try { setMsg(await fn()) } catch (e) {
      console.error(e)
      const m = e instanceof Error ? e.message : ''
      // Generic message; only surface safe, actionable provider hints.
      setErr(/invalid login|invalid credentials/i.test(m)
        ? (lang === 'bn' ? 'ইমেইল/পাসওয়ার্ড মেলেনি।' : 'Email or password did not match.')
        : /rate limit|too many/i.test(m)
          ? (lang === 'bn' ? 'অনেকবার চেষ্টা করা হয়েছে। একটু পর আবার চেষ্টা করুন।' : 'Too many attempts. Please wait and try again.')
          : t(lang, 'authFailed'))
    } finally { setBusy(false) }
  }

  const onEmail = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      if (mode === 'signup') {
        const needsConfirm = await signUpWithEmail(email.trim(), password, redirectHash)
        if (needsConfirm) return t(lang, 'checkEmail')
      } else {
        await signInWithEmail(email.trim(), password)
      }
      window.location.hash = `#${redirectHash}`
      return ''
    })
  }

  const tabs: { key: Tab; icon: string; label: string }[] = [
    { key: 'google', icon: 'globe', label: 'Google' },
    { key: 'email', icon: 'mail', label: t(lang, 'emailTab') },
    { key: 'phone', icon: 'phone', label: t(lang, 'phoneTab') },
  ]

  return (
    <div>
      <div className="mb-5 grid grid-cols-3 gap-1 rounded-2xl bg-brand-950/[.06] p-1 ring-1 ring-brand-900/10" role="tablist">
        {tabs.map((x) => (
          <button key={x.key} role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold transition active:scale-95 ${
              tab === x.key ? 'bg-white text-brand-950 shadow' : 'text-stone-500 hover:text-brand-900'
            }`}>
            <Icon name={x.icon} size={16} /> {x.label}
          </button>
        ))}
      </div>

      {msg && <p className="mb-4 rounded-xl bg-brand-50 px-4 py-3 text-sm font-bold text-brand-900 ring-1 ring-brand-100" role="status">{msg}</p>}
      {err && <p className="mb-4 rounded-xl bg-[#FDF0EC] px-4 py-3 text-sm font-bold text-[#C0392B] ring-1 ring-[#F0C9BC]" role="alert">{err}</p>}

      {!supabaseConfigured && (
        <p className="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-[13px] font-semibold leading-relaxed text-amber-900 ring-1 ring-amber-200">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" /> {t(lang, 'authSetupNeeded')}
        </p>
      )}

      {tab === 'google' && (
        <button disabled={!supabaseConfigured || busy}
          onClick={() => void run(async () => { await signInWithGoogle(redirectHash); return '' })}
          className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-2xl bg-white px-4 text-[15px] font-extrabold text-brand-950 shadow-md ring-1 ring-brand-900/15 transition enabled:hover:shadow-lg enabled:active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50">
          <GoogleMark /> {t(lang, 'googleLogin')}
        </button>
      )}

      {tab === 'email' && (
        <form onSubmit={onEmail} className="space-y-3.5">
          <div>
            <label className="label" htmlFor="auth-email">{t(lang, 'email')}</label>
            <input id="auth-email" className="input" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" />
          </div>
          <div>
            <label className="label" htmlFor="auth-password">{t(lang, 'password')}</label>
            <input id="auth-password" className="input" type="password" required minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <button type="submit" disabled={!supabaseConfigured || busy} className="btn btn-primary w-full !min-h-[52px] disabled:cursor-not-allowed disabled:opacity-50">
            <Icon name="mail" size={17} /> {mode === 'signup' ? t(lang, 'signup') : t(lang, 'login')}
          </button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <button type="button" className="text-brand-700 underline-offset-4 hover:underline"
              onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}>
              {mode === 'signup' ? t(lang, 'login') : t(lang, 'signup')}
            </button>
            <button type="button" disabled={!supabaseConfigured || busy || !email.trim()}
              className="text-stone-500 underline-offset-4 hover:underline disabled:opacity-50"
              onClick={() => void run(async () => { await sendMagicLink(email.trim(), redirectHash); return t(lang, 'checkEmail') })}>
              {t(lang, 'magicLink')}
            </button>
          </div>
        </form>
      )}

      {tab === 'phone' && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void run(async () => {
              if (!otpSent) {
                await sendPhoneOtp(phone.trim())
                setOtpSent(true)
                return t(lang, 'otpSent')
              }
              await verifyPhoneOtp(phone.trim(), otp.trim())
              window.location.hash = `#${redirectHash}`
              return ''
            })
          }}
          className="space-y-3.5"
        >
          <div>
            <label className="label" htmlFor="auth-phone">{t(lang, 'phone')}</label>
            <input id="auth-phone" className="input" type="tel" required autoComplete="tel" inputMode="tel"
              value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+8801XXXXXXXXX" />
          </div>
          {otpSent && (
            <div>
              <label className="label" htmlFor="auth-otp">{t(lang, 'otpCode')}</label>
              <input id="auth-otp" className="input tnum" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" required
                value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" />
            </div>
          )}
          <button type="submit" disabled={!supabaseConfigured || busy} className="btn btn-primary w-full !min-h-[52px] disabled:cursor-not-allowed disabled:opacity-50">
            <Icon name="phone" size={17} /> {otpSent ? t(lang, 'verifyOtp') : t(lang, 'sendOtp')}
          </button>
        </form>
      )}

      <div className="mt-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-brand-900/10" />
        <span className="text-xs font-extrabold uppercase tracking-widest text-stone-400">{lang === 'bn' ? 'অথবা' : 'Or'}</span>
        <span className="h-px flex-1 bg-brand-900/10" />
      </div>
      <button
        onClick={() => { enterPublic(); window.location.hash = '#/app' }}
        className="btn btn-ghost mt-4 w-full !min-h-[52px]"
      >
        <Icon name="eye" size={17} /> {t(lang, 'continueViewing')}
      </button>
    </div>
  )
}

function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  const { state, lang } = useStore()
  return (
    <div className="dark-panel relative min-h-dvh overflow-hidden">
      <div className="pattern-dots pointer-events-none absolute inset-0 opacity-20" />
      <header className="relative z-10 border-b border-white/10 bg-brand-950/40 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-2 px-4 py-2 sm:gap-3 sm:px-6 lg:h-16 lg:flex-nowrap lg:py-0">
        <a href="#/" className="flex min-w-0 items-center gap-2.5 text-white" aria-label={t(lang, 'home')}>
          <span className="grad-border grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-honey-300 via-honey-400 to-honey-600 text-brand-950 shadow-lg">
            <Icon name="sprout" size={22} />
          </span>
          <span className="min-w-0">
            <span className="font-display block truncate text-base font-black leading-tight">{farmDisplayName(state.settings.farmName)}</span>
            <span className="block truncate text-[11px] font-bold text-honey-300">{ownerDisplayName(state.settings.owner)} · {t(lang, 'tagline')}</span>
          </span>
        </a>
        <div className="ml-auto flex items-center gap-2">
          <LangToggle dark />
          <Suspense fallback={<span className="h-11 w-11 shrink-0 rounded-full bg-white/10 ring-1 ring-white/20" aria-hidden="true" />}><ProfileMenu dark /></Suspense>
        </div>
        </div>
        <div className="h-[3px] bg-gradient-to-r from-honey-400 via-brand-600 to-transparent" aria-hidden="true" />
      </header>
      <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-6 px-4 pb-12 pt-4 sm:px-6 sm:pb-16 sm:pt-6 lg:grid-cols-[1.05fr_.95fr] lg:gap-8 lg:pt-12">
        <div className="rise text-white">
          {/* Back lives inside the page content, not in the header */}
          <div className="mb-4 -ml-1"><BackButton dark fallback="#/" /></div>
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold text-honey-300 ring-1 ring-white/20">
            <Icon name="shield" size={14} /> {t(lang, 'appTag')}
          </p>
          <h1 className="font-display text-[1.9rem] font-black leading-[1.1] tracking-tight min-[400px]:text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-stone-200/85 sm:text-base">{sub}</p>
          <ul className="mt-6 hidden space-y-3 text-sm font-bold text-stone-100 min-[560px]:block sm:mt-7">
            {[t(lang, 'feat1'), t(lang, 'feat2'), t(lang, 'feat3'), t(lang, 'feat4')].map((f) => (
              <li key={f} className="flex items-center gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-honey-500/25 text-honey-300 ring-1 ring-honey-500/50">
                  <Icon name="check" size={13} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </div>
        <section className="card rise rise-1 p-5 min-[400px]:p-6 sm:p-8" aria-label={title}>
          {children}
        </section>
      </main>
    </div>
  )
}

export default function Login() {
  const { lang, role, authReady } = useStore()
  useEffect(() => {
    if (authReady && (role === 'admin' || role === 'investor')) window.location.hash = '#/app'
  }, [authReady, role])
  return (
    <AuthShell title={t(lang, 'loginTitle')} sub={t(lang, 'authWelcome')}>
      <h2 className="font-display mb-1 text-2xl font-black tracking-tight text-brand-950">
        {t(lang, 'login')} / {t(lang, 'signup')}
      </h2>
      <p className="mb-6 text-sm font-medium text-stone-500">{t(lang, 'investorDesc')}</p>
      <AuthForms redirectHash="/app" />
    </AuthShell>
  )
}

/* Owner-only entry (#/fijir). Not linked anywhere in the public UI. */
export function AdminGate() {
  const { lang, role, user, authReady, enterLocalAdmin, logout } = useStore()
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const pinExists = hasLocalPin()

  useEffect(() => {
    if (role === 'admin') window.location.hash = '#/app'
  }, [role])

  const onPin = async (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    if (!pinExists) {
      if (pin.length < 6) { setErr(t(lang, 'localPinShort')); return }
      if (pin !== confirm) { setErr(t(lang, 'localPinMismatch')); return }
      setBusy(true)
      await setLocalPin(pin)
      enterLocalAdmin()
      window.location.hash = '#/app'
      return
    }
    const lockedMs = pinLockRemainingMs()
    if (lockedMs > 0) {
      setErr(lang === 'bn'
        ? `অনেকবার ভুল পিন দেওয়া হয়েছে। ${Math.ceil(lockedMs / 60000)} মিনিট পর আবার চেষ্টা করুন।`
        : `Too many wrong PIN attempts. Try again in ${Math.ceil(lockedMs / 60000)} minute(s).`)
      return
    }
    setBusy(true)
    const ok = await verifyLocalPin(pin)
    setBusy(false)
    if (!ok) {
      const wait = pinLockRemainingMs()
      setErr(wait > 0
        ? (lang === 'bn'
          ? `অনেকবার ভুল পিন দেওয়া হয়েছে। ${Math.ceil(wait / 60000)} মিনিট পর আবার চেষ্টা করুন।`
          : `Too many wrong PIN attempts. Try again in ${Math.ceil(wait / 60000)} minute(s).`)
        : t(lang, 'localPinWrong'))
      return
    }
    enterLocalAdmin()
    window.location.hash = '#/app'
  }

  return (
    <AuthShell title={t(lang, 'adminGateTitle')} sub={t(lang, 'adminGateNote')}>
      <h2 className="font-display mb-1 flex items-center gap-2.5 text-2xl font-black tracking-tight text-brand-950">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-950 text-honey-400 shadow-md">
          <Icon name="lock" size={19} />
        </span>
        {t(lang, 'ownerAdmin')}
      </h2>
      <p className="mb-6 text-sm font-medium text-stone-500">{t(lang, 'adminDesc')}</p>

      {supabaseConfigured ? (
        !authReady ? (
          <p className="py-8 text-center text-sm font-bold text-stone-500">{t(lang, 'loading')}</p>
        ) : user && role !== 'admin' ? (
          <div>
            <p className="mb-4 flex items-start gap-2.5 rounded-xl bg-[#FDF0EC] px-4 py-3 text-sm font-bold leading-relaxed text-[#C0392B] ring-1 ring-[#F0C9BC]" role="alert">
              <Icon name="alert" size={17} className="mt-0.5 shrink-0" /> {t(lang, 'accessDenied')}
            </p>
            <p className="mb-4 truncate rounded-xl bg-cream px-4 py-3 text-sm font-bold text-brand-950 ring-1 ring-[#E2D8C9]">
              {t(lang, 'loggedInAs')}: {user.email || user.phone}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <a href="#/app" className="btn btn-primary"><Icon name="eye" size={16} /> {t(lang, 'viewPanel')}</a>
              <button className="btn btn-ghost" onClick={() => void logout()}>
                <Icon name="logout" size={16} /> {t(lang, 'logout')}
              </button>
            </div>
          </div>
        ) : (
          <AuthForms redirectHash="/fijir" />
        )
      ) : (
        <form onSubmit={onPin} className="space-y-3.5">
          <p className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-[13px] font-semibold leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <Icon name="key" size={16} className="mt-0.5 shrink-0" />
            {pinExists ? t(lang, 'deviceOnlyNote') : t(lang, 'localPinSetup')}
          </p>
          {err && <p className="rounded-xl bg-[#FDF0EC] px-4 py-3 text-sm font-bold text-[#C0392B] ring-1 ring-[#F0C9BC]" role="alert">{err}</p>}
          <div>
            <label className="label" htmlFor="admin-pin">{t(lang, 'localPinTitle')}</label>
            <input id="admin-pin" className="input tnum" type="password" required autoComplete="current-password" inputMode="numeric"
              value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
          </div>
          {!pinExists && (
            <div>
              <label className="label" htmlFor="admin-pin-confirm">{t(lang, 'localPinConfirm')}</label>
              <input id="admin-pin-confirm" className="input tnum" type="password" required autoComplete="new-password" inputMode="numeric"
                value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••" />
            </div>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary w-full !min-h-[52px]">
            <Icon name="lock" size={17} /> {pinExists ? t(lang, 'enterPanel') : t(lang, 'setPinEnter')}
          </button>
        </form>
      )}
    </AuthShell>
  )
}
