import type { DataMap } from './store'
import type { Lang } from './i18n'
import { fmtNum, inPeriod, num, sumBy, todayStr } from './util'

export interface Totals {
  income: number; expense: number; sales: number; purchases: number; profit: number
  feedCost: number; investment: number; payout: number; milk: number; eggs: number
}
export function totals(data: DataMap, period = 'all'): Totals {
  const pick = (key: string, dateKey = 'date') => (data[key] || []).filter((r) => inPeriod(String(r[dateKey] || ''), period))
  const income = sumBy(pick('income'), 'amount')
  const sales = sumBy(pick('sales'), 'amount')
  const expense = sumBy(pick('expenses'), 'amount')
  const purchases = sumBy(pick('purchases'), 'amount')
  const feedCost = sumBy(pick('feed'), 'amount') + (data.expenses || [])
    .filter((r) => inPeriod(String(r.date || ''), period) && String(r.category || '').includes('খাবার'))
    .reduce((a, r) => a + num(r.amount), 0)
  const production = pick('production')
  const milk = production.filter((r) => String(r.type || '').includes('দুধ')).reduce((a, r) => a + num(r.quantity), 0)
  const eggs = production.filter((r) => String(r.type || '').includes('ডিম')).reduce((a, r) => a + num(r.quantity), 0)
  return {
    income, expense, sales, purchases,
    profit: income + sales - expense - purchases,
    feedCost,
    investment: sumBy(pick('investments'), 'amount'),
    payout: sumBy(pick('profit'), 'amount'),
    milk, eggs,
  }
}
const aliveCount = (rows: DataMap[string], batch = false) => (rows || []).reduce((a, r) => {
  const status = String(r.status || '')
  if (status.includes('বিক্রি') || status.includes('মারা') || status.includes('বন্ধ')) return a
  return a + (batch ? num(r.alive ?? r.quantity) : 1)
}, 0)
export function livestock(data: DataMap) {
  const cattle = aliveCount(data.cattle), poultry = aliveCount(data.poultry, true)
  const goats = aliveCount(data.goats), ducks = aliveCount(data.ducks, true)
  return { cattle, poultry, goats, ducks, total: cattle + poultry + goats + ducks }
}
export function todayProduction(data: DataMap) {
  const rows = (data.production || []).filter((r) => r.date === todayStr())
  return {
    milk: rows.filter((r) => String(r.type || '').includes('দুধ')).reduce((a, r) => a + num(r.quantity), 0),
    eggs: rows.filter((r) => String(r.type || '').includes('ডিম')).reduce((a, r) => a + num(r.quantity), 0),
  }
}
export interface Alert { kind: 'feed' | 'vaccine' | 'loan' | 'task' | 'breeding' | 'mortality'; bn: string; en: string; route: string }
export function alerts(data: DataMap): Alert[] {
  const out: Alert[] = []; const today = todayStr()
  const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  for (const r of data.feed || []) {
    const stock = num(r.stockKg), daily = num(r.dailyUseKg)
    if (stock <= 0 || (daily > 0 && stock / daily <= 5))
      out.push({ kind: 'feed', bn: `${r.item}: মজুদ ${stock} কেজি`, en: `${r.item}: ${stock} kg in stock`, route: '#/m/feed' })
  }
  for (const r of data.health || [])
    if (r.nextDue && String(r.nextDue) <= soon)
      out.push({ kind: 'vaccine', bn: `${r.animal || ''}${r.treatment ? ': ' + r.treatment : ''} (${r.nextDue})`, en: `${r.animal || ''}${r.treatment ? ': ' + r.treatment : ''} (${r.nextDue})`, route: '#/m/health' })
  for (const r of data.loans || [])
    if (!String(r.status || '').includes('পরিশোধিত') && r.dueDate && String(r.dueDate) <= soon)
      out.push({ kind: 'loan', bn: `${r.person}: ৳${num(r.amount) - num(r.paid)} বাকি (${r.dueDate})`, en: `${r.person}: ৳${num(r.amount) - num(r.paid)} due (${r.dueDate})`, route: '#/m/loans' })
  for (const r of data.tasks || [])
    if (!String(r.status || '').includes('শেষ') && r.dueDate && String(r.dueDate) < today)
      out.push({ kind: 'task', bn: `${r.title} (${r.dueDate})`, en: `${r.title} (${r.dueDate})`, route: '#/m/tasks' })
  const in14 = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  for (const r of data.breeding || [])
    if (r.expectedDate && String(r.expectedDate) >= today && String(r.expectedDate) <= in14 &&
      (String(r.status || '').includes('গর্ভবতী') || String(r.status || '').includes('পরীক্ষা')))
      out.push({ kind: 'breeding', bn: `${r.animal}: সম্ভাব্য প্রসব ${r.expectedDate}`, en: `${r.animal}: expected delivery ${r.expectedDate}`, route: '#/m/breeding' })
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  for (const r of data.mortality || [])
    if (r.date && String(r.date) >= weekAgo && String(r.date) <= today)
      out.push({ kind: 'mortality', bn: `${r.animal}: ${num(r.quantity)}টি মৃত্যু (${r.date})`, en: `${r.animal}: ${num(r.quantity)} died (${r.date})`, route: '#/m/mortality' })
  const rank = { feed: 0, vaccine: 1, loan: 2, task: 3, breeding: 4, mortality: 5 }
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]).slice(0, 12)
}
export function monthlySeries(data: DataMap, months = 6) {
  const out: { label: string; income: number; expense: number }[] = []
  const now = new Date()
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const inMonth = (rows: DataMap[string]) => (rows || []).filter((r) => String(r.date || '').startsWith(key))
    out.push({
      label: d.toLocaleDateString('en', { month: 'short' }),
      income: sumBy(inMonth(data.income), 'amount') + sumBy(inMonth(data.sales), 'amount'),
      expense: sumBy(inMonth(data.expenses), 'amount') + sumBy(inMonth(data.purchases), 'amount'),
    })
  }
  return out
}
export function expenseBreakdown(data: DataMap, period = 'all') {
  const map = new Map<string, number>()
  for (const r of (data.expenses || []).filter((x) => inPeriod(String(x.date || ''), period))) {
    const cat = String(r.category || 'অন্যান্য').split('/')[0].trim()
    map.set(cat, (map.get(cat) || 0) + num(r.amount))
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}

// --- Dashboard period engine: previous-period comparison + chart buckets ---
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export function totalsBetween(data: DataMap, from: string, to: string): Totals {
  const pick = (key: string) => (data[key] || []).filter((r) => { const d = String(r.date || ''); return d >= from && d <= to })
  const income = sumBy(pick('income'), 'amount'), sales = sumBy(pick('sales'), 'amount')
  const expense = sumBy(pick('expenses'), 'amount'), purchases = sumBy(pick('purchases'), 'amount')
  const production = pick('production')
  return {
    income, expense, sales, purchases,
    profit: income + sales - expense - purchases,
    feedCost: sumBy(pick('feed'), 'amount') + pick('expenses')
      .filter((r) => String(r.category || '').includes('খাবার')).reduce((a, r) => a + num(r.amount), 0),
    investment: sumBy(pick('investments'), 'amount'),
    payout: sumBy(pick('profit'), 'amount'),
    milk: production.filter((r) => String(r.type || '').includes('দুধ')).reduce((a, r) => a + num(r.quantity), 0),
    eggs: production.filter((r) => String(r.type || '').includes('ডিম')).reduce((a, r) => a + num(r.quantity), 0),
  }
}

/** Totals for the period immediately before `period`; null for all-time. */
export function prevTotals(data: DataMap, period: string): Totals | null {
  const now = new Date()
  if (period === 'today') { const y = iso(addDays(now, -1)); return totalsBetween(data, y, y) }
  if (period === 'week') return totalsBetween(data, iso(addDays(now, -13)), iso(addDays(now, -7)))
  if (period === 'month') {
    const first = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const last = new Date(now.getFullYear(), now.getMonth(), 0)
    return totalsBetween(data, iso(first), iso(last))
  }
  if (period === 'year') return totalsBetween(data, `${now.getFullYear() - 1}-01-01`, `${now.getFullYear() - 1}-12-31`)
  return null
}

export interface Bucket {
  label: string; income: number; expense: number; profit: number
  milk: number; eggs: number; investment: number; payout: number
}
export function periodBuckets(data: DataMap, period: string, lang: Lang): Bucket[] {
  const now = new Date()
  const ranges: { label: string; from: string; to: string }[] = []
  const monthLabel = (d: Date) => d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en', { month: 'short' })
  if (period === 'today' || period === 'week') {
    for (let i = 6; i >= 0; i--) {
      const d = addDays(now, -i)
      ranges.push({ label: d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en', { weekday: 'short' }), from: iso(d), to: iso(d) })
    }
  } else if (period === 'month') {
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    for (let start = 1; start <= lastDay; start += 7) {
      const end = Math.min(lastDay, start + 6)
      ranges.push({
        label: `${fmtNum(lang, start)}–${fmtNum(lang, end)}`,
        from: iso(new Date(now.getFullYear(), now.getMonth(), start)),
        to: iso(new Date(now.getFullYear(), now.getMonth(), end)),
      })
    }
  } else if (period === 'year') {
    for (let m = 0; m < 12; m++)
      ranges.push({
        label: monthLabel(new Date(now.getFullYear(), m, 1)),
        from: iso(new Date(now.getFullYear(), m, 1)),
        to: iso(new Date(now.getFullYear(), m + 1, 0)),
      })
  } else {
    const dates = ['income', 'sales', 'expenses', 'purchases', 'investments', 'profit', 'production']
      .flatMap((k) => (data[k] || []).map((r) => String(r.date || ''))).filter((d) => /^\d{4}-\d{2}/.test(d)).sort()
    const start = dates.length ? new Date(dates[0] + 'T00:00:00') : addDays(now, -150)
    const months = Math.max(6, Math.min(24,
      (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth() + 1))
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      ranges.push({
        label: monthLabel(d) + (d.getFullYear() !== now.getFullYear() ? ` ${fmtNum(lang, d.getFullYear() % 100)}` : ''),
        from: iso(d), to: iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
      })
    }
  }
  return ranges.map((r) => {
    const x = totalsBetween(data, r.from, r.to)
    return {
      label: r.label, income: x.income + x.sales, expense: x.expense + x.purchases,
      profit: x.profit, milk: x.milk, eggs: x.eggs, investment: x.investment, payout: x.payout,
    }
  })
}
