import { ENTITY_KEYS } from './entityMeta'
import type { AppState, Rec, Settings } from './types'

/* Backup/import validation. Imported JSON is untrusted input:
   allowlist entity keys + settings fields, primitive values only,
   size/count/length caps, and drop prototype-pollution keys. */

const SETTINGS_KEYS: (keyof Settings)[] = [
  'farmName', 'owner', 'phone', 'email', 'address', 'about',
  'established', 'website', 'photo', 'currency', 'lang', 'bnNumerals',
]
const MAX_RECORDS_PER_ENTITY = 20_000
const MAX_FIELDS = 40
const MAX_STRING = 2_000

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function cleanRecord(raw: unknown): Rec | null {
  if (!isPlainObject(raw)) return null
  const id = raw.id
  if (typeof id !== 'string' || !id || id.length > 100) return null
  const rec: Rec = { id }
  let fields = 0
  for (const [k, v] of Object.entries(raw)) {
    if (k === 'id' || k === '__proto__' || k === 'constructor' || k === 'prototype') continue
    if (++fields > MAX_FIELDS) break
    if (typeof v === 'string') rec[k] = v.slice(0, MAX_STRING)
    else if (typeof v === 'number' && Number.isFinite(v)) rec[k] = v
    // booleans/objects/arrays/null are dropped — records are string|number
  }
  return rec
}

/** Validate an imported backup; returns a clean AppState or null. */
export function validateImport(raw: unknown): AppState | null {
  if (!isPlainObject(raw) || !isPlainObject(raw.data) || !isPlainObject(raw.settings)) return null
  const data: AppState['data'] = {}
  for (const key of ENTITY_KEYS) {
    const rows = (raw.data as Record<string, unknown>)[key]
    if (rows === undefined) { data[key] = []; continue }
    if (!Array.isArray(rows) || rows.length > MAX_RECORDS_PER_ENTITY) return null
    const clean: Rec[] = []
    for (const r of rows) {
      const rec = cleanRecord(r)
      if (rec) clean.push(rec)
    }
    data[key] = clean
  }
  const settings = {} as Settings
  for (const k of SETTINGS_KEYS) {
    const v = (raw.settings as Record<string, unknown>)[k]
    if (k === 'bnNumerals') settings.bnNumerals = v !== false
    else if (k === 'lang') settings.lang = v === 'en' ? 'en' : 'bn'
    else settings[k] = typeof v === 'string' ? v.slice(0, MAX_STRING) : ''
  }
  if (!settings.currency) settings.currency = 'BDT'
  // Website must be http(s) — blocks javascript:/data: links.
  if (settings.website && !/^https?:\/\//i.test(settings.website)) settings.website = ''
  if (settings.photo && !/^https:\/\//i.test(settings.photo)) settings.photo = ''
  return { data, settings }
}

/** Validate remote rows pulled from Supabase with the same rules. */
export function validateRemoteData(raw: Record<string, unknown[]>): AppState['data'] {
  const data: AppState['data'] = {}
  for (const key of ENTITY_KEYS) {
    const rows = raw[key]
    data[key] = Array.isArray(rows)
      ? rows.slice(0, MAX_RECORDS_PER_ENTITY).map(cleanRecord).filter((r): r is Rec => r !== null)
      : []
  }
  return data
}

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024
