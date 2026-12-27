import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { compactMoney, farmDisplayName, fmtDate, money, monthLabel, num, todayISO } from '../lib/format'
import {
  investorStats, productionSeries, rangeBounds, rangeBuckets, rangePL, sectorPL, sum, totals,
  type RangeKey,
} from '../lib/calc'
import { SECTORS } from '../lib/entityMeta'
import { AreaChart, ComboChart, HBars, ProductionChart } from './Charts'
import Icon from './Icon'
import { Avatar, CountUp, Donut, Sparkline } from './ui'
import Farm3DDeferred from './Farm3DDeferred'

const SECTOR_COLORS: Record<string, string> = {
  cattle: '#C2410C', poultry: '#F59E0B', goat: '#C4633F', crop: '#92400E', fish: '#78716C', other: '#57534E',
}
const EXP_CATS: Record<string, [string, string]> = {
  feed: ['খাবার', 'Feed'], medicine: ['ওষুধ/চিকিৎসা', 'Medicine'], labour: ['শ্রমিক/বেতন', 'Labour'],
  transport: ['পরিবহন', 'Transport'], electricity: ['বিদ্যুৎ', 'Electricity'], rent: ['ভাড়া', 'Rent'],
  maintenance: ['মেরামত', 'Maintenance'], other: ['অন্যান্য', 'Other'],
}
const RANGES: { key: RangeKey; label: 'rangeToday' | 'rangeWeek' | 'rangeMonth' | 'rangeYear' | 'rangeAll' }[] = [
  { key: 'today', label: 'rangeToday' }, { key: 'week', label: 'rangeWeek' },
  { key: 'month', label: 'rangeMonth' }, { key: 'year', label: 'rangeYear' }, { key: 'all', label: 'rangeAll' },
]

function useClock(lang: 'bn' | 'en', bnNum: boolean) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000)
    return () => window.clearInterval(id)
  }, [])
  const date = now.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const time = now.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-GB', { hour: 'numeric', minute: '2-digit' })
  const fix = (s: string) => (lang === 'bn' && !bnNum ? s.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))) : s)
  return { date: fix(date), time: fix(time), hour: now.getHours() }
}

/* Section header: icon tile + title + optional action link. */
function SectionHead({ icon, title, action, onAction }: {
  icon: string; title: string; action?: string; onAction?: () => void
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-900 text-honey-300 shadow-md shadow-brand-900/25">
        <Icon name={icon} size={19} />
      </span>
      <h2 className="font-display min-w-0 flex-1 truncate text-lg font-black tracking-tight text-brand-950 sm:text-xl">{title}</h2>
      {action && onAction && (
        <button onClick={onAction}
          className="no-print inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-brand-50 px-3.5 text-[13px] font-extrabold text-brand-800 ring-1 ring-brand-100 transition hover:bg-brand-100 active:scale-95">
          {action} <Icon name="arrowRight" size={14} />
        </button>
      )}
    </div>
  )
}

