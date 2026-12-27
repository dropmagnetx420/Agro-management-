import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { farmDisplayName, fmtDate, money, monthLabel, num, ownerDisplayName, todayISO } from '../lib/format'
import { monthlyPL, sectorPL, totals } from '../lib/calc'
import { SECTORS } from '../lib/entityMeta'
import { BarChart } from './Charts'
import Icon from './Icon'
import { CountUp, Donut, Sparkline, TrendPill } from './ui'
import Farm3DDeferred from './Farm3DDeferred'


const SECTOR_COLORS: Record<string, string> = {
  cattle: '#C2410C', poultry: '#F59E0B', goat: '#C4633F', crop: '#C4633F', fish: '#78716C', other: '#92400E',
}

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

export default function Dashboard({ go }: { go: (page: string) => void }) {
  const { state, lang, canEdit } = useStore()
  const bnNum = state.settings.bnNumerals
  const today = todayISO()
  const data = state.data
  const tot = useMemo(() => totals(data, today), [data, today])
  const months = useMemo(() => monthlyPL(data, 12), [data])
  const sectors = useMemo(() => sectorPL(data), [data])
  const clock = useClock(lang, bnNum)
  const greeting = clock.hour < 12 ? t(lang, 'goodMorning') : clock.hour < 17 ? t(lang, 'goodAfternoon') : t(lang, 'goodEvening')
  const thisMonth = months[months.length - 1]
  const lastMonth = months[months.length - 2]
  const trend = (cur: number, prev: number) => (prev ? ((cur - prev) / Math.abs(prev)) * 100 : 0)

  const kpis = [
    { icon: 'trendUp', label: t(lang, 'totalIncome'), raw: tot.income, fmt: (v: number) => money(v, lang, bnNum), sub: `${t(lang, 'thisMonth')}: ${money(thisMonth?.income || 0, lang, bnNum)}`, tile: 'from-clay-400 to-brand-700', spark: months.map((m) => m.income), color: '#C2410C', trend: trend(thisMonth?.income || 0, lastMonth?.income || 0), page: 'income' },
    { icon: 'trendDown', label: t(lang, 'totalExpense'), raw: tot.expense, fmt: (v: number) => money(v, lang, bnNum), sub: `${t(lang, 'thisMonth')}: ${money(thisMonth?.expense || 0, lang, bnNum)}`, tile: 'from-honey-300 to-honey-600', spark: months.map((m) => m.expense), color: '#B45309', trend: trend(thisMonth?.expense || 0, lastMonth?.expense || 0), page: 'expenses' },
    { icon: 'coins', label: t(lang, 'netProfit'), raw: tot.profit, fmt: (v: number) => money(v, lang, bnNum), sub: `${t(lang, 'thisMonth')}: ${money(thisMonth?.profit || 0, lang, bnNum)}`, tile: 'from-brand-500 to-brand-900', spark: months.map((m) => m.profit), color: '#9A3412', trend: trend(thisMonth?.profit || 0, lastMonth?.profit || 0), page: 'reports' },
    { icon: 'wallet', label: t(lang, 'cashBalance'), raw: tot.cash, fmt: (v: number) => money(v, lang, bnNum), sub: `${t(lang, 'totalInvestment')}: ${money(tot.investment, lang, bnNum)}`, tile: 'from-clay-300 to-clay-600', spark: months.map((m) => m.profit), color: '#B45309', trend: null, page: 'investments' },
    { icon: 'cow', label: t(lang, 'cattleCount'), raw: tot.cattle, fmt: (v: number) => `${num(Math.round(v), lang, bnNum)} ${t(lang, 'heads')}`, sub: `${t(lang, 'todayMilk')}: ${num(tot.todayMilk, lang, bnNum)} ${t(lang, 'litre')}`, tile: 'from-stone-500 to-brand-800', spark: null, color: '#78716C', trend: null, page: 'cattle' },
    { icon: 'egg', label: t(lang, 'poultryCount'), raw: tot.poultry, fmt: (v: number) => `${num(Math.round(v), lang, bnNum)} ${t(lang, 'pieces')}`, sub: `${t(lang, 'todayEggs')}: ${num(tot.todayEggs, lang, bnNum)} ${t(lang, 'pieces')}`, tile: 'from-honey-300 to-honey-700', spark: null, color: '#B45309', trend: null, page: 'poultry' },
    { icon: 'users', label: t(lang, 'investors'), raw: (data.investors || []).length, fmt: (v: number) => num(Math.round(v), lang, bnNum), sub: `${t(lang, 'profitPending')}: ${money(tot.distributedPending, lang, bnNum)}`, tile: 'from-honey-500 to-brand-700', spark: null, color: '#78716C', trend: null, page: 'investor' },
    { icon: 'goat', label: t(lang, 'goatCount'), raw: tot.goats, fmt: (v: number) => `${num(Math.round(v), lang, bnNum)} ${t(lang, 'heads')}`, sub: `${t(lang, 'duckCount')}: ${num(tot.ducks, lang, bnNum)} · ${t(lang, 'feedStock')}: ${num(Math.round(tot.feedKg), lang, bnNum)} ${t(lang, 'kg')}`, tile: 'from-clay-400 to-brand-800', spark: null, color: '#C4633F', trend: null, page: 'goats' },
  ]

  const recent = useMemo(() => {
    const rows = [
      ...(data.income || []).map((r) => ({ id: r.id, date: String(r.date), label: String(r.source), amount: Number(r.amount), kind: 'in' as const, page: 'income' })),
      ...(data.expenses || []).map((r) => ({ id: r.id, date: String(r.date), label: String(r.note || r.category), amount: Number(r.amount), kind: 'out' as const, page: 'expenses' })),
      ...(data.sales || []).map((r) => ({ id: r.id, date: String(r.date), label: String(r.item), amount: Number(r.amount), kind: 'in' as const, page: 'sales' })),
    ]
    return rows.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  }, [data])

  const alerts = useMemo(() => {
    const out: { icon: string; text: string; page: string; tone: string; sev: string }[] = []
    const soon = new Date(); soon.setDate(soon.getDate() + 7)
    const soonISO = soon.toISOString().slice(0, 10)
    for (const i of data.inventory || []) {
      if (Number(i.stock) <= Number(i.reorderLevel || 0)) {
        out.push({ icon: 'box', page: 'inventory', tone: 'bg-red-50 text-red-800 ring-red-100', sev: 'bg-red-500',
          text: `${t(lang, 'lowFeed')}: ${i.item} (${num(Number(i.stock), lang, bnNum)} ${i.unit})` })
      }
    }
    for (const h of data.health || []) {
      if (h.nextDue && String(h.nextDue) <= soonISO) {
        out.push({ icon: 'heart', page: 'health', tone: 'bg-amber-50 text-amber-900 ring-amber-100', sev: 'bg-amber-500',
          text: `${t(lang, 'vaccineDue')}: ${h.subject} — ${h.treatment} (${fmtDate(String(h.nextDue), lang, bnNum)})` })
      }
    }
    for (const task of data.tasks || []) {
      if (task.status !== 'done' && task.dueDate && String(task.dueDate) <= soonISO) {
        out.push({ icon: 'check', page: 'tasks', tone: 'bg-brand-50 text-brand-900 ring-brand-100', sev: 'bg-honey-500',
          text: `${t(lang, 'taskDue')}: ${task.title} (${fmtDate(String(task.dueDate), lang, bnNum)})` })
      }
    }
    return out.slice(0, 7)
  }, [data, lang, bnNum])

  const sectorLabel = (s: string) => {
    const o = SECTORS.find((x) => x.value === s)
    return o ? (lang === 'bn' ? o.bn : o.en) : s
  }
  const sectorTotal = sectors.reduce((s, x) => s + Math.max(x.profit, 0), 0)

  const totalRecords = Object.values(data).reduce((sum, rows) => sum + (rows?.length || 0), 0)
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

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* hero */}
      <section className="dark-panel grad-border rise relative overflow-hidden rounded-[2rem] shadow-2xl shadow-brand-950/35">
        <Farm3DDeferred className="h-[17.5rem] w-full min-[400px]:h-[19rem] sm:h-[24rem]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141110]/95 via-[#141110]/15 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 text-white sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-honey-300 ring-1 ring-white/20 backdrop-blur">
                <span className="live-dot h-2 w-2 rounded-full bg-honey-400" />
                {t(lang, 'liveOverview')} · {clock.time}
              </p>
              <h1 className="font-display mt-2.5 text-[1.65rem] font-black leading-tight tracking-tight min-[400px]:text-3xl sm:mt-3 sm:text-5xl">
                {greeting}, <span className="text-gradient-brand">{ownerDisplayName(state.settings.owner)}</span>
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-stone-100/85">
                <span className="inline-flex items-center gap-1.5"><Icon name="calendar" size={15} className="text-honey-300" />{clock.date}</span>
                <span className="inline-flex items-center gap-1.5"><Icon name="mapPin" size={15} className="text-honey-300" />{state.settings.address}</span>
              </p>
            </div>
            <div className="glass grad-border hidden rounded-3xl px-5 py-4 text-right sm:block">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-stone-200/70">{t(lang, 'netProfit')}</p>
              <p className="tnum mt-0.5 text-3xl font-extrabold tracking-tight">
                <CountUp value={tot.profit} format={(v) => money(v, lang, bnNum)} />
              </p>
              <p className="mt-1 text-xs font-bold text-stone-200/80">
                {t(lang, 'todayMilk')} {num(tot.todayMilk, lang, bnNum)}{t(lang, 'litre')} · {t(lang, 'todayEggs')} {num(tot.todayEggs, lang, bnNum)}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-extrabold sm:text-[13px]">
            <span className="glass rounded-full px-3.5 py-1.5">{t(lang, 'cashBalance')}: {money(tot.cash, lang, bnNum)}</span>
            <span className="glass rounded-full px-3.5 py-1.5">{t(lang, 'cattleCount')} {num(tot.cattle, lang, bnNum)} · {t(lang, 'poultryCount')} {num(tot.poultry, lang, bnNum)} · {t(lang, 'goatCount')} {num(tot.goats, lang, bnNum)}</span>
            <span className="glass rounded-full px-3.5 py-1.5">{t(lang, 'totalInvestment')}: {money(tot.investment, lang, bnNum)}</span>
          </div>
        </div>
      </section>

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

      {/* quick actions */}
      <section className="no-print rise rise-1 grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3" aria-label={t(lang, 'quickAdd')}>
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

      {/* KPI grid */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="KPI">
        {kpis.map((k, i) => (
          <button key={k.label} onClick={() => go(k.page)}
            className={`card card-hover rise rise-${(i % 4) + 1} group overflow-hidden p-4 text-left active:scale-[.98] sm:p-5`}>
            <span className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full opacity-[.13] blur-xl transition group-hover:opacity-25" style={{ background: k.color }} />
            <div className="relative flex items-start justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-stone-500 sm:text-xs">{k.label}</p>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition group-hover:scale-110 group-hover:-rotate-6 ${k.tile}`}>
                <Icon name={k.icon} size={19} />
              </span>
            </div>
            <p className="relative mt-2 break-words text-[1.35rem] font-extrabold leading-none tracking-tight text-brand-950 sm:text-[1.7rem]">
              <CountUp value={k.raw} format={k.fmt} />
            </p>
            <div className="relative mt-2.5 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-stone-500">{k.sub}</p>
                {k.trend !== null && <p className="mt-1.5"><TrendPill pctValue={k.trend} /></p>}
              </div>
              {k.spark && <span className="hidden min-[420px]:block"><Sparkline data={k.spark} color={k.color} width={84} height={32} /></span>}
            </div>
          </button>
        ))}
      </section>

      {/* charts */}
      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise overflow-hidden p-5 sm:p-6 xl:col-span-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-black tracking-tight text-brand-950 sm:text-xl">{t(lang, 'incomeVsExpense')}</h2>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-extrabold text-brand-800 ring-1 ring-brand-100">
              {t(lang, 'netProfit')}: {money(months.reduce((s, m) => s + m.profit, 0), lang, bnNum)}
            </span>
          </div>
          <BarChart aLabel={t(lang, 'income')} bLabel={t(lang, 'expense')}
            data={months.map((m) => ({ label: monthLabel(m.month, lang), a: m.income, b: m.expense }))} />
          {months.every((m) => m.income === 0 && m.expense === 0) && (
            <p className="mt-2 rounded-2xl bg-cream px-4 py-3 text-center text-sm font-semibold text-stone-500 ring-1 ring-[#E2D8C9]">{t(lang, 'emptyChart')}</p>
          )}
        </article>

        <article className="card rise rise-1 p-5 sm:p-6">
          <h2 className="font-display mb-4 text-lg font-black tracking-tight text-brand-950 sm:text-xl">{t(lang, 'sectorProfit')}</h2>
          <div className="flex flex-col items-center gap-5">
            <Donut size={172} thickness={24}
              segments={sectors.map((s) => ({ label: sectorLabel(s.sector), value: Math.max(s.profit, 0), color: SECTOR_COLORS[s.sector] || '#9A3412' }))}
              centerTop={money(sectorTotal, lang, bnNum)} centerBottom={t(lang, 'netProfit')} />
            <ul className="w-full space-y-2">
              {sectors.length === 0 && (
                <li className="rounded-2xl bg-cream px-4 py-3 text-center text-sm font-semibold text-stone-500 ring-1 ring-[#E2D8C9]">{t(lang, 'noDataView')}</li>
              )}
              {sectors.map((s) => (
                <li key={s.sector} className="flex items-center gap-2.5 rounded-2xl bg-cream/80 px-3.5 py-2.5 ring-1 ring-brand-900/[.05]">
                  <span className="h-3 w-3 shrink-0 rounded-[5px]" style={{ background: SECTOR_COLORS[s.sector] || '#9A3412' }} />
                  <span className="flex-1 text-sm font-bold text-stone-700">{sectorLabel(s.sector)}</span>
                  <span className="text-xs font-extrabold text-stone-400">
                    {sectorTotal ? `${Math.round((Math.max(s.profit, 0) / sectorTotal) * 100)}%` : '—'}
                  </span>
                  <span className={`tnum text-sm font-extrabold ${s.profit < 0 ? 'text-red-600' : 'text-brand-900'}`}>{money(s.profit, lang, bnNum)}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </section>

      {/* activity + alerts */}
      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
            <h2 className="font-display text-lg font-black tracking-tight text-brand-950 sm:text-xl">{t(lang, 'recentTx')}</h2>
            <button className="no-print inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-[13px] font-extrabold text-brand-800 ring-1 ring-brand-100 transition hover:bg-brand-100 active:scale-95" onClick={() => go('reports')}>
              {t(lang, 'viewAll')} <Icon name="arrowRight" size={14} />
            </button>
          </div>
          <ul className="relative px-3 py-3 sm:px-4">
            <span className="absolute bottom-6 left-[2.35rem] top-6 w-px bg-gradient-to-b from-brand-200 via-honey-300 to-transparent sm:left-[2.6rem]" aria-hidden="true" />
            {recent.map((r) => (
              <li key={r.id} className="relative">
                <button className="flex w-full items-center gap-3.5 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-brand-50 active:scale-[.99]" onClick={() => go(r.page)}>
                  <span className={`z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-md ring-4 ring-white ${r.kind === 'in' ? 'bg-gradient-to-br from-clay-400 to-brand-700' : 'bg-gradient-to-br from-honey-300 to-honey-600'}`}>
                    <Icon name={r.kind === 'in' ? 'trendUp' : 'trendDown'} size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-stone-800">{r.label}</span>
                    <span className="block text-xs font-medium text-stone-500">{fmtDate(r.date, lang, bnNum)}</span>
                  </span>
                  <span className={`tnum rounded-full px-3 py-1 text-sm font-extrabold ${r.kind === 'in' ? 'bg-success/10 text-success' : 'bg-amber-50 text-amber-700'}`}>
                    {r.kind === 'in' ? '+' : '−'}{money(r.amount, lang, bnNum)}
                  </span>
                </button>
              </li>
            ))}
            {recent.length === 0 && <li className="px-3 py-10 text-center text-sm font-semibold text-stone-500">{canEdit ? t(lang, 'noData') : t(lang, 'noDataView')}</li>}
          </ul>
        </article>

        <article className="card rise rise-1 p-5 sm:p-6">
          <h2 className="font-display mb-4 flex items-center gap-2.5 text-lg font-black tracking-tight text-brand-950 sm:text-xl">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-honey-300 to-honey-600 text-white shadow-md">
              <Icon name="bell" size={17} />
            </span>
            {t(lang, 'alerts')}
            {alerts.length > 0 && <span className="tnum ml-auto rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-extrabold text-white shadow">{num(alerts.length, lang, bnNum)}</span>}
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
      </section>
    </div>
  )
}
