/* Local (no-Supabase) admin gate for the /fijir entry.
   The PIN is stored only as a salted SHA-256 hash in localStorage and
   the unlocked session lives in sessionStorage (this tab only).
   This is a device-level lock until Supabase Auth is connected —
   real protection then comes from the admin email allowlist + RLS. */

const PIN_KEY = 'biswas-agro-local-admin-pin-v1'
const SESSION_KEY = 'biswas-agro-local-admin-session-v1'

async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function hasLocalPin(): boolean {
  try { return Boolean(localStorage.getItem(PIN_KEY)) } catch { return false }
}

export async function setLocalPin(pin: string): Promise<void> {
  const salt = [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, '0')).join('')
  const hash = await hashPin(pin, salt)
  localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash }))
  unlockLocalAdmin()
}

export async function verifyLocalPin(pin: string): Promise<boolean> {
  try {
    const raw = localStorage.getItem(PIN_KEY)
    if (!raw) return false
    const { salt, hash } = JSON.parse(raw) as { salt: string; hash: string }
    const ok = (await hashPin(pin, salt)) === hash
    if (ok) unlockLocalAdmin()
    return ok
  } catch {
    return false
  }
}

export function unlockLocalAdmin(): void {
  try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* noop */ }
}

export function isLocalAdminUnlocked(): boolean {
  try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return false }
}

export function lockLocalAdmin(): void {
  try { sessionStorage.removeItem(SESSION_KEY) } catch { /* noop */ }
}
