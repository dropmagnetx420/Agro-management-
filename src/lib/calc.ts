import type { DataMap } from './store'
import { inPeriod, num, sumBy, todayStr } from './util'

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
export interface Alert { kind: 'feed' | 'vaccine' | 'loan' | 'task'; bn: string; en: string; route: string }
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
      out.push({ kind: 'vaccine', bn: `${r.animal}: ${r.treatment} (${r.nextDue})`, en: `${r.animal}: ${r.treatment} (${r.nextDue})`, route: '#/m/health' })
  for (const r of data.loans || [])
    if (!String(r.status || '').includes('পরিশোধিত') && r.dueDate && String(r.dueDate) <= soon)
      out.push({ kind: 'loan', bn: `${r.person}: ৳${num(r.amount) - num(r.paid)} বাকি (${r.dueDate})`, en: `${r.person}: ৳${num(r.amount) - num(r.paid)} due (${r.dueDate})`, route: '#/m/loans' })
  for (const r of data.tasks || [])
    if (!String(r.status || '').includes('শেষ') && r.dueDate && String(r.dueDate) < today)
      out.push({ kind: 'task', bn: `${r.title} (${r.dueDate})`, en: `${r.title} (${r.dueDate})`, route: '#/m/tasks' })
  return out.slice(0, 12)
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
export function expenseBreakdown(data: DataMap) {
  const map = new Map<string, number>()
  for (const r of data.expenses || []) {
    const cat = String(r.category || 'অন্যান্য').split('/')[0].trim()
    map.set(cat, (map.get(cat) || 0) + num(r.amount))
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}
