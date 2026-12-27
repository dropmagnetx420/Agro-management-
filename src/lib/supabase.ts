import type { SupabaseClient } from '@supabase/supabase-js'
import type { AuthUser, DataMap, PublicStats, Rec } from './types'

import { SUPABASE_ANON as anon, SUPABASE_URL as url, isAdminEmail, supabaseConfigured } from './config'
export { supabaseConfigured }

let client: SupabaseClient | null = null
/** Lazily loads @supabase/supabase-js so local mode stays light. */
export async function supabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return null
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(url!, anon!)
  }
  return client
}

/**
 * Records live in one generic table (see supabase/01_schema.sql):
 *   farm_records(id uuid pk, entity text, data jsonb, created_at, updated_at)
 * RLS (02_rls.sql) restricts access to signed-in users; the `profiles`
 * table carries the admin/investor role for Supabase Auth users.
 */
export async function pushAll(data: DataMap): Promise<number> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const rows = Object.entries(data).flatMap(([entity, recs]) =>
    recs.map((rec) => ({ id: rec.id, entity, data: rec, updated_at: new Date().toISOString() })),
  )
  const chunk = 200
  for (let i = 0; i < rows.length; i += chunk) {
    const { error } = await sb.from('farm_records').upsert(rows.slice(i, i + chunk), { onConflict: 'id' })
    if (error) throw error
  }
  return rows.length
}

export async function pullAll(): Promise<DataMap> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const out: DataMap = {}
  const page = 1000
  for (let from = 0; ; from += page) {
    const { data, error } = await sb
      .from('farm_records')
      .select('entity, data')
      .range(from, from + page - 1)
    if (error) throw error
    if (!data || data.length === 0) break
    for (const row of data as { entity: string; data: Rec }[]) {
      ;(out[row.entity] ||= []).push(row.data)
    }
    if (data.length < page) break
  }
  return out
}

export async function deleteRemote(id: string): Promise<void> {
  const sb = await supabase()
  if (!sb) return
  await sb.from('farm_records').delete().eq('id', id)
}

/** Current Supabase Auth user + role from profiles, if signed in. */
export async function currentProfile(): Promise<{ email: string; role: string } | null> {
  const sb = await supabase()
  if (!sb) return null
  const { data } = await sb.auth.getUser()
  if (!data.user) return null
  const { data: profile } = await sb.from('profiles').select('role').eq('id', data.user.id).single()
  return { email: data.user.email || '', role: (profile as { role?: string } | null)?.role || 'investor' }
}

/* ============================================================
   Auth + admin allowlist
   The owner sets VITE_ADMIN_EMAILS at deploy time (comma list).
   A signed-in user whose email is allowlisted — or whose
   profiles.role = 'admin' — is admin; everyone else is an
   investor (view-only). The hidden /fijir route is NOT the
   security boundary: Supabase Auth + RLS (02_rls.sql,
   03_public_stats.sql) is.
   ============================================================ */

function toAuthUser(u: {
  id: string
  email?: string | null
  phone?: string | null
  user_metadata?: Record<string, unknown>
  app_metadata?: Record<string, unknown>
}): AuthUser {
  return {
    id: u.id,
    email: u.email || '',
    phone: u.phone || '',
    name: String(u.user_metadata?.full_name || u.user_metadata?.name || ''),
    provider: String(u.app_metadata?.provider || 'email'),
  }
}

/** Where OAuth / magic links return to (hash route preserved). */
export function authRedirect(hashRoute: string): string {
  return `${window.location.origin}${window.location.pathname}#${hashRoute}`
}

export async function signInWithGoogle(hashRoute = '/app'): Promise<void> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: authRedirect(hashRoute) },
  })
  if (error) throw error
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const { data, error } = await sb.auth.signInWithPassword({ email, password })
  if (error) throw error
  return toAuthUser(data.user)
}

/** Returns true when email confirmation is required before sign-in. */
export async function signUpWithEmail(email: string, password: string, hashRoute = '/app'): Promise<boolean> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: authRedirect(hashRoute) },
  })
  if (error) throw error
  return !data.session
}

export async function sendMagicLink(email: string, hashRoute = '/app'): Promise<void> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: authRedirect(hashRoute) },
  })
  if (error) throw error
}

/** Phone OTP — requires an SMS provider enabled in Supabase Auth settings. */
export async function sendPhoneOtp(phone: string): Promise<void> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const { error } = await sb.auth.signInWithOtp({ phone })
  if (error) throw error
}

export async function verifyPhoneOtp(phone: string, token: string): Promise<AuthUser> {
  const sb = await supabase()
  if (!sb) throw new Error('Supabase not configured')
  const { data, error } = await sb.auth.verifyOtp({ phone, token, type: 'sms' })
  if (error) throw error
  if (!data.user) throw new Error('No user returned')
  return toAuthUser(data.user)
}

export async function signOut(): Promise<void> {
  const sb = await supabase()
  if (sb) await sb.auth.signOut()
}

/** Resolve role for a signed-in user: allowlist email or profiles.role. */
export async function resolveRole(user: AuthUser): Promise<'admin' | 'investor'> {
  if (isAdminEmail(user.email)) return 'admin'
  const sb = await supabase()
  if (!sb) return 'investor'
  const { data } = await sb.from('profiles').select('role').eq('id', user.id).single()
  return (data as { role?: string } | null)?.role === 'admin' ? 'admin' : 'investor'
}

/**
 * Subscribe to Supabase Auth state. Calls back with the user (or null)
 * immediately for the current session and on every change.
 * Returns an unsubscribe function.
 */
export async function watchAuth(cb: (user: AuthUser | null) => void): Promise<() => void> {
  const sb = await supabase()
  if (!sb) { cb(null); return () => undefined }
  const { data } = await sb.auth.getSession()
  cb(data.session?.user ? toAuthUser(data.session.user) : null)
  const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
    cb(session?.user ? toAuthUser(session.user) : null)
  })
  return () => sub.subscription.unsubscribe()
}

/* ============================================================
   Public farm stats (home page)
   One row in farm_public_stats, anon-readable (counts only —
   never financial records; see supabase/03_public_stats.sql).
   Only admins can write it (RLS).
   ============================================================ */
export async function fetchPublicStats(): Promise<PublicStats | null> {
  const sb = await supabase()
  if (!sb) return null
  const { data, error } = await sb
    .from('farm_public_stats')
    .select('stats')
    .eq('id', 1)
    .single()
  if (error || !data) return null
  return (data as { stats: PublicStats }).stats
}

export async function publishPublicStats(stats: PublicStats): Promise<void> {
  const sb = await supabase()
  if (!sb) return
  const { error } = await sb
    .from('farm_public_stats')
    .upsert({ id: 1, stats, updated_at: new Date().toISOString() }, { onConflict: 'id' })
  if (error) throw error
}

/* Per-user avatar (profiles.avatar_url, see supabase/04_avatar.sql).
   RLS lets a user update only their own row and never their
   role/approved/investor_id, so this cannot self-promote. */
export async function fetchAvatarUrl(userId: string): Promise<string> {
  const sb = await supabase()
  if (!sb) return ''
  const { data, error } = await sb.from('profiles').select('avatar_url').eq('id', userId).single()
  if (error || !data) return ''
  return (data as { avatar_url?: string | null }).avatar_url || ''
}

export async function saveAvatarUrl(userId: string, url: string | null): Promise<void> {
  const sb = await supabase()
  if (!sb) return
  const { error } = await sb.from('profiles').update({ avatar_url: url }).eq('id', userId)
  if (error) throw error
}
