import type { Lang } from './i18n'

export type Rec = Record<string, string | number | undefined> & { id: string; createdAt: number; updatedAt: number }
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))
export const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0 }
export const todayStr = () => new Date().toISOString().slice(0, 10)

export function fmtNum(lang: Lang, n: number, digits = 0) {
  return new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n)
}
export function fmtMoney(lang: Lang, n: number) {
  const sign = n < 0 ? '-' : ''
  return `${sign}৳${fmtNum(lang, Math.abs(n))}`
}
export function fmtDate(lang: Lang, s?: string) {
  if (!s) return '—'
  const d = new Date(s + 'T00:00:00')
  if (isNaN(d.getTime())) return s
  return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
export function inPeriod(dateStr: string | undefined, period: string) {
  if (period === 'all') return true
  if (!dateStr) return false
  const d = new Date(dateStr + 'T00:00:00'); const now = new Date()
  if (period === 'today') return dateStr === todayStr()
  if (period === 'week') { const diff = (now.getTime() - d.getTime()) / 86400000; return diff >= 0 && diff < 7 }
  if (period === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  if (period === 'year') return d.getFullYear() === now.getFullYear()
  return true
}
export const sumBy = (rows: Rec[], key: string) => rows.reduce((a, r) => a + num(r[key]), 0)

export function download(filename: string, content: string, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
const csvCell = (v: unknown) => {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s // formula-injection guard
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}
export function toCsv(headers: string[], rows: unknown[][]) {
  return '\uFEFF' + [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}
export async function hashPin(pin: string, salt: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256)
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
export function resizeImage(file: File, max = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = reject; img.src = url
  })
}
