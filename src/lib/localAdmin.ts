/* Local (no-Supabase) admin gate for the /fijir entry.
   PIN stored only as a salted PBKDF2-SHA256 hash (120k iterations)
   in localStorage; unlocked session in sessionStorage with expiry.
   Brute-force protection: 5 failed attempts → 5-minute lockout
   (escalating). This is a device-level lock until Supabase Auth is
   connected — real protection then comes from the admin email
   allowlist + RLS. Note: anyone with physical access to this
   browser profile can clear localStorage; that is why Supabase
   Auth is the production boundary. */

const PIN_KEY = 'biswas-agro-local-admin-pin-v2'
const OLD_PIN_KEY = 'biswas-agro-local-admin-pin-v1'
const SESSION_KEY = 'biswas-agro-local-admin-session-v1'
const ATTEMPT_KEY = 'biswas-agro-local-admin-attempts-v1'
const SESSION_MS = 8 * 60 * 60 * 1000 // 8 hours
const MAX_FAILS = 5

const hex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf as ArrayBuffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
const unhex = (s: string) => new Uint8Array(s.match(/.{2}/g)?.map((h) => parseInt(h, 16)) || [])

async function hashPin(pin: string, saltHex: string, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: unhex(saltHex), iterations, hash: 'SHA-256' },
    key,
    256,
  )
  return hex(bits)
}

/** Constant-time compare for equal-length hex strings. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

interface Attempts { fails: number; lockedUntil: number; lockCount: number }
function readAttempts(): Attempts {
  try {
    const a = JSON.parse(localStorage.getItem(ATTEMPT_KEY) || 'null') as Attempts | null
    if (a && typeof a.fails === 'number') return a
  } catch { /* fresh */ }
  return { fails: 0, lockedUntil: 0, lockCount: 0 }
}
function writeAttempts(a: Attempts) {
  try { localStorage.setItem(ATTEMPT_KEY, JSON.stringify(a)) } catch { /* noop */ }
}

/** Milliseconds remaining in PIN lockout (0 = not locked). */
export function pinLockRemainingMs(): number {
  return Math.max(0, readAttempts().lockedUntil - Date.now())
}

export function hasLocalPin(): boolean {
  try { return Boolean(localStorage.getItem(PIN_KEY) || localStorage.getItem(OLD_PIN_KEY)) } catch { return false }
}

export async function setLocalPin(pin: string): Promise<void> {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  const iterations = 120_000
  const hash = await hashPin(pin, salt, iterations)
  localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash, iterations, algo: 'pbkdf2-sha256' }))
  try { localStorage.removeItem(OLD_PIN_KEY) } catch { /* noop */ }
  writeAttempts({ fails: 0, lockedUntil: 0, lockCount: 0 })
  unlockLocalAdmin()
}

export async function verifyLocalPin(pin: string): Promise<boolean> {
  const attempts = readAttempts()
  if (attempts.lockedUntil > Date.now()) return false
  try {
    let ok = false
    const raw = localStorage.getItem(PIN_KEY)
    if (raw) {
      const { salt, hash, iterations } = JSON.parse(raw) as { salt: string; hash: string; iterations?: number }
      ok = safeEqual(await hashPin(pin, salt, iterations || 120_000), hash)
    } else {
      // Legacy v1 salted SHA-256: verify once, then upgrade to PBKDF2.
      const old = localStorage.getItem(OLD_PIN_KEY)
      if (!old) return false
      const { salt, hash } = JSON.parse(old) as { salt: string; hash: string }
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pin}`))
      ok = safeEqual(hex(digest), hash)
      if (ok) await setLocalPin(pin)
    }
    if (ok) {
      writeAttempts({ fails: 0, lockedUntil: 0, lockCount: 0 })
      unlockLocalAdmin()
      return true
    }
    const fails = attempts.fails + 1
    if (fails >= MAX_FAILS) {
      const lockCount = attempts.lockCount + 1
      const lockMs = Math.min(5 * 60_000 * 2 ** (lockCount - 1), 60 * 60_000)
      writeAttempts({ fails: 0, lockedUntil: Date.now() + lockMs, lockCount })
    } else {
      writeAttempts({ ...attempts, fails })
    }
    return false
  } catch {
    return false
  }
}

export function unlockLocalAdmin(): void {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ until: Date.now() + SESSION_MS })) } catch { /* noop */ }
}

export function isLocalAdminUnlocked(): boolean {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return false
    if (raw === '1') return true // legacy session from before expiry existed
    const { until } = JSON.parse(raw) as { until: number }
    if (until > Date.now()) return true
    sessionStorage.removeItem(SESSION_KEY)
    return false
  } catch { return false }
}

export function lockLocalAdmin(): void {
  try { sessionStorage.removeItem(SESSION_KEY) } catch { /* noop */ }
}
