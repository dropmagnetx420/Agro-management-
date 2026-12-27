/* Light deploy-time config (safe in the initial shell).
   Heavy Supabase helpers load lazily from supabase.ts only
   when a database is actually configured. */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const SUPABASE_URL = url
export const SUPABASE_ANON = anon
export const supabaseConfigured = Boolean(url && anon && !url.includes('YOUR-PROJECT'))
export const ADMIN_EMAILS: string[] = String(import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
export const isAdminEmail = (email?: string | null) =>
  Boolean(email && ADMIN_EMAILS.includes(email.trim().toLowerCase()))

/** Slow-network detection: skip optional chunk PREFETCH on 2G/3G or
 *  data-saver. (3D is not gated by this — it must load everywhere.) */
export function slowConnection(): boolean {
  const c = (navigator as unknown as {
    connection?: { effectiveType?: string; saveData?: boolean }
  }).connection
  if (!c) return false
  return Boolean(c.saveData) || c.effectiveType === '2g' || c.effectiveType === 'slow-2g' || c.effectiveType === '3g'
}
export const isSmallScreen = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
