import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppState, AuthUser, Lang, Rec, Role, Settings } from './types'
import { ENTITY_KEYS } from './entityMeta'
import { todayISO } from './format'
import { supabaseConfigured } from './config'
import { ensureEnLoaded } from './i18n'
import { isLocalAdminUnlocked, lockLocalAdmin } from './localAdmin'
import { isSafeAvatarUrl, loadAvatar, saveAvatarLocal } from './avatar'

/* Production storage: starts completely empty — no sample data.
   Fake figures must never appear in a live investor app. */
const KEY = 'biswas-agro-production-v2'
/* v3 session: only a public-view flag is persisted. Admin/investor roles
   now come from Supabase Auth (allowlist/profiles) or the local PIN —
   the old self-selected role session is intentionally ignored. */
const SESSION_KEY = 'biswas-agro-session-v3'

const DEFAULT_SETTINGS: Settings = {
  farmName: 'বিশ্বাস এগ্রো', owner: 'ফয়সাল', phone: '', email: '',
  address: 'রাজশাহী, বাংলাদেশ',
  about: 'খামার থেকে আপনার ঘরে — তাজা ও অর্গানিক খাবার, সরাসরি আমাদের খামার থেকে।',
  established: '', website: 'https://bishwasagro.com', photo: '',
  currency: 'BDT', lang: 'bn', bnNumerals: true,
}

function emptyState(): AppState {
  const data: AppState['data'] = {}
  for (const k of ENTITY_KEYS) data[k] = []
  return { data, settings: { ...DEFAULT_SETTINGS } }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && parsed.data && parsed.settings) {
        for (const k of ENTITY_KEYS) parsed.data[k] ||= []
        parsed.settings = { ...DEFAULT_SETTINGS, ...parsed.settings }
        return parsed
      }
    }
  } catch { /* fall through to empty production state */ }
  return emptyState()
}

