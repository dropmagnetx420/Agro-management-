import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MODULES } from './entities'
import type { Lang } from './i18n'
import { getSupabase, isAdminEmail, supabaseConfigured } from './supabase'
import { isOAuthReturn, OAUTH_PENDING_KEY } from './googleAuth'
import { uid, type Rec } from './util'

export type Role = 'guest' | 'investor' | 'admin'
export interface Session { role: Exclude<Role, 'guest'>; name: string; email: string; via: 'pin' | 'local' | 'supabase'; approved: boolean }
export interface Settings { farmName: string; ownerName: string; phone: string; address: string; profitShare: number; setupDone: boolean }
export interface Activity { id: string; at: number; bn: string; en: string }
export type DataMap = Record<string, Rec[]>

const LS = { data: 'ba2_data', settings: 'ba2_settings', session: 'ba2_session', lang: 'ba2_lang', activity: 'ba2_activity', photos: 'ba2_photos' }
const emptyData = (): DataMap => Object.fromEntries(MODULES.map((m) => [m.key, []]))
const defaultSettings: Settings = { farmName: '', ownerName: '', phone: '', address: '', profitShare: 60, setupDone: false }
const SETTINGS_ID = '00000000-0000-4000-8000-000000000001'

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? { ...fallback, ...JSON.parse(raw) } : fallback } catch { return fallback }
}
function sanitizeRec(raw: unknown): Rec | null {
  if (!raw || typeof raw !== 'object') return null
  const out: Record<string, string | number> = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string') out[k] = v.slice(0, 2000)
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v
  }
  if (typeof out.id !== 'string' || !out.id) out.id = uid()
  out.createdAt = typeof out.createdAt === 'number' ? out.createdAt : Date.now()
  out.updatedAt = typeof out.updatedAt === 'number' ? out.updatedAt : Date.now()
  return out as Rec
}
export function validateBackup(raw: unknown): { data: DataMap; settings?: Partial<Settings> } | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const src = (obj.data && typeof obj.data === 'object' ? obj.data : obj) as Record<string, unknown>
  const data = emptyData(); let total = 0; let seen = false
  for (const m of MODULES) {
    const arr = src[m.key]
    if (arr === undefined) continue
    if (!Array.isArray(arr)) return null
    seen = true
    for (const item of arr.slice(0, 5000)) { const r = sanitizeRec(item); if (r) { data[m.key].push(r); total++ } }
    if (total > 20000) return null
  }
  if (!seen) return null
  const settings = obj.settings && typeof obj.settings === 'object' ? (obj.settings as Partial<Settings>) : undefined
  return { data, settings }
}

