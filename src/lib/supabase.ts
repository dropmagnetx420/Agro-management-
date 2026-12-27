import type { SupabaseClient } from '@supabase/supabase-js'
import type { DataMap, Rec } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && anon && !url.includes('YOUR-PROJECT'))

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
