import type { DataMap, PublicStats, Rec, Settings } from './types'
import { lastMonths, monthKey } from './format'

export const sum = (recs: Rec[] = [], key = 'amount') =>
  recs.reduce((s, r) => s + (Number(r[key]) || 0), 0)

export interface Totals {
  income: number
  expense: number
  profit: number
  investment: number
  distributedPaid: number
  distributedPending: number
  cash: number
  cattle: number
  poultry: number
  goats: number
  ducks: number
  livestock: number
  feedKg: number
  todayMilk: number
  todayEggs: number
}

export function totals(data: DataMap, today: string): Totals {
  const income = sum(data.income)
  const expense = sum(data.expenses)
  const investment = sum(data.investments)
  const dist = data.distributions || []
  const paid = sum(dist.filter((d) => d.status === 'paid'), 'payout')
  const pending = sum(dist.filter((d) => d.status !== 'paid'), 'payout')
  const cattle = (data.cattle || []).filter((c) => c.status !== 'sold').length
  const activePoultry = (data.poultry || []).filter((p) => p.status === 'active')
  const poultry = sum(activePoultry.filter((p) => p.type !== 'duck'), 'quantity')
  const ducks = sum(activePoultry.filter((p) => p.type === 'duck'), 'quantity')
  const goats = (data.goats || []).filter((g) => g.status !== 'sold').length
  const feedKg = sum((data.inventory || []).filter((i) => i.category === 'feed' && i.unit === 'kg'), 'stock')
  const prod = (data.production || []).filter((p) => p.date === today)
  return {
    income, expense, profit: income - expense, investment,
    distributedPaid: paid, distributedPending: pending,
    cash: investment + income - expense - paid,
    cattle, poultry, goats, ducks, livestock: cattle + poultry + goats + ducks, feedKg,
    todayMilk: sum(prod.filter((p) => p.item === 'milk'), 'qty'),
    todayEggs: sum(prod.filter((p) => p.item === 'egg'), 'qty'),
  }
}

export interface MonthRow { month: string; income: number; expense: number; profit: number }

export function monthlyPL(data: DataMap, months = 12): MonthRow[] {
  return lastMonths(months).map((month) => {
    const income = sum((data.income || []).filter((r) => monthKey(String(r.date)) === month))
    const expense = sum((data.expenses || []).filter((r) => monthKey(String(r.date)) === month))
    return { month, income, expense, profit: income - expense }
  })
}

export interface SectorRow { sector: string; income: number; expense: number; profit: number }

export function sectorPL(data: DataMap): SectorRow[] {
  const sectors = ['cattle', 'poultry', 'goat', 'crop', 'fish', 'other']
  return sectors
    .map((sector) => {
      const income = sum((data.income || []).filter((r) => r.sector === sector))
      const expense = sum((data.expenses || []).filter((r) => r.sector === sector))
      return { sector, income, expense, profit: income - expense }
    })
    .filter((s) => s.income !== 0 || s.expense !== 0)
}

export interface InvestorStat {
  investor: Rec
  invested: number
  sharePct: number
  earned: number
  paid: number
  pending: number
  roi: number
}

export function investorStats(data: DataMap): InvestorStat[] {
  const totalInv = sum(data.investments) || 1
  return (data.investors || []).map((investor) => {
    const invested = sum((data.investments || []).filter((i) => i.investorId === investor.id))
    const dist = (data.distributions || []).filter((d) => d.investorId === investor.id)
    const earned = sum(dist, 'payout')
    const paid = sum(dist.filter((d) => d.status === 'paid'), 'payout')
    return {
      investor, invested,
      sharePct: (invested / totalInv) * 100,
      earned, paid, pending: earned - paid,
      roi: invested ? (earned / invested) * 100 : 0,
    }
  })
}

/** Public home snapshot — counts and daily production only, never money. */
export function publicStats(data: DataMap, today: string, settings?: Settings): PublicStats {
  const tot = totals(data, today)
  return {
    cattle: tot.cattle,
    chickens: tot.poultry,
    goats: tot.goats,
    ducks: tot.ducks,
    livestock: tot.livestock,
    todayMilk: tot.todayMilk,
    todayEggs: tot.todayEggs,
    investors: (data.investors || []).filter((i) => i.status !== 'inactive').length,
    updatedAt: new Date().toISOString(),
    profile: settings
      ? {
          farmName: settings.farmName, owner: settings.owner, phone: settings.phone,
          email: settings.email, address: settings.address, about: settings.about,
          established: settings.established, website: settings.website, photo: settings.photo,
        }
      : undefined,
  }
}

