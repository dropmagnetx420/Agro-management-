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
          established: settings.established, website: settings.website,
        }
      : undefined,
  }
}
