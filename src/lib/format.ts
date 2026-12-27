import type { Lang } from './types'

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
export const toBnDigits = (s: string) => s.replace(/\d/g, (d) => BN_DIGITS[Number(d)])

export function num(v: number, lang: Lang, bnNumerals: boolean, decimals = 0): string {
  const s = v.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return lang === 'bn' && bnNumerals ? toBnDigits(s) : s
}

export function money(v: number, lang: Lang, bnNumerals: boolean): string {
  const sign = v < 0 ? '-' : ''
  return `${sign}৳${num(Math.abs(Math.round(v)), lang, bnNumerals)}`
}

export function compactMoney(v: number, lang: Lang, bnNumerals: boolean): string {
  const abs = Math.abs(v)
  if (abs >= 100000) return `৳${num(v / 100000, lang, bnNumerals, 1)} ${lang === 'bn' ? 'লাখ' : 'lakh'}`
  if (abs >= 1000) return `৳${num(v / 1000, lang, bnNumerals, 1)}${lang === 'bn' ? ' হাজার' : 'k'}`
  return money(v, lang, bnNumerals)
}

export function pct(v: number, lang: Lang, bnNumerals: boolean): string {
  return `${num(v, lang, bnNumerals, 1)}%`
}

export function fmtDate(iso: string, lang: Lang, bnNumerals: boolean): string {
  if (!iso) return '—'
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''))
  if (Number.isNaN(d.getTime())) return iso
  const s = d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
  return lang === 'bn' && !bnNumerals ? s.replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c))) : s
}

export const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const monthKey = (iso: string) => String(iso || '').slice(0, 7)

export function monthLabel(key: string, lang: Lang): string {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, (m || 1) - 1, 1)
  return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { month: 'short' })
}

export function lastMonths(n: number): string[] {
  const out: string[] = []
  const d = new Date()
  d.setDate(1)
  for (let i = n - 1; i >= 0; i--) {
    const t = new Date(d.getFullYear(), d.getMonth() - i, 1)
    out.push(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`)

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    let s = String(v ?? '')
    // CSV formula injection: neutralize cells Excel/Sheets would run.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadJSON(filename: string, obj: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** Display names never render blank: fall back to the brand defaults
    if settings were cleared, so the farm/owner name is always visible. */
export const farmDisplayName = (name?: string) => (name || '').trim() || 'বিশ্বাস এগ্রো'
export const ownerDisplayName = (name?: string) => (name || '').trim() || 'ফয়সাল'
