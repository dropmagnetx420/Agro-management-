// Lazy Supabase client — the SDK chunk only loads when env vars are configured.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || ''
export const SUPABASE_ANON = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || ''
export const ADMIN_EMAILS = ((import.meta.env.VITE_ADMIN_EMAILS as string | undefined) || '')
  .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON && !SUPABASE_URL.includes('YOUR-PROJECT'))

let clientPromise: Promise<any> | null = null
export function getSupabase(): Promise<any> {
  if (!supabaseConfigured) return Promise.resolve(null)
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }))
  }
  return clientPromise
}
export const isAdminEmail = (email?: string | null) =>
  Boolean(email && ADMIN_EMAILS.includes(email.toLowerCase()))