interface Store {
  lang: Lang; setLang: (l: Lang) => void
  data: DataMap; settings: Settings; session: Session | null; role: Role; canEdit: boolean
  activity: Activity[]; photo: string; setPhoto: (p: string) => void
  publicStats: Record<string, number> | null
  toast: string; showToast: (s: string) => void
  login: (s: Session) => void; logout: () => void
  addRecord: (module: string, fields: Record<string, string | number>) => boolean
  updateRecord: (module: string, id: string, fields: Record<string, string | number>) => boolean
  deleteRecords: (module: string, ids: string[]) => boolean
  saveSettings: (s: Partial<Settings>) => boolean
  importBackup: (raw: unknown) => boolean; resetAll: () => boolean
  exportBackup: () => string
}
const Ctx = createContext<Store | null>(null)
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('store'); return s }

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(LS.lang) === 'en' ? 'en' : 'bn'))
  const [data, setData] = useState<DataMap>(() => { const d = load<DataMap>(LS.data, emptyData()); for (const m of MODULES) if (!Array.isArray(d[m.key])) d[m.key] = []; return d })
  const [settings, setSettings] = useState<Settings>(() => load(LS.settings, defaultSettings))
  const [session, setSession] = useState<Session | null>(() => { try { return JSON.parse(localStorage.getItem(LS.session) || 'null') } catch { return null } })
  const [activity, setActivity] = useState<Activity[]>(() => { try { return JSON.parse(localStorage.getItem(LS.activity) || '[]') } catch { return [] } })
  const [photos, setPhotos] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(LS.photos) || '{}') } catch { return {} } })
  const [publicStats, setPublicStats] = useState<Record<string, number> | null>(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number>(0)
  const role: Role = session?.role ?? 'guest'
  const canEdit = role === 'admin'
  const photoKey = session?.email || 'guest'
  const photo = photos[photoKey] || ''

  const showToast = useCallback((s: string) => {
    setToast(s); window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }, [])
  const setLang = useCallback((l: Lang) => { setLangState(l); localStorage.setItem(LS.lang, l); document.documentElement.lang = l }, [])
  useEffect(() => { localStorage.setItem(LS.data, JSON.stringify(data)) }, [data])
  useEffect(() => { localStorage.setItem(LS.settings, JSON.stringify(settings)) }, [settings])
  useEffect(() => { localStorage.setItem(LS.activity, JSON.stringify(activity.slice(0, 60))) }, [activity])
  useEffect(() => { localStorage.setItem(LS.photos, JSON.stringify(photos)) }, [photos])

  const log = useCallback((bn: string, en: string) =>
    setActivity((a) => [{ id: uid(), at: Date.now(), bn, en }, ...a].slice(0, 60)), [])

  // --- Supabase: session restore, approved gate, data load, public stats ---
  const syncLoad = useCallback(async (sb: any, sess: Session) => {
    if (!sess.approved && sess.role !== 'admin') return
    const { data: rows, error } = await sb.from('farm_records').select('id,module,data').limit(20000)
    if (error || !rows) return
    const next = emptyData()
    for (const row of rows) {
      if (row.module === '_settings') { setSettings((s) => ({ ...s, ...(row.data as Partial<Settings>) })); continue }
      const r = sanitizeRec(row.data); if (r && next[row.module]) next[row.module].push(r)
    }
    setData(next)
  }, [])

  useEffect(() => {
    if (!supabaseConfigured) return
    let unsub: (() => void) | undefined
    getSupabase().then(async (sb) => {
      if (!sb) return
      const { data: stats } = await sb.rpc('public_farm_stats')
      if (stats && typeof stats === 'object') setPublicStats(stats as Record<string, number>)
      const oauthReturn = isOAuthReturn()
      // Hash-token return (#access_token=...): hand tokens to Supabase, then
      // clean the URL so hash routing (#/dashboard) works again.
      if (location.hash.includes('access_token=')) {
        const params = new URLSearchParams(location.hash.slice(1))
        const access = params.get('access_token'); const refresh = params.get('refresh_token')
        if (access && refresh) { try { await sb.auth.setSession({ access_token: access, refresh_token: refresh }) } catch { /* fall through to getSession */ } }
        history.replaceState(null, '', location.pathname + location.search)
      }
      const applyUser = async (user: any, redirect = false) => {
        if (!user?.email) return
        const admin = isAdminEmail(user.email)
        let approved = admin
        if (!admin) {
          const { data: row } = await sb.from('approved_investors').select('email').eq('email', user.email.toLowerCase()).maybeSingle()
          approved = Boolean(row)
        }
        const sess: Session = { role: admin ? 'admin' : 'investor', name: user.user_metadata?.full_name || user.user_metadata?.name || user.email.split('@')[0], email: user.email, via: 'supabase', approved }
        setSession(sess); localStorage.setItem(LS.session, JSON.stringify(sess))
        const avatar = user.user_metadata?.avatar_url || user.user_metadata?.picture
        if (avatar) setPhotos((p) => (p[user.email] ? p : { ...p, [user.email]: avatar }))
        if (redirect) {
          sessionStorage.removeItem(OAUTH_PENDING_KEY)
          const target = admin ? '#/dashboard' : '#/investor'
          if (location.hash !== target) location.hash = target
        }
        await syncLoad(sb, sess)
      }
      const { data: { session: s } } = await sb.auth.getSession()
      if (s?.user) await applyUser(s.user, oauthReturn)
      const { data: sub } = sb.auth.onAuthStateChange((event: string, s2: any) => {
        if (event === 'SIGNED_OUT') {
          setSession((prev) => (prev?.via === 'supabase' ? null : prev))
          return
        }
        if (s2?.user) void applyUser(s2.user, oauthReturn || event === 'SIGNED_IN')
      })
      unsub = () => sub.subscription.unsubscribe()
    }).catch(() => {})
    return () => unsub?.()
  }, [syncLoad])

  const remoteUpsert = useCallback((module: string, rec: Rec) => {
    if (!supabaseConfigured || session?.via !== 'supabase') return
    getSupabase().then((sb) => sb?.from('farm_records').upsert({ id: rec.id, module, data: rec, updated_at: new Date().toISOString() })).catch(() => {})
  }, [session])
  const remoteDelete = useCallback((ids: string[]) => {
    if (!supabaseConfigured || session?.via !== 'supabase') return
    getSupabase().then((sb) => sb?.from('farm_records').delete().in('id', ids)).catch(() => {})
  }, [session])

  const login = useCallback((s: Session) => { setSession(s); localStorage.setItem(LS.session, JSON.stringify(s)) }, [])
  const logout = useCallback(() => {
    setSession(null); localStorage.removeItem(LS.session)
    if (supabaseConfigured) getSupabase().then((sb) => sb?.auth.signOut()).catch(() => {})
  }, [])

  const addRecord = useCallback((module: string, fields: Record<string, string | number>) => {
    if (!canEdit) return false
    const rec: Rec = { ...fields, id: uid(), createdAt: Date.now(), updatedAt: Date.now() }
    setData((d) => ({ ...d, [module]: [rec, ...(d[module] || [])] }))
    remoteUpsert(module, rec)
    const def = MODULES.find((m) => m.key === module)
    log(`নতুন রেকর্ড: ${def?.bn || module}`, `New record: ${def?.en || module}`)
    return true
  }, [canEdit, remoteUpsert, log])

  const updateRecord = useCallback((module: string, id: string, fields: Record<string, string | number>) => {
    if (!canEdit) return false
    let updated: Rec | null = null
    setData((d) => ({ ...d, [module]: (d[module] || []).map((r) => { if (r.id === id) { updated = { ...r, ...fields, updatedAt: Date.now() }; return updated } return r }) }))
    if (updated) remoteUpsert(module, updated)
    return true
  }, [canEdit, remoteUpsert])

  const deleteRecords = useCallback((module: string, ids: string[]) => {
    if (!canEdit) return false
    setData((d) => ({ ...d, [module]: (d[module] || []).filter((r) => !ids.includes(r.id)) }))
    remoteDelete(ids)
    const def = MODULES.find((m) => m.key === module)
    log(`মুছেছেন: ${def?.bn || module} (${ids.length})`, `Deleted: ${def?.en || module} (${ids.length})`)
    return true
  }, [canEdit, remoteDelete, log])

  const saveSettings = useCallback((s: Partial<Settings>) => {
    if (!canEdit) return false
    setSettings((prev) => {
      const next = { ...prev, ...s }
      if (supabaseConfigured && session?.via === 'supabase') {
        getSupabase().then((sb) => sb?.from('farm_records').upsert({
          id: SETTINGS_ID, module: '_settings',
          data: { ...next, id: SETTINGS_ID, createdAt: 0, updatedAt: Date.now() },
          updated_at: new Date().toISOString(),
        })).catch(() => {})
      }
      return next
    })
    return true
  }, [canEdit, session])

  const importBackup = useCallback((raw: unknown) => {
    if (!canEdit) return false
    const v = validateBackup(raw); if (!v) return false
    setData(v.data)
    if (v.settings) setSettings((s) => ({ ...s, ...v.settings }))
    if (supabaseConfigured && session?.via === 'supabase') {
      getSupabase().then(async (sb) => {
        if (!sb) return
        const rows = MODULES.flatMap((m) => v.data[m.key].map((r) => ({ id: r.id, module: m.key, data: r, updated_at: new Date().toISOString() })))
        for (let i = 0; i < rows.length; i += 500) await sb.from('farm_records').upsert(rows.slice(i, i + 500))
      }).catch(() => {})
    }
    log('ব্যাকআপ রিস্টোর হয়েছে', 'Backup restored')
    return true
  }, [canEdit, session, log])

  const resetAll = useCallback(() => {
    if (!canEdit) return false
    setData(emptyData()); setActivity([])
    if (supabaseConfigured && session?.via === 'supabase') {
      getSupabase().then((sb) => sb?.from('farm_records').delete().neq('module', '_settings')).catch(() => {})
    }
    return true
  }, [canEdit, session])

  const exportBackup = useCallback(() =>
    JSON.stringify({ app: 'biswas-agro', version: 2, exportedAt: new Date().toISOString(), settings, data }, null, 2),
  [settings, data])

  const setPhoto = useCallback((p: string) => setPhotos((prev) => ({ ...prev, [photoKey]: p })), [photoKey])

  const value = useMemo<Store>(() => ({
    lang, setLang, data, settings, session, role, canEdit, activity, photo, setPhoto, publicStats,
    toast, showToast, login, logout, addRecord, updateRecord, deleteRecords, saveSettings,
    importBackup, resetAll, exportBackup,
  }), [lang, setLang, data, settings, session, role, canEdit, activity, photo, setPhoto, publicStats, toast, showToast, login, logout, addRecord, updateRecord, deleteRecords, saveSettings, importBackup, resetAll, exportBackup])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
