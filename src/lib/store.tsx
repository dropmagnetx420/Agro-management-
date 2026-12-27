import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppState, Lang, Rec, Role, Settings } from './types'
import { ENTITIES } from './entities'
import { deleteRemote, supabaseConfigured } from './supabase'

/* Production storage (v2): starts completely empty — no sample data.
   The old v1 key held sample numbers, so it is intentionally not migrated:
   fake figures must never appear in a live investor app. */
const KEY = 'biswas-agro-production-v2'
const SESSION_KEY = 'biswas-agro-session-v2'

const DEFAULT_SETTINGS: Settings = {
  farmName: 'বিশ্বাস এগ্রো', owner: 'ফয়সাল', phone: '',
  address: 'রাজশাহী, বাংলাদেশ', currency: 'BDT', lang: 'bn', bnNumerals: true,
}

function emptyState(): AppState {
  const data: AppState['data'] = {}
  for (const e of ENTITIES) data[e.key] = []
  return { data, settings: { ...DEFAULT_SETTINGS } }
}

/** Production first run is empty: the owner enters real records. */
function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && parsed.data && parsed.settings) {
        for (const e of ENTITIES) parsed.data[e.key] ||= []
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
  /** Only the owner/admin may add, edit or delete. Investors are read-only. */
  canEdit: boolean
  investorId: string
  setRole: (r: Role | null) => void
  setInvestorId: (id: string) => void
  setLang: (l: Lang) => void
  updateSettings: (patch: Partial<Settings>) => void
  add: (entity: string, rec: Rec) => void
  update: (entity: string, rec: Rec) => void
  remove: (entity: string, id: string) => void
  replaceAll: (next: AppState) => void
  eraseAll: () => void
  supabaseConfigured: boolean
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const [role, setRoleState] = useState<Role | null>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
      return s?.role === 'admin' || s?.role === 'investor' ? s.role : null
    } catch { return null }
  })
  const [investorId, setInvestorIdState] = useState<string>(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')?.investorId || '' } catch { return '' }
  })
  const first = useRef(true)

  useEffect(() => {
    if (first.current) { first.current = false }
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full */ }
  }, [state])

  useEffect(() => {
    document.documentElement.lang = state.settings.lang
  }, [state.settings.lang])

  const persistSession = (r: Role | null, inv: string) => {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ role: r, investorId: inv })) } catch { /* noop */ }
  }

  const setRole = useCallback((r: Role | null) => {
    setRoleState(r)
    persistSession(r, investorId)
  }, [investorId])

  const setInvestorId = useCallback((id: string) => {
    setInvestorIdState(id)
    persistSession(role, id)
  }, [role])

  const canEdit = role === 'admin'
  const value = useMemo<Store>(() => ({
    state,
    lang: state.settings.lang,
    role,
    canEdit,
    investorId: investorId || state.data.investors?.[0]?.id || '',
    setRole,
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
      if (supabaseConfigured) void deleteRemote(id).catch(() => undefined)
    },
    replaceAll: (next) => {
      if (!canEdit) return
      for (const e of ENTITIES) next.data[e.key] ||= []
      setState(next)
    },
    eraseAll: () => { if (!canEdit) return; setState((s) => ({ ...emptyState(), settings: s.settings })) },
    supabaseConfigured,
  }), [state, role, canEdit, investorId, setRole, setInvestorId])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore outside provider')
  return ctx
}