function ChangePill({ cur, prev, invert = false, lang, bnNum }: {
  cur: number; prev: number; invert?: boolean; lang: 'bn' | 'en'; bnNum: boolean
}) {
  if (!prev) return null
  const pctChange = ((cur - prev) / Math.abs(prev)) * 100
  const good = invert ? pctChange <= 0 : pctChange >= 0
  const up = pctChange >= 0
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${good ? 'bg-success/10 text-success' : 'bg-red-100 text-red-700'}`}
      title={t(lang, 'vsPrevPeriod')}>
      <Icon name={up ? 'arrowUpRight' : 'arrowDownRight'} size={12} />
      {up ? '+' : ''}{num(Math.round(pctChange), lang, bnNum)}%
    </span>
  )
}

function EmptyNote({ text }: { text: string }) {
  return (
    <p className="rounded-2xl bg-cream px-4 py-5 text-center text-sm font-semibold text-stone-500 ring-1 ring-[#E2D8C9]">{text}</p>
  )
}

export default function Dashboard({ go }: { go: (page: string) => void }) {
  const { state, lang, canEdit, role, investorId } = useStore()
  const bnNum = state.settings.bnNumerals
  const today = todayISO()
  const data = state.data
  const [range, setRange] = useState<RangeKey>('month')
  const [prodDays, setProdDays] = useState<14 | 30>(14)
  const clock = useClock(lang, bnNum)
  const greeting = clock.hour < 12 ? t(lang, 'goodMorning') : clock.hour < 17 ? t(lang, 'goodAfternoon') : t(lang, 'goodEvening')

  const tot = useMemo(() => totals(data, today), [data, today])
  const bounds = useMemo(() => rangeBounds(range, today), [range, today])
  const cur = useMemo(() => rangePL(data, bounds.from, bounds.to), [data, bounds])
  const prev = useMemo(() => rangePL(data, bounds.prevFrom, bounds.prevTo), [data, bounds])
  const buckets = useMemo(() => rangeBuckets(data, range, today), [data, range, today])
  const sectors = useMemo(() => sectorPL(data), [data])
  const prod = useMemo(() => productionSeries(data, today, prodDays), [data, today, prodDays])
  const invStats = useMemo(() => investorStats(data), [data])

  const mny = (v: number) => money(v, lang, bnNum)
  const cmp = (v: number) => compactMoney(v, lang, bnNum)
  const n = (v: number, dec = 0) => num(v, lang, bnNum, dec)
  const dayLabel = (isoDate: string) => {
    const d = new Date(isoDate + 'T00:00:00')
    const s = d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' })
    return lang === 'bn' && !bnNum ? s.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))) : s
  }
  const bucketLabel = (key: string) => (key.length === 10 ? dayLabel(key) : monthLabel(key, lang))
  const relDay = (isoDate: string) => {
    const diff = Math.round((new Date(isoDate + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000)
    if (diff === 0) return t(lang, 'rangeToday')
    if (diff === -1) return t(lang, 'yesterday')
    if (diff === 1) return t(lang, 'tomorrow')
    if (diff < 0) return `${n(-diff)} ${t(lang, 'daysAgo')}`
    return `${n(diff)} ${t(lang, 'inDays')}`
  }

  /* ---- derived panels ---- */
  const expenseByCat = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of data.expenses || []) {
      if (String(r.date) < bounds.from || String(r.date) > bounds.to) continue
      map.set(String(r.category || 'other'), (map.get(String(r.category || 'other')) || 0) + (Number(r.amount) || 0))
    }
    return [...map.entries()].map(([cat, value]) => ({
      label: EXP_CATS[cat] ? EXP_CATS[cat][lang === 'bn' ? 0 : 1] : cat, value,
    })).sort((a, b) => b.value - a.value)
  }, [data, bounds, lang])

  const livestock = useMemo(() => {
    const cattle = (data.cattle || []).filter((c) => c.status !== 'sold')
    const goats = (data.goats || []).filter((g) => g.status !== 'sold')
    const active = (data.poultry || []).filter((p) => p.status === 'active')
    const layers = sum(active.filter((p) => p.type === 'layer'), 'quantity')
    const hens = sum(active.filter((p) => p.type !== 'duck'), 'quantity')
    return [
      { icon: 'cow', page: 'cattle', label: t(lang, 'cattleCount'), count: cattle.length, unit: t(lang, 'heads'),
        sub: `${t(lang, 'milkingNow')} ${n(cattle.filter((c) => c.status === 'milking').length)} · ${t(lang, 'pregnantCount')} ${n(cattle.filter((c) => c.status === 'pregnant').length)} · ${t(lang, 'sickCount')} ${n(cattle.filter((c) => c.status === 'sick').length)}`,
        frac: cattle.length ? cattle.filter((c) => c.status === 'milking').length / cattle.length : 0, tile: 'from-clay-400 to-brand-800' },
      { icon: 'egg', page: 'poultry', label: t(lang, 'poultryCount'), count: hens, unit: t(lang, 'pieces'),
        sub: `${t(lang, 'layingNow')} ${n(layers)} · ${n(active.filter((p) => p.type !== 'duck').length)} ${t(lang, 'activeBatches')} · ${t(lang, 'mortalityTotal')} ${n(sum(active, 'mortality'))}`,
        frac: hens ? layers / hens : 0, tile: 'from-honey-300 to-honey-700' },
      { icon: 'goat', page: 'goats', label: t(lang, 'goatCount'), count: goats.length, unit: t(lang, 'heads'),
        sub: `${t(lang, 'milkingNow')} ${n(goats.filter((g) => g.status === 'milking').length)} · ${t(lang, 'calfKidCount')} ${n(goats.filter((g) => g.status === 'kid').length)} · ${t(lang, 'sickCount')} ${n(goats.filter((g) => g.status === 'sick').length)}`,
        frac: goats.length ? goats.filter((g) => g.status === 'milking').length / goats.length : 0, tile: 'from-clay-300 to-brand-700' },
      { icon: 'egg', page: 'poultry', label: t(lang, 'duckCount'), count: tot.ducks, unit: t(lang, 'pieces'),
        sub: `${t(lang, 'todayEggs')} ${n(tot.todayEggs)} · ${t(lang, 'todayMilk')} ${n(tot.todayMilk)} ${t(lang, 'litre')}`,
        frac: tot.livestock ? tot.ducks / tot.livestock : 0, tile: 'from-stone-500 to-brand-900' },
    ]
  }, [data, lang, tot]) // eslint-disable-line react-hooks/exhaustive-deps

  const healthDue = useMemo(() => {
    const soon = new Date(); soon.setDate(soon.getDate() + 14)
    const soonISO = soon.toISOString().slice(0, 10)
    return (data.health || []).filter((h) => h.nextDue && String(h.nextDue) <= soonISO)
      .sort((a, b) => String(a.nextDue).localeCompare(String(b.nextDue))).slice(0, 5)
  }, [data])

  const feedWatch = useMemo(() =>
    [...(data.inventory || [])]
      .sort((a, b) => (Number(a.stock) / Math.max(Number(a.reorderLevel) || 1, 1)) - (Number(b.stock) / Math.max(Number(b.reorderLevel) || 1, 1)))
      .slice(0, 5), [data])

  const myStat = invStats.find((s) => s.investor.id === investorId) || invStats[0]
  const upcomingPayouts = useMemo(() =>
    (data.distributions || []).filter((d) => d.status !== 'paid')
      .sort((a, b) => String(a.period).localeCompare(String(b.period))).slice(0, 5), [data])
  const investorName = (id: unknown) =>
    String((data.investors || []).find((i) => i.id === id)?.name || '—')

  const activity = useMemo(() => {
    const rows = [
      ...(data.income || []).map((r) => ({ id: `i${r.id}`, date: String(r.date), label: String(r.source), amount: Number(r.amount), kind: 'in' as const, icon: 'trendUp', page: 'income' })),
      ...(data.expenses || []).map((r) => ({ id: `e${r.id}`, date: String(r.date), label: String(r.note || EXP_CATS[String(r.category)]?.[lang === 'bn' ? 0 : 1] || r.category), amount: Number(r.amount), kind: 'out' as const, icon: 'trendDown', page: 'expenses' })),
      ...(data.sales || []).map((r) => ({ id: `s${r.id}`, date: String(r.date), label: String(r.item), amount: Number(r.amount), kind: 'in' as const, icon: 'tag', page: 'sales' })),
      ...(data.purchases || []).map((r) => ({ id: `p${r.id}`, date: String(r.date), label: String(r.item), amount: Number(r.amount), kind: 'out' as const, icon: 'cart', page: 'purchases' })),
      ...(data.investments || []).map((r) => ({ id: `v${r.id}`, date: String(r.date), label: investorName(r.investorId), amount: Number(r.amount), kind: 'in' as const, icon: 'coins', page: 'investments' })),
      ...(data.distributions || []).filter((r) => r.status === 'paid' && r.date).map((r) => ({ id: `d${r.id}`, date: String(r.date), label: investorName(r.investorId), amount: Number(r.payout), kind: 'out' as const, icon: 'pie', page: 'distributions' })),
    ]
    return rows.filter((r) => r.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 9)
  }, [data, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const todayTasks = useMemo(() =>
    (data.tasks || []).filter((tk) => tk.status !== 'done' && tk.dueDate && String(tk.dueDate) <= today)
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate))).slice(0, 6), [data, today])
  const dues = useMemo(() =>
    (data.loans || []).filter((l) => l.status !== 'paid')
      .sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'))).slice(0, 5), [data])

  const alerts = useMemo(() => {
    const out: { icon: string; text: string; page: string; tone: string; sev: string }[] = []
    for (const i of data.inventory || []) {
      if (Number(i.stock) <= Number(i.reorderLevel || 0)) {
        out.push({ icon: 'box', page: 'inventory', tone: 'bg-red-50 text-red-800 ring-red-100', sev: 'bg-red-500',
          text: `${t(lang, 'lowFeed')}: ${i.item} (${n(Number(i.stock))} ${i.unit})` })
      }
    }
    for (const h of healthDue) {
      out.push({ icon: 'heart', page: 'health', tone: 'bg-amber-50 text-amber-900 ring-amber-100', sev: 'bg-amber-500',
        text: `${t(lang, 'vaccineDue')}: ${h.subject} — ${h.treatment} (${fmtDate(String(h.nextDue), lang, bnNum)})` })
    }
    for (const tk of todayTasks) {
      out.push({ icon: 'check', page: 'tasks', tone: 'bg-brand-50 text-brand-900 ring-brand-100', sev: 'bg-honey-500',
        text: `${String(tk.dueDate) < today ? t(lang, 'overdue') : t(lang, 'taskDue')}: ${tk.title} (${fmtDate(String(tk.dueDate), lang, bnNum)})` })
    }
    return out.slice(0, 7)
  }, [data, healthDue, todayTasks, lang, bnNum, today]) // eslint-disable-line react-hooks/exhaustive-deps

  const sectorLabel = (s: string) => {
    const o = SECTORS.find((x) => x.value === s)
    return o ? (lang === 'bn' ? o.bn : o.en) : s
  }
  const sectorTotal = sectors.reduce((s, x) => s + Math.max(x.profit, 0), 0)
  const bestSector = sectors.length ? [...sectors].sort((a, b) => b.profit - a.profit)[0] : null
  const margin = cur.income ? (cur.profit / cur.income) * 100 : 0
  const avgDaily = bounds.days ? cur.profit / bounds.days : 0
  const feedItems = (data.inventory || []).length

  const totalRecords = Object.values(data).reduce((sumRows, rows) => sumRows + (rows?.length || 0), 0)
  const isEmpty = totalRecords === 0
  const setupSteps = [
    { icon: 'settings', label: t(lang, 'setupFarm'), page: 'settings', done: Boolean(state.settings.phone.trim()) },
    { icon: 'users', label: t(lang, 'setupInvestor'), page: 'investors', done: (data.investors || []).length > 0 },
    { icon: 'cow', label: t(lang, 'setupLivestock'), page: 'cattle', done: (data.cattle || []).length + (data.poultry || []).length + (data.goats || []).length > 0 },
    { icon: 'coins', label: t(lang, 'setupMoney'), page: 'income', done: (data.income || []).length + (data.expenses || []).length > 0 },
  ]

  const quick = canEdit ? [
    { page: 'income', icon: 'trendUp', bn: 'আয় যোগ', en: 'Add income', tile: 'from-clay-400 to-brand-700' },
    { page: 'expenses', icon: 'trendDown', bn: 'ব্যয় যোগ', en: 'Add expense', tile: 'from-honey-300 to-honey-600' },
    { page: 'sales', icon: 'tag', bn: 'বেচা যোগ', en: 'Add sale', tile: 'from-clay-300 to-clay-600' },
    { page: 'purchases', icon: 'cart', bn: 'কেনা যোগ', en: 'Add purchase', tile: 'from-honey-500 to-brand-700' },
    { page: 'production', icon: 'milk', bn: 'উৎপাদন', en: 'Production', tile: 'from-stone-500 to-brand-800' },
    { page: 'tasks', icon: 'check', bn: 'কাজ', en: 'Tasks', tile: 'from-brand-500 to-brand-900' },
  ] : [
    { page: 'income', icon: 'trendUp', bn: 'আয় দেখুন', en: 'View income', tile: 'from-clay-400 to-brand-700' },
    { page: 'expenses', icon: 'trendDown', bn: 'ব্যয় দেখুন', en: 'View expenses', tile: 'from-honey-300 to-honey-600' },
    { page: 'sales', icon: 'tag', bn: 'বেচা দেখুন', en: 'View sales', tile: 'from-clay-300 to-clay-600' },
    { page: 'purchases', icon: 'cart', bn: 'কেনা দেখুন', en: 'View purchases', tile: 'from-honey-500 to-brand-700' },
    { page: 'production', icon: 'milk', bn: 'উৎপাদন', en: 'Production', tile: 'from-stone-500 to-brand-800' },
    { page: 'reports', icon: 'chart', bn: 'রিপোর্ট', en: 'Reports', tile: 'from-brand-500 to-brand-900' },
  ]

  const heroKpis: {
    icon: string; label: string; raw: number; sub: ReactNode; tile: string; color: string
    spark: number[]; page: string; change?: ReactNode
  }[] = [
    { icon: 'coins', label: t(lang, 'netProfit'), raw: cur.profit, tile: 'from-brand-500 to-brand-950', color: '#9A3412', page: 'reports',
      spark: buckets.map((b) => b.profit),
      sub: <>{t(lang, 'profitMargin')} {n(margin, 1)}%</>,
      change: range !== 'all' ? <ChangePill cur={cur.profit} prev={prev.profit} lang={lang} bnNum={bnNum} /> : null },
    { icon: 'trendUp', label: t(lang, 'totalIncome'), raw: cur.income, tile: 'from-clay-400 to-brand-700', color: '#C2410C', page: 'income',
      spark: buckets.map((b) => b.income),
      sub: <>{t(lang, 'avgDailyProfit')} {cmp(avgDaily)}</>,
      change: range !== 'all' ? <ChangePill cur={cur.income} prev={prev.income} lang={lang} bnNum={bnNum} /> : null },
    { icon: 'trendDown', label: t(lang, 'totalExpense'), raw: cur.expense, tile: 'from-honey-300 to-honey-700', color: '#B45309', page: 'expenses',
      spark: buckets.map((b) => b.expense),
      sub: expenseByCat[0] ? <>{expenseByCat[0].label} {cmp(expenseByCat[0].value)}</> : <>{t(lang, 'expense')}</>,
      change: range !== 'all' ? <ChangePill cur={cur.expense} prev={prev.expense} invert lang={lang} bnNum={bnNum} /> : null },
    { icon: 'wallet', label: t(lang, 'cashBalance'), raw: tot.cash, tile: 'from-stone-600 to-brand-950', color: '#57534E', page: 'investments',
      spark: buckets.map((b) => b.cumulative),
      sub: <>{t(lang, 'totalInvestment')} {cmp(tot.investment)}</>,
      change: bestSector ? <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-extrabold text-brand-800">{t(lang, 'bestSector')}: {sectorLabel(bestSector.sector)}</span> : null },
  ]

  const secondary = [
    { icon: 'users', label: t(lang, 'totalInvestment'), value: mny(tot.investment), page: 'investments',
      sub: `${t(lang, 'investmentInRange')} ${cmp(cur.invested)} · ${n((data.investors || []).length)} ${t(lang, 'investors')}` },
    { icon: 'pie', label: t(lang, 'pendingPayout'), value: mny(tot.distributedPending), page: 'distributions',
      sub: `${t(lang, 'profitPaid')} ${cmp(tot.distributedPaid)}` },
    { icon: 'cow', label: t(lang, 'livestockTotal'), value: n(tot.livestock), page: 'cattle',
      sub: t(lang, 'totalLivestockSub') },
    { icon: 'box', label: t(lang, 'feedStock'), value: `${n(Math.round(tot.feedKg))} ${t(lang, 'kg')}`, page: 'inventory',
      sub: `${n(feedItems)} ${t(lang, 'feedItems')}` },
  ]

  const invVsPayoutMax = Math.max(tot.investment, tot.distributedPaid + tot.distributedPending, 1)

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* hero */}
      <section className="dark-panel grad-border rise relative overflow-hidden rounded-[2rem] shadow-2xl shadow-brand-950/35">
        <Farm3DDeferred className="h-[20rem] w-full min-[400px]:h-[22.5rem] sm:h-[25rem] lg:h-[26rem]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#141110]/85 via-transparent to-transparent [background-size:100%_52%] [background-repeat:no-repeat] [background-position:top]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 p-4 text-white sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-honey-300 ring-1 ring-white/20 backdrop-blur">
                <span className="live-dot h-2 w-2 rounded-full bg-honey-400" />
                {t(lang, 'commandCenter')} · {clock.time}
              </p>
              <h1 className="font-display mt-2.5 text-[1.55rem] font-black leading-tight tracking-tight min-[400px]:text-3xl sm:text-[2.6rem]">
                {greeting} · <span className="text-gradient-brand">{farmDisplayName(state.settings.farmName)}</span>
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-stone-100/85">
                <span className="inline-flex items-center gap-1.5"><Icon name="calendar" size={15} className="text-honey-300" />{clock.date}</span>
                {state.settings.address && (
                  <span className="inline-flex items-center gap-1.5"><Icon name="mapPin" size={15} className="text-honey-300" />{state.settings.address}</span>
                )}
              </p>
            </div>
            <div className="glass grad-border hidden rounded-3xl px-5 py-4 text-right sm:block">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-stone-200/70">{t(lang, 'netProfit')} · {t(lang, RANGES.find((r) => r.key === range)!.label)}</p>
              <p className="tnum mt-0.5 text-3xl font-extrabold tracking-tight">
                <CountUp value={cur.profit} format={mny} />
              </p>
              <p className="mt-1 text-xs font-bold text-stone-200/80">
                {t(lang, 'todayMilk')} {n(tot.todayMilk)}{t(lang, 'litre')} · {t(lang, 'todayEggs')} {n(tot.todayEggs)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* quick actions — immediately under the 3D hero card.
          Mobile: 3 columns x 2 rows grid (no horizontal scroll);
          desktop: 6 columns in one row. Admin sees add-actions,
          everyone else view-actions (permission logic unchanged). */}
      <section className="no-print rise grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3" aria-label={t(lang, 'quickAdd')}>
        {quick.map((q) => (
          <button key={q.page} onClick={() => go(q.page)}
            className="card card-hover group flex min-h-[5.2rem] flex-col items-center justify-center gap-2 px-2 py-3 text-center active:scale-95">
            <span className={`grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition group-hover:scale-110 ${q.tile}`}>
              <Icon name={q.icon} size={19} />
            </span>
            <span className="text-[12.5px] font-extrabold leading-tight text-brand-950">{lang === 'bn' ? q.bn : q.en}</span>
          </button>
        ))}
      </section>

      {/* range filter + print */}
      <div className="no-print rise flex items-center gap-2">
        <div className="scrollbar-none -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-0.5" role="tablist" aria-label={t(lang, 'periodLabel')}>
          {RANGES.map((r) => (
            <button key={r.key} role="tab" aria-selected={range === r.key} onClick={() => setRange(r.key)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-extrabold transition active:scale-95 ${
                range === r.key
                  ? 'bg-gradient-to-b from-brand-600 to-brand-900 text-white shadow-lg shadow-brand-900/30'
                  : 'bg-white/85 text-brand-900 ring-1 ring-brand-900/10 hover:bg-brand-50'
              }`}>
              {t(lang, r.label)}
            </button>
          ))}
        </div>
        <button onClick={() => window.print()} aria-label={t(lang, 'printSummary')}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/85 px-3.5 text-sm font-extrabold text-brand-900 ring-1 ring-brand-900/10 transition hover:bg-brand-50 active:scale-95">
          <Icon name="printer" size={16} />
          <span className="hidden sm:inline">{t(lang, 'print')}</span>
        </button>
      </div>
      <p className="-mt-3 text-[13px] font-semibold text-stone-500" aria-live="polite">
        {t(lang, 'commandSub')} · {range === 'all' ? t(lang, 'rangeAll') : `${fmtDate(bounds.from, lang, bnNum)} — ${fmtDate(bounds.to, lang, bnNum)}`}
      </p>

      {isEmpty && canEdit && (
        <section className="card rise overflow-hidden p-5 sm:p-7" aria-label={t(lang, 'setupTitle')}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-black tracking-tight text-brand-950 sm:text-2xl">{t(lang, 'setupTitle')}</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone-500">{t(lang, 'setupSub')}</p>
            </div>
            <span className="rounded-full bg-brand-50 px-3.5 py-1.5 text-xs font-extrabold text-brand-700 ring-1 ring-brand-100">
              {farmDisplayName(state.settings.farmName)} · bishwasagro.com
            </span>
          </div>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {setupSteps.map((step, i) => (
              <li key={step.page}>
                <button onClick={() => go(step.page)}
                  className="group flex h-full w-full flex-col items-start gap-3 rounded-3xl bg-cream p-4 text-left ring-1 ring-[#E2D8C9] transition hover:-translate-y-0.5 hover:bg-brand-50 hover:shadow-md active:scale-[.98]">
                  <span className="flex w-full items-center justify-between">
                    <span className={`grid h-10 w-10 place-items-center rounded-2xl text-white shadow-md ${step.done ? 'bg-gradient-to-br from-honey-400 to-honey-600' : 'bg-gradient-to-br from-brand-400 to-brand-700'}`}>
                      <Icon name={step.done ? 'check' : step.icon} size={18} />
                    </span>
                    <span className="text-xs font-extrabold text-stone-400">{step.done ? t(lang, 'setupDone') : `${i + 1}`}</span>
                  </span>
                  <span className="text-sm font-extrabold leading-snug text-stone-800">{step.label}</span>
                  <span className="mt-auto inline-flex items-center gap-1 text-[13px] font-extrabold text-brand-600">
                    {t(lang, 'viewAll')} <Icon name="arrowRight" size={14} className="transition group-hover:translate-x-0.5" />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
      {isEmpty && !canEdit && (
        <section className="card rise px-5 py-6 text-center sm:px-7" role="status">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Icon name="eye" size={22} />
          </span>
          <p className="font-display text-lg font-black text-brand-950">{t(lang, 'noDataView')}</p>
        </section>
      )}

      {/* hero KPI */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="KPI">
        {heroKpis.map((k, i) => (
          <button key={k.label} onClick={() => go(k.page)}
            className={`card card-hover rise rise-${i + 1} group relative overflow-hidden p-4 text-left active:scale-[.98] sm:p-5`}>
            <span className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full opacity-[.13] blur-xl transition group-hover:opacity-25" style={{ background: k.color }} />
            <div className="relative flex items-start justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-stone-500 sm:text-xs">{k.label}</p>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition group-hover:scale-110 group-hover:-rotate-6 ${k.tile}`}>
                <Icon name={k.icon} size={19} />
              </span>
            </div>
            <p className="relative mt-2 break-words text-[1.3rem] font-extrabold leading-none tracking-tight text-brand-950 sm:text-[1.65rem]">
              <CountUp value={k.raw} format={mny} />
            </p>
            <div className="relative mt-2.5 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-stone-500">{k.sub}</p>
                {k.change && <p className="mt-1.5">{k.change}</p>}
              </div>
              <span className="hidden min-[420px]:block"><Sparkline data={k.spark} color={k.color} width={80} height={30} /></span>
            </div>
          </button>
        ))}
      </section>

      {/* secondary strip */}
      <section className="card rise grid grid-cols-2 divide-brand-900/[.06] max-lg:gap-y-1 lg:grid-cols-4 lg:divide-x" aria-label={t(lang, 'farmOverview')}>
        {secondary.map((s) => (
          <button key={s.label} onClick={() => go(s.page)}
            className="group flex items-center gap-3 rounded-3xl px-4 py-4 text-left transition hover:bg-brand-50/70 active:scale-[.98] sm:px-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:scale-105">
              <Icon name={s.icon} size={20} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-extrabold uppercase tracking-wide text-stone-500">{s.label}</span>
              <span className="tnum block truncate text-lg font-extrabold tracking-tight text-brand-950">{s.value}</span>
              <span className="block truncate text-xs font-semibold text-stone-500">{s.sub}</span>
            </span>
          </button>
        ))}
      </section>

      {/* finance bento: combo + sector donut */}
      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise overflow-hidden p-5 sm:p-6 xl:col-span-2">
          <SectionHead icon="chart" title={t(lang, 'financeOverview')} action={t(lang, 'reports')} onAction={() => go('reports')} />
          <ComboChart
            labels={{ income: t(lang, 'income'), expense: t(lang, 'expense'), profit: t(lang, 'profit') }}
            format={cmp}
            data={buckets.map((b) => ({ label: bucketLabel(b.key), income: b.income, expense: b.expense, profit: b.profit }))} />
          {buckets.every((b) => b.income === 0 && b.expense === 0) && <EmptyNote text={t(lang, 'emptyChart')} />}
        </article>

        <article className="card rise rise-1 p-5 sm:p-6">
          <SectionHead icon="pie" title={t(lang, 'sectorProfit')} />
          <div className="flex flex-col items-center gap-5">
            <Donut size={168} thickness={24}
              segments={sectors.map((s) => ({ label: sectorLabel(s.sector), value: Math.max(s.profit, 0), color: SECTOR_COLORS[s.sector] || '#9A3412' }))}
              centerTop={cmp(sectorTotal)} centerBottom={t(lang, 'netProfit')} />
            <ul className="w-full space-y-2">
              {sectors.length === 0 && <li><EmptyNote text={t(lang, 'noDataView')} /></li>}
              {sectors.map((s) => (
                <li key={s.sector} className="flex items-center gap-2.5 rounded-2xl bg-cream/80 px-3.5 py-2.5 ring-1 ring-brand-900/[.05]">
                  <span className="h-3 w-3 shrink-0 rounded-[5px]" style={{ background: SECTOR_COLORS[s.sector] || '#9A3412' }} />
                  <span className="flex-1 text-sm font-bold text-stone-700">{sectorLabel(s.sector)}</span>
                  <span className="text-xs font-extrabold text-stone-400">
                    {sectorTotal ? `${n(Math.round((Math.max(s.profit, 0) / sectorTotal) * 100))}%` : '—'}
                  </span>
                  <span className={`tnum text-sm font-extrabold ${s.profit < 0 ? 'text-red-600' : 'text-brand-900'}`}>{mny(s.profit)}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </section>

      {/* cumulative + production */}
      <section className="grid gap-5 xl:grid-cols-2">
        <article className="card rise overflow-hidden p-5 sm:p-6">
          <SectionHead icon="trendUp" title={t(lang, 'cumulativeProfit')} action={t(lang, 'viewAll')} onAction={() => go('reports')} />
          <AreaChart color="#C2410C" height={232}
            data={buckets.map((b) => ({ label: bucketLabel(b.key), a: b.cumulative }))} />
          {buckets.every((b) => b.cumulative === 0) && <EmptyNote text={t(lang, 'emptyChart')} />}
        </article>

        <article className="card rise rise-1 overflow-hidden p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-900 text-honey-300 shadow-md shadow-brand-900/25">
              <Icon name="milk" size={19} />
            </span>
            <h2 className="font-display min-w-0 flex-1 truncate text-lg font-black tracking-tight text-brand-950 sm:text-xl">{t(lang, 'productionTrend')}</h2>
            <div className="no-print flex shrink-0 rounded-full bg-brand-950/[.06] p-1 text-xs font-extrabold ring-1 ring-brand-900/10" role="group" aria-label={t(lang, 'productionTrend')}>
              {([14, 30] as const).map((d) => (
                <button key={d} onClick={() => setProdDays(d)} aria-pressed={prodDays === d}
                  className={`min-h-9 rounded-full px-3 transition active:scale-95 ${prodDays === d ? 'bg-gradient-to-b from-brand-700 to-brand-950 text-white shadow' : 'text-brand-800 hover:bg-white/70'}`}>
                  {d === 14 ? t(lang, 'last14Days') : t(lang, 'last30Days')}
                </button>
              ))}
            </div>
          </div>
          <ProductionChart
            labels={{ milk: t(lang, 'milkShort'), eggs: t(lang, 'eggShort') }}
            formatNum={(v) => n(v)}
            data={prod.map((p) => ({ label: dayLabel(p.date), milk: p.milk, eggs: p.eggs }))} />
          <div className="mt-2 grid grid-cols-2 gap-3 text-center">
            <p className="rounded-2xl bg-brand-50 px-3 py-2.5 text-sm font-bold text-brand-900 ring-1 ring-brand-100">
              {t(lang, 'milkPerDayAvg')}: <span className="tnum font-extrabold">{n(prodDays ? prod.reduce((s, p) => s + p.milk, 0) / prodDays : 0, 1)} {t(lang, 'litre')}</span>
            </p>
            <p className="rounded-2xl bg-amber-50 px-3 py-2.5 text-sm font-bold text-amber-900 ring-1 ring-amber-100">
              {t(lang, 'eggsPerDayAvg')}: <span className="tnum font-extrabold">{n(Math.round(prodDays ? prod.reduce((s, p) => s + p.eggs, 0) / prodDays : 0))}</span>
            </p>
          </div>
          {prod.every((p) => p.milk === 0 && p.eggs === 0) && <div className="mt-3"><EmptyNote text={t(lang, 'emptyChart')} /></div>}
        </article>
      </section>

      {/* expense breakdown + investment vs payout */}
      <section className="grid gap-5 xl:grid-cols-2">
        <article className="card rise p-5 sm:p-6">
          <SectionHead icon="trendDown" title={t(lang, 'expenseBreakdown')} action={t(lang, 'viewAll')} onAction={() => go('expenses')} />
          {expenseByCat.length === 0 ? <EmptyNote text={t(lang, 'noDataView')} /> : (
            <>
              <HBars format={mny} data={expenseByCat} />
              <p className="mt-4 text-xs font-semibold text-stone-500">
                {expenseByCat[0].label}: {cur.expense ? n(Math.round((expenseByCat[0].value / cur.expense) * 100)) : 0}% {t(lang, 'shareOfExpense')}
              </p>
            </>
          )}
        </article>

        <article className="card rise rise-1 p-5 sm:p-6">
          <SectionHead icon="coins" title={t(lang, 'investmentVsPayout')} action={t(lang, 'viewAll')} onAction={() => go('investments')} />
          <div className="space-y-5">
            {[
              { label: t(lang, 'totalInvestment'), value: tot.investment, grad: 'linear-gradient(90deg,#E8A87C,#C2410C)' },
              { label: t(lang, 'payoutPaid'), value: tot.distributedPaid, grad: 'linear-gradient(90deg,#FCD34D,#B45309)' },
              { label: t(lang, 'pendingPayout'), value: tot.distributedPending, grad: 'linear-gradient(90deg,#A8A29E,#57534E)' },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-bold text-stone-700">{row.label}</span>
                  <span className="tnum font-extrabold text-brand-950">{mny(row.value)}</span>
                </div>
                <div className="h-4 overflow-hidden rounded-full bg-brand-950/[.06] shadow-inner">
                  <div className="h-full rounded-full transition-[width] duration-1000"
                    style={{ width: `${Math.max((row.value / invVsPayoutMax) * 100, row.value ? 2 : 0)}%`, background: row.grad }} />
                </div>
              </div>
            ))}
            <p className="rounded-2xl bg-cream px-4 py-3 text-sm font-semibold text-stone-600 ring-1 ring-[#E2D8C9]">
              {t(lang, 'roi')}: <span className="tnum font-extrabold text-brand-900">
                {tot.investment ? `${n(((tot.distributedPaid + tot.distributedPending) / tot.investment) * 100, 1)}%` : '—'}
              </span>
              {' · '}{t(lang, 'investmentInRange')}: <span className="tnum font-extrabold text-brand-900">{mny(cur.invested)}</span>
            </p>
          </div>
        </article>
      </section>

      {/* livestock overview */}
      <section className="card rise p-5 sm:p-6">
        <SectionHead icon="cow" title={t(lang, 'livestockOverview')} action={t(lang, 'viewAll')} onAction={() => go('cattle')} />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {livestock.map((l) => (
            <button key={l.label} onClick={() => go(l.page)}
              className="group rounded-3xl bg-cream/80 p-4 text-left ring-1 ring-brand-900/[.06] transition hover:-translate-y-0.5 hover:bg-brand-50 hover:shadow-md active:scale-[.98]">
              <span className="flex items-center justify-between gap-2">
                <span className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md transition group-hover:scale-110 ${l.tile}`}>
                  <Icon name={l.icon} size={21} />
                </span>
                <span className="tnum text-2xl font-extrabold tracking-tight text-brand-950">
                  <CountUp value={l.count} format={(v) => n(Math.round(v))} />
                  <span className="ml-1 text-xs font-bold text-stone-500">{l.unit}</span>
                </span>
              </span>
              <span className="mt-2.5 block text-sm font-extrabold text-brand-950">{l.label}</span>
              <span className="mt-0.5 block text-xs font-semibold leading-relaxed text-stone-500">{l.sub}</span>
              <span className="mt-3 block h-2 overflow-hidden rounded-full bg-brand-950/[.07]">
                <span className="block h-full rounded-full bg-gradient-to-r from-honey-400 to-brand-600 transition-[width] duration-1000"
                  style={{ width: `${Math.round(Math.min(l.frac, 1) * 100)}%` }} />
              </span>
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-stone-500">
              <Icon name="heart" size={16} className="text-brand-600" /> {t(lang, 'healthDue')}
            </h3>
            {healthDue.length === 0 ? <EmptyNote text={t(lang, 'noAlerts')} /> : (
              <ul className="space-y-2">
                {healthDue.map((h) => (
                  <li key={h.id}>
                    <button onClick={() => go('health')}
                      className="flex w-full items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-left ring-1 ring-amber-100 transition hover:shadow-md active:scale-[.98]">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-extrabold text-amber-950">{String(h.subject)} — {String(h.treatment)}</span>
                        <span className="block text-xs font-semibold text-amber-800/80">{fmtDate(String(h.nextDue), lang, bnNum)} · {relDay(String(h.nextDue))}</span>
                      </span>
                      <Icon name="chevronRight" size={16} className="shrink-0 text-amber-700/60" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-stone-500">
              <Icon name="box" size={16} className="text-brand-600" /> {t(lang, 'feedWatch')}
            </h3>
            {feedWatch.length === 0 ? <EmptyNote text={t(lang, 'noDataView')} /> : (
              <ul className="space-y-3">
                {feedWatch.map((i) => {
                  const stock = Number(i.stock) || 0
                  const reorder = Number(i.reorderLevel) || 0
                  const frac = reorder ? Math.min(stock / (reorder * 2), 1) : 1
                  const low = stock <= reorder
                  return (
                    <li key={i.id}>
                      <button onClick={() => go('inventory')} className="w-full rounded-2xl bg-cream/80 px-4 py-3 text-left ring-1 ring-brand-900/[.05] transition hover:bg-brand-50 active:scale-[.98]">
                        <span className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate font-extrabold text-stone-800">{String(i.item)}</span>
                          <span className={`tnum shrink-0 font-extrabold ${low ? 'text-red-600' : 'text-brand-900'}`}>
                            {n(stock)} {String(i.unit)} {t(lang, 'stockLeft')}
                          </span>
                        </span>
                        <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-brand-950/[.07]">
                          <span className={`block h-full rounded-full transition-[width] duration-1000 ${low ? 'bg-gradient-to-r from-red-400 to-red-600' : 'bg-gradient-to-r from-honey-400 to-brand-600'}`}
                            style={{ width: `${Math.max(frac * 100, 2)}%` }} />
                        </span>
                        <span className="mt-1 block text-xs font-semibold text-stone-500">
                          {t(lang, 'reorderAt')} {n(reorder)} {String(i.unit)}{low ? ` · ${t(lang, 'lowFeed')}` : ` · ${t(lang, 'healthyStock')}`}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* investor summary */}
      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise overflow-hidden p-5 sm:p-6 xl:col-span-2">
          <SectionHead icon="users" title={t(lang, 'investorSummary')} action={t(lang, 'investorPanel')} onAction={() => go('investor')} />
          {invStats.length === 0 ? <EmptyNote text={t(lang, 'noDataView')} /> : role === 'investor' && myStat ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: t(lang, 'myInvestment'), value: mny(myStat.invested) },
                { label: t(lang, 'myShare'), value: `${n(myStat.sharePct, 1)}%` },
                { label: t(lang, 'profitEarned'), value: mny(myStat.earned) },
                { label: t(lang, 'pending'), value: mny(myStat.pending) },
              ].map((s) => (
                <div key={s.label} className="rounded-3xl bg-cream/80 px-4 py-4 ring-1 ring-brand-900/[.05]">
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-stone-500">{s.label}</p>
                  <p className="tnum mt-1 truncate text-lg font-extrabold text-brand-950">{s.value}</p>
                </div>
              ))}
              <p className="col-span-full text-sm font-semibold text-stone-500">
                {String(myStat.investor.name)} · {t(lang, 'roi')} {n(myStat.roi, 1)}% · {t(lang, 'profitPaid')} {mny(myStat.paid)}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] text-sm">
                <thead>
                  <tr className="border-b border-brand-900/[.07] text-left text-[11px] font-extrabold uppercase tracking-wide text-stone-500">
                    <th className="pb-2.5 pr-3">{t(lang, 'investors')}</th>
                    <th className="pb-2.5 pr-3 text-right">{t(lang, 'invested')}</th>
                    <th className="pb-2.5 pr-3 text-right">{t(lang, 'sharePct')}</th>
                    <th className="pb-2.5 text-right">{t(lang, 'pending')}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...invStats].sort((a, b) => b.invested - a.invested).slice(0, 6).map((s) => (
                    <tr key={s.investor.id} className="border-b border-brand-900/[.04] last:border-0">
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-2.5 font-extrabold text-stone-800">
                          <Avatar name={String(s.investor.name)} size={32} />
                          <span className="truncate">{String(s.investor.name)}</span>
                        </span>
                      </td>
                      <td className="tnum py-2.5 pr-3 text-right font-bold text-brand-950">{mny(s.invested)}</td>
                      <td className="py-2.5 pr-3 text-right">
                        <span className="tnum rounded-full bg-brand-50 px-2.5 py-1 text-xs font-extrabold text-brand-800">{n(s.sharePct, 1)}%</span>
                      </td>
                      <td className={`tnum py-2.5 text-right font-extrabold ${s.pending > 0 ? 'text-amber-700' : 'text-stone-500'}`}>{mny(s.pending)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="card rise rise-1 p-5 sm:p-6">
          <SectionHead icon="pie" title={t(lang, 'upcomingPayouts')} action={t(lang, 'viewAll')} onAction={() => go('distributions')} />
          {upcomingPayouts.length === 0 ? <EmptyNote text={t(lang, 'noPayouts')} /> : (
            <ul className="space-y-2.5">
              {upcomingPayouts.map((d) => (
                <li key={d.id}>
                  <button onClick={() => go('distributions')}
                    className="flex w-full items-center gap-3 rounded-2xl bg-cream/80 px-4 py-3 text-left ring-1 ring-brand-900/[.05] transition hover:bg-brand-50 active:scale-[.98]">
                    <Avatar name={investorName(d.investorId)} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-stone-800">{investorName(d.investorId)}</span>
                      <span className="block text-xs font-semibold text-stone-500">{String(d.period)}</span>
                    </span>
                    <span className="tnum shrink-0 rounded-full bg-amber-100 px-3 py-1 text-sm font-extrabold text-amber-800">{mny(Number(d.payout) || 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      {/* activity + operations */}
      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise overflow-hidden xl:col-span-2">
          <div className="px-5 pt-5 sm:px-6">
            <SectionHead icon="clock" title={t(lang, 'recentTx')} action={t(lang, 'viewAll')} onAction={() => go('reports')} />
          </div>
          <ul className="relative px-3 pb-3 sm:px-4">
            <span className="absolute bottom-6 left-[2.35rem] top-2 w-px bg-gradient-to-b from-brand-200 via-honey-300 to-transparent sm:left-[2.6rem]" aria-hidden="true" />
            {activity.map((r) => (
              <li key={r.id} className="relative">
                <button className="flex w-full items-center gap-3.5 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-brand-50 active:scale-[.99]" onClick={() => go(r.page)}>
                  <span className={`z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-md ring-4 ring-white ${r.kind === 'in' ? 'bg-gradient-to-br from-clay-400 to-brand-700' : 'bg-gradient-to-br from-honey-300 to-honey-600'}`}>
                    <Icon name={r.icon} size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-stone-800">{r.label}</span>
                    <span className="block text-xs font-medium text-stone-500">{fmtDate(r.date, lang, bnNum)} · {relDay(r.date)}</span>
                  </span>
                  <span className={`tnum shrink-0 rounded-full px-3 py-1 text-sm font-extrabold ${r.kind === 'in' ? 'bg-success/10 text-success' : 'bg-amber-50 text-amber-700'}`}>
                    {r.kind === 'in' ? '+' : '−'}{mny(r.amount)}
                  </span>
                </button>
              </li>
            ))}
            {activity.length === 0 && <li className="px-3 py-10 text-center text-sm font-semibold text-stone-500">{canEdit ? t(lang, 'noData') : t(lang, 'noDataView')}</li>}
          </ul>
        </article>

        <div className="space-y-5">
          <article className="card rise rise-1 p-5 sm:p-6">
            <SectionHead icon="check" title={t(lang, 'todayTasks')} action={t(lang, 'viewAll')} onAction={() => go('tasks')} />
            {todayTasks.length === 0 ? <EmptyNote text={t(lang, 'noTasksToday')} /> : (
              <ul className="space-y-2">
                {todayTasks.map((tk) => (
                  <li key={tk.id}>
                    <button onClick={() => go('tasks')}
                      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition hover:shadow-md active:scale-[.98] ${
                        String(tk.dueDate) < today ? 'bg-red-50 ring-red-100' : 'bg-brand-50 ring-brand-100'}`}>
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${tk.priority === 'high' ? 'bg-red-500' : tk.priority === 'medium' ? 'bg-amber-500' : 'bg-stone-400'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-extrabold text-stone-800">{String(tk.title)}</span>
                        <span className="block text-xs font-semibold text-stone-500">
                          {String(tk.dueDate) < today ? `${t(lang, 'overdue')} · ` : ''}{fmtDate(String(tk.dueDate), lang, bnNum)}
                        </span>
                      </span>
                      <Icon name="chevronRight" size={16} className="shrink-0 text-stone-400" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="card rise rise-2 p-5 sm:p-6">
            <SectionHead icon="scale" title={t(lang, 'upcomingDues')} action={t(lang, 'viewAll')} onAction={() => go('loans')} />
            {dues.length === 0 ? <EmptyNote text={t(lang, 'noDues')} /> : (
              <ul className="space-y-2">
                {dues.map((l) => (
                  <li key={l.id}>
                    <button onClick={() => go('loans')}
                      className="flex w-full items-center gap-3 rounded-2xl bg-cream/80 px-4 py-3 text-left ring-1 ring-brand-900/[.05] transition hover:bg-brand-50 active:scale-[.98]">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-extrabold text-stone-800">{String(l.party)}</span>
                        <span className="block text-xs font-semibold text-stone-500">
                          {l.type === 'payable' ? t(lang, 'payable') : t(lang, 'receivable')}
                          {l.dueDate ? ` · ${t(lang, 'dueOn')} ${fmtDate(String(l.dueDate), lang, bnNum)} (${relDay(String(l.dueDate))})` : ''}
                        </span>
                      </span>
                      <span className={`tnum shrink-0 font-extrabold ${l.type === 'payable' ? 'text-red-600' : 'text-success'}`}>{mny(Number(l.amount) || 0)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="card rise rise-3 p-5 sm:p-6">
            <h2 className="font-display mb-4 flex items-center gap-2.5 text-lg font-black tracking-tight text-brand-950">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-honey-300 to-honey-600 text-white shadow-md">
                <Icon name="bell" size={17} />
              </span>
              {t(lang, 'alerts')}
              {alerts.length > 0 && <span className="tnum ml-auto rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-extrabold text-white shadow">{n(alerts.length)}</span>}
            </h2>
            {alerts.length === 0 ? (
              <div className="rounded-3xl bg-gradient-to-br from-brand-50 to-cream px-5 py-6 text-center ring-1 ring-brand-100">
                <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-clay-400 to-brand-700 text-white shadow-lg">
                  <Icon name="check" size={22} />
                </span>
                <p className="text-sm font-bold text-brand-900">{t(lang, 'noAlerts')}</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {alerts.map((a, i) => (
                  <li key={i}>
                    <button className={`flex w-full items-start gap-3 rounded-2xl px-4 py-3.5 text-left text-sm font-bold ring-1 transition hover:-translate-y-0.5 hover:shadow-md active:scale-[.98] ${a.tone}`} onClick={() => go(a.page)}>
                      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${a.sev} shadow`} />
                      <Icon name={a.icon} size={17} className="mt-0.5 shrink-0" />
                      <span className="leading-snug">{a.text}</span>
                      <Icon name="chevronRight" size={15} className="ml-auto mt-0.5 shrink-0 opacity-50" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </section>
    </div>
  )
}