interface Store {
  state: AppState
  lang: Lang
  role: Role | null
  canEdit: boolean
  user: AuthUser | null
  authReady: boolean
  /* True only for a real session: Supabase user, resolved
     admin/investor role, or local admin PIN. Public view is not login. */
  isLoggedIn: boolean
  /* Logged-in user's OWN picture (not the farm profile photo). */
  myAvatar: string
  setMyAvatar: (url: string | null) => void
  investorId: string
  enterPublic: () => void
  enterLocalAdmin: () => void
  logout: () => Promise<void>
  setInvestorId: (id: string) => void
  setLang: (l: Lang) => void
  updateSettings: (patch: Partial<Settings>) => void
  add: (entity: string, rec: Rec) => void
  update: (entity: string, rec: Rec) => void
  remove: (entity: string, id: string) => void
  replaceAll: (next: AppState) => void
  pullRemote: () => Promise<number>
  eraseAll: () => void
  supabaseConfigured: boolean
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authRole, setAuthRole] = useState<'admin' | 'investor' | null>(null)
  const [authReady, setAuthReady] = useState(!supabaseConfigured)
  const [localAdmin, setLocalAdmin] = useState<boolean>(
    () => !supabaseConfigured && isLocalAdminUnlocked(),
  )
  const [publicView, setPublicView] = useState<boolean>(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')?.public === true } catch { return false }
  })
  const [investorId, setInvestorIdState] = useState<string>(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')?.investorId || '' } catch { return '' }
  })
  const [myAvatar, setMyAvatarState] = useState('')
  const first = useRef(true)

  const role: Role | null = authRole ?? (localAdmin ? 'admin' : publicView ? 'public' : null)
  /* Avatar identity: Supabase user id/email/phone, else local admin. */
  const avatarIdentity = user ? (user.id || user.email || user.phone) : localAdmin ? 'local-admin' : ''

  useEffect(() => {
    setMyAvatarState(avatarIdentity ? loadAvatar(avatarIdentity) : '')
    if (!supabaseConfigured || !user) return
    let alive = true
    void import('./supabase')
      .then((m) => m.fetchAvatarUrl(user.id))
      .then((remote) => {
        if (alive && remote && isSafeAvatarUrl(remote)) {
          setMyAvatarState(remote)
          saveAvatarLocal(avatarIdentity, remote)
        }
      })
      .catch(() => undefined)
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avatarIdentity])

  const setMyAvatar = useCallback((url: string | null) => {
    if (!avatarIdentity) return
    const safe = url && isSafeAvatarUrl(url) ? url : null
    setMyAvatarState(safe || '')
    saveAvatarLocal(avatarIdentity, safe)
    if (supabaseConfigured && user) {
      void import('./supabase').then((m) => m.saveAvatarUrl(user.id, safe)).catch(() => undefined)
    }
  }, [avatarIdentity, user])

  useEffect(() => {
    if (first.current) { first.current = false }
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full */ }
  }, [state])

  const [, setEnTick] = useState(0)
  useEffect(() => {
    document.documentElement.lang = state.settings.lang
    if (state.settings.lang === 'en') {
      void ensureEnLoaded().then(() => setEnTick((x) => x + 1)).catch(() => undefined)
    }
  }, [state.settings.lang])

  /* Supabase Auth: role from admin email allowlist / profiles, never self-selected. */
  useEffect(() => {
    if (!supabaseConfigured) return
    let alive = true
    let unsub = () => undefined as void
    void import('./supabase').then(({ watchAuth, resolveRole }) =>
      watchAuth(async (u) => {
        if (!alive) return
        setUser(u)
        if (u) {
          const r = await resolveRole(u).catch(() => 'investor' as const)
          if (alive) setAuthRole(r)
        } else {
          setAuthRole(null)
        }
        if (alive) setAuthReady(true)
      }),
    ).then((fn) => { unsub = fn })
    return () => { alive = false; unsub() }
  }, [])

  /* Authenticated users get fresh remote data on login (read-only
     for investors; RLS-approved rows only). */
  const pulledFor = useRef<string>('')
  useEffect(() => {
    if (!supabaseConfigured || !user || (authRole !== 'admin' && authRole !== 'investor')) return
    if (pulledFor.current === user.id) return
    pulledFor.current = user.id
    void Promise.all([import('./supabase'), import('./validate')])
      .then(async ([{ pullAll }, { validateRemoteData }]) => {
        const remote = validateRemoteData(await pullAll())
        setState((s) => ({ ...s, data: remote }))
      })
      .catch(() => undefined)
  }, [user, authRole])

  /* Keep the public home snapshot fresh when the admin changes data. */
  useEffect(() => {
    if (!supabaseConfigured || role !== 'admin') return
    const id = window.setTimeout(() => {
      void Promise.all([import('./supabase'), import('./calc')])
        .then(([{ publishPublicStats }, { publicStats }]) =>
          publishPublicStats(publicStats(state.data, todayISO(), state.settings)))
        .catch(() => undefined)
    }, 2000)
    return () => window.clearTimeout(id)
  }, [state, role])

  const persistSession = useCallback((pub: boolean, inv: string) => {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ public: pub, investorId: inv })) } catch { /* noop */ }
  }, [])

  const enterPublic = useCallback(() => {
    setPublicView(true)
    persistSession(true, investorId)
  }, [investorId, persistSession])

  const enterLocalAdmin = useCallback(() => setLocalAdmin(true), [])

  const logout = useCallback(async () => {
    lockLocalAdmin()
    setLocalAdmin(false)
    setPublicView(false)
    persistSession(false, investorId)
    if (supabaseConfigured) await import('./supabase').then((m) => m.signOut()).catch(() => undefined)
    setUser(null)
    setAuthRole(null)
  }, [investorId, persistSession])

  const setInvestorId = useCallback((id: string) => {
    setInvestorIdState(id)
    persistSession(publicView, id)
  }, [publicView, persistSession])

  const canEdit = role === 'admin'
  const isLoggedIn = Boolean(user) || authRole !== null || localAdmin
  const value = useMemo<Store>(() => ({
    state,
    lang: state.settings.lang,
    role,
    canEdit,
    user,
    authReady,
    isLoggedIn,
    myAvatar,
    setMyAvatar,
    investorId: investorId || state.data.investors?.[0]?.id || '',
    enterPublic,
    enterLocalAdmin,
    logout,
    setInvestorId,
    setLang: (l) => setState((s) => ({ ...s, settings: { ...s.settings, lang: l } })),
    updateSettings: (patch) => { if (!canEdit) return; setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })) },
    add: (entity, rec) => {
      if (!canEdit) return
      setState((s) => ({ ...s, data: { ...s.data, [entity]: [rec, ...(s.data[entity] || [])] } })) },
    update: (entity, rec) => {
      if (!canEdit) return
      setState((s) => ({
        ...s,
        data: { ...s.data, [entity]: (s.data[entity] || []).map((r) => (r.id === rec.id ? rec : r)) },
      })) },
    remove: (entity, id) => {
      if (!canEdit) return
      setState((s) => ({ ...s, data: { ...s.data, [entity]: (s.data[entity] || []).filter((r) => r.id !== id) } }))
      if (supabaseConfigured) void import('./supabase').then((m) => m.deleteRemote(id)).catch(() => undefined)
    },
    replaceAll: (next) => {
      if (!canEdit) return
      for (const k of ENTITY_KEYS) next.data[k] ||= []
      next.settings = { ...DEFAULT_SETTINGS, ...next.settings }
      setState(next)
    },
    eraseAll: () => { if (!canEdit) return; setState((s) => ({ ...emptyState(), settings: s.settings })) },
    /* Read-only sync: authenticated admin/investor may pull remote
       records (RLS decides what they can read). Public visitors and
       local mode cannot. This never writes to the database. */
    pullRemote: async () => {
      if (!supabaseConfigured || (role !== 'admin' && role !== 'investor')) return 0
      const [{ pullAll }, { validateRemoteData }] = await Promise.all([
        import('./supabase'), import('./validate'),
      ])
      const remote = validateRemoteData(await pullAll())
      const count = Object.values(remote).reduce((n, rows) => n + rows.length, 0)
      setState((s) => ({ ...s, data: remote }))
      return count
    },
    supabaseConfigured,
  }), [state, role, canEdit, user, authReady, isLoggedIn, myAvatar, setMyAvatar, investorId, enterPublic, enterLocalAdmin, logout, setInvestorId])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore outside provider')
  return ctx
}
