import { getSupabase, supabaseConfigured } from './supabase'

export const OAUTH_PENDING_KEY = 'ba2_oauth_pending'

/** True when the current URL looks like a Supabase OAuth return. */
export function isOAuthReturn(): boolean {
  const h = location.hash || ''
  const q = location.search || ''
  return h.includes('access_token=') || h.includes('error_description=') ||
    q.includes('code=') || sessionStorage.getItem(OAUTH_PENDING_KEY) === '1'
}

/**
 * Direct one-tap Google sign-in via Supabase Auth.
 * Returns 'not-configured' when Supabase env vars are missing (caller shows
 * an honest BN/EN notice — never a fake success), otherwise redirects to
 * Google and the session is picked up on return by the store.
 */
export async function signInWithGoogle(): Promise<'redirecting' | 'not-configured'> {
  if (!supabaseConfigured) return 'not-configured'
  const sb = await getSupabase()
  if (!sb) return 'not-configured'
  sessionStorage.setItem(OAUTH_PENDING_KEY, '1')
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      // No hash route here: Supabase appends its own tokens/code on return,
      // the store parses them and then navigates to #/dashboard or #/investor.
      redirectTo: location.origin + location.pathname,
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error) { sessionStorage.removeItem(OAUTH_PENDING_KEY); throw error }
  return 'redirecting'
}