/* ---------------- Dashboard time ranges ---------------- */
export type RangeKey = 'today' | 'week' | 'month' | 'year' | 'all'

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export interface RangeBounds { from: string; to: string; prevFrom: string; prevTo: string; days: number }

/** Current period + the comparable previous period (same length). */
export function rangeBounds(range: RangeKey, today: string): RangeBounds {
  const now = new Date(today + 'T00:00:00')
  if (range === 'today') {
    return { from: today, to: today, prevFrom: iso(addDays(now, -1)), prevTo: iso(addDays(now, -1)), days: 1 }
  }
  if (range === 'week') {
    return { from: iso(addDays(now, -6)), to: today, prevFrom: iso(addDays(now, -13)), prevTo: iso(addDays(now, -7)), days: 7 }
  }
  if (range === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const prevEnd = addDays(start, -1)
    const elapsed = now.getDate()
    const prevTo = new Date(prevStart.getFullYear(), prevStart.getMonth(), Math.min(elapsed, prevEnd.getDate()))
    return { from: iso(start), to: today, prevFrom: iso(prevStart), prevTo: iso(prevTo), days: elapsed }
  }
  if (range === 'year') {
    const start = new Date(now.getFullYear(), 0, 1)
    const prevStart = new Date(now.getFullYear() - 1, 0, 1)
    const prevTo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
    const days = Math.round((now.getTime() - start.getTime()) / 86400000) + 1
    return { from: iso(start), to: today, prevFrom: iso(prevStart), prevTo: iso(prevTo), days }
  }
  return { from: '0000-01-01', to: '9999-12-31', prevFrom: '', prevTo: '', days: 0 }
}

export const inRange = (date: unknown, from: string, to: string) => {
  const d = String(date || '')
  return d >= from && d <= to
}

export function sumIn(recs: Rec[] = [], from: string, to: string, key = 'amount', dateKey = 'date') {
  if (!from) return 0
  return recs.reduce((s, r) => (inRange(r[dateKey], from, to) ? s + (Number(r[key]) || 0) : s), 0)
}

export interface RangePL { income: number; expense: number; profit: number; invested: number; paidOut: number }

export function rangePL(data: DataMap, from: string, to: string): RangePL {
  const income = sumIn(data.income, from, to)
  const expense = sumIn(data.expenses, from, to)
  return {
    income, expense, profit: income - expense,
    invested: sumIn(data.investments, from, to),
    paidOut: sumIn((data.distributions || []).filter((d) => d.status === 'paid'), from, to, 'payout', 'date'),
  }
}

export interface Bucket { key: string; income: number; expense: number; profit: number; cumulative: number }

/** Chart buckets sized to the range: daily for week/month, monthly for year/all. */
export function rangeBuckets(data: DataMap, range: RangeKey, today: string): Bucket[] {
  const now = new Date(today + 'T00:00:00')
  const keys: string[] = []
  if (range === 'today' || range === 'week') {
    const n = range === 'today' ? 14 : 7
    for (let i = n - 1; i >= 0; i--) keys.push(iso(addDays(now, -i)))
  } else if (range === 'month') {
    for (let d = 1; d <= now.getDate(); d++) keys.push(iso(new Date(now.getFullYear(), now.getMonth(), d)))
  } else {
    const months = range === 'year' ? now.getMonth() + 1 : 12
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
  }
  const daily = keys[0]?.length === 10
  const match = (r: Rec, k: string) => (daily ? String(r.date) === k : monthKey(String(r.date)) === k)
  let cum = 0
  return keys.map((key) => {
    const income = sum((data.income || []).filter((r) => match(r, key)))
    const expense = sum((data.expenses || []).filter((r) => match(r, key)))
    cum += income - expense
    return { key, income, expense, profit: income - expense, cumulative: cum }
  })
}

/** Daily production (milk L incl. goat milk, eggs) for the last n days. */
export function productionSeries(data: DataMap, today: string, days = 14) {
  const now = new Date(today + 'T00:00:00')
  return Array.from({ length: days }, (_, i) => {
    const date = iso(addDays(now, -(days - 1 - i)))
    const rows = (data.production || []).filter((p) => p.date === date)
    return {
      date,
      milk: sum(rows.filter((p) => p.item === 'milk' || p.item === 'goatMilk'), 'qty'),
      eggs: sum(rows.filter((p) => p.item === 'egg'), 'qty'),
    }
  })
}
