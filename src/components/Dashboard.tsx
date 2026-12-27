import { lazy, Suspense, useMemo } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { fmtDate, money, monthLabel, num, todayISO } from '../lib/format'
import { monthlyPL, sectorPL, totals } from '../lib/calc'
import { SECTORS } from '../lib/entities'
import { BarChart, HBars } from './Charts'
import Icon from './Icon'

const Farm3D = lazy(() => import('./Farm3D'))

export default function Dashboard({ go }: { go: (page: string) => void }) {
  const { state, lang } = useStore()
  const bnNum = state.settings.bnNumerals
  const today = todayISO()
  const data = state.data
  const tot = useMemo(() => totals(data, today), [data, today])
  const months = useMemo(() => monthlyPL(data, 12), [data])
  const sectors = useMemo(() => sectorPL(data), [data])
  const thisMonth = months[months.length - 1]

  const kpis = [
    { icon: 'trendUp', label: t(lang, 'totalIncome'), value: money(tot.income, lang, bnNum), sub: `${t(lang, 'thisMonth')}: ${money(thisMonth?.income || 0, lang, bnNum)}`, tone: 'text-emerald-700 bg-emerald-50' },
    { icon: 'trendDown', label: t(lang, 'totalExpense'), value: money(tot.expense, lang, bnNum), sub: `${t(lang, 'thisMonth')}: ${money(thisMonth?.expense || 0, lang, bnNum)}`, tone: 'text-amber-700 bg-amber-50' },
    { icon: 'coins', label: t(lang, 'netProfit'), value: money(tot.profit, lang, bnNum), sub: `${t(lang, 'thisMonth')}: ${money(thisMonth?.profit || 0, lang, bnNum)}`, tone: 'text-forest-800 bg-forest-50' },
    { icon: 'wallet', label: t(lang, 'cashBalance'), value: money(tot.cash, lang, bnNum), sub: `${t(lang, 'totalInvestment')}: ${money(tot.investment, lang, bnNum)}`, tone: 'text-teal-700 bg-teal-50' },
    { icon: 'cow', label: t(lang, 'cattleCount'), value: `${num(tot.cattle, lang, bnNum)} ${t(lang, 'heads')}`, sub: `${t(lang, 'todayMilk')}: ${num(tot.todayMilk, lang, bnNum)} ${t(lang, 'litre')}`, tone: 'text-orange-700 bg-orange-50' },
    { icon: 'egg', label: t(lang, 'poultryCount'), value: `${num(tot.poultry, lang, bnNum)} ${t(lang, 'pieces')}`, sub: `${t(lang, 'todayEggs')}: ${num(tot.todayEggs, lang, bnNum)} ${t(lang, 'pieces')}`, tone: 'text-yellow-700 bg-yellow-50' },
    { icon: 'users', label: t(lang, 'investors'), value: num((data.investors || []).length, lang, bnNum), sub: `${t(lang, 'profitPending')}: ${money(tot.distributedPending, lang, bnNum)}`, tone: 'text-lime-700 bg-lime-50' },
    { icon: 'box', label: t(lang, 'feedStock'), value: `${num(tot.feedKg, lang, bnNum)} ${t(lang, 'kg')}`, sub: lang === 'bn' ? 'সব খাবার মিলিয়ে' : 'All feed combined', tone: 'text-stone-700 bg-stone-100' },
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
    const out: { icon: string; text: string; page: string; tone: string }[] = []
    const soon = new Date(); soon.setDate(soon.getDate() + 7)
    const soonISO = soon.toISOString().slice(0, 10)
    for (const i of data.inventory || []) {
      if (Number(i.stock) <= Number(i.reorderLevel || 0)) {
        out.push({ icon: 'box', page: 'inventory', tone: 'text-red-700 bg-red-50',
          text: `${t(lang, 'lowFeed')}: ${i.item} (${num(Number(i.stock), lang, bnNum)} ${i.unit})` })
      }
    }
    for (const h of data.health || []) {
      if (h.nextDue && String(h.nextDue) <= soonISO) {
        out.push({ icon: 'heart', page: 'health', tone: 'text-amber-700 bg-amber-50',
          text: `${t(lang, 'vaccineDue')}: ${h.subject} — ${h.treatment} (${fmtDate(String(h.nextDue), lang, bnNum)})` })
      }
    }
    for (const task of data.tasks || []) {
      if (task.status !== 'done' && task.dueDate && String(task.dueDate) <= soonISO) {
        out.push({ icon: 'check', page: 'tasks', tone: 'text-forest-800 bg-forest-50',
          text: `${t(lang, 'taskDue')}: ${task.title} (${fmtDate(String(task.dueDate), lang, bnNum)})` })
      }
    }
    return out.slice(0, 7)
  }, [data, lang, bnNum])

  const sectorLabel = (s: string) => {
    const o = SECTORS.find((x) => x.value === s)
    return o ? (lang === 'bn' ? o.bn : o.en) : s
  }

  return (
    <div className="space-y-5">
      {/* 3D hero */}
      <section className="rise relative overflow-hidden rounded-3xl shadow-xl shadow-forest-900/20">
        <Suspense fallback={<div className="h-64 w-full sm:h-80" style={{ background: 'linear-gradient(180deg,#a8d8ea,#dff0d8 60%,#5da364)' }} />}>
          <Farm3D className="h-64 w-full sm:h-80" />
        </Suspense>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-950/75 via-forest-950/25 to-transparent p-5 pt-16 text-white sm:p-7 sm:pt-20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-harvest-300">{state.settings.address}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-4xl">
            {state.settings.farmName}
            <span className="mt-1 block text-sm font-semibold text-emerald-100 sm:text-base">{t(lang, 'appTag')}</span>
          </h1>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold sm:text-sm">
            <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{t(lang, 'netProfit')}: {money(tot.profit, lang, bnNum)}</span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{t(lang, 'cattleCount')} {num(tot.cattle, lang, bnNum)} · {t(lang, 'poultryCount')} {num(tot.poultry, lang, bnNum)}</span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{t(lang, 'todayMilk')} {num(tot.todayMilk, lang, bnNum)}{t(lang, 'litre')} · {t(lang, 'todayEggs')} {num(tot.todayEggs, lang, bnNum)}</span>
          </div>
        </div>
      </section>

      {/* KPI grid */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="KPI">
        {kpis.map((k, i) => (
          <article key={k.label} className={`card rise rise-${(i % 3) + 1} p-4 sm:p-5`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-500 sm:text-[13px]">{k.label}</p>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${k.tone}`}>
                <Icon name={k.icon} size={18} />
              </span>
            </div>
            <p className="mt-1.5 break-words text-xl font-extrabold tracking-tight text-forest-950 sm:text-2xl">{k.value}</p>
            <p className="mt-1 text-xs text-stone-500 sm:text-[13px]">{k.sub}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise p-5 xl:col-span-2">
          <h2 className="mb-3 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'incomeVsExpense')}</h2>
          <BarChart
            aLabel={t(lang, 'income')} bLabel={t(lang, 'expense')}
            data={months.map((m) => ({ label: monthLabel(m.month, lang), a: m.income, b: m.expense }))}
          />
        </article>
        <article className="card rise rise-1 p-5">
          <h2 className="mb-4 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'sectorProfit')}</h2>
          <HBars
            data={sectors.map((s) => ({ label: sectorLabel(s.sector), value: s.profit }))}
            format={(v) => money(v, lang, bnNum)}
          />
          <div className="no-print mt-5 flex flex-wrap gap-2">
            {(['income', 'expenses', 'sales', 'purchases'] as const).map((p) => (
              <button key={p} className="btn btn-ghost !min-h-10 !px-3 !text-[13px]" onClick={() => go(p)}>
                <Icon name="plus" size={14} /> {lang === 'bn' ? { income: 'আয়', expenses: 'ব্যয়', sales: 'বেচা', purchases: 'কেনা' }[p] : { income: 'Income', expenses: 'Expense', sales: 'Sales', purchases: 'Purchases' }[p]}
              </button>
            ))}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'recentTx')}</h2>
            <button className="no-print inline-flex items-center gap-1 text-sm font-bold text-forest-700 hover:underline" onClick={() => go('reports')}>
              {t(lang, 'viewAll')} <Icon name="arrowRight" size={15} />
            </button>
          </div>
          <ul className="divide-y divide-stone-100 px-2 py-2">
            {recent.map((r) => (
              <li key={r.id}>
                <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-forest-50" onClick={() => go(r.page)}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${r.kind === 'in' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    <Icon name={r.kind === 'in' ? 'trendUp' : 'trendDown'} size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-stone-800">{r.label}</span>
                    <span className="block text-xs text-stone-500">{fmtDate(r.date, lang, bnNum)}</span>
                  </span>
                  <span className={`text-sm font-extrabold ${r.kind === 'in' ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {r.kind === 'in' ? '+' : '−'}{money(r.amount, lang, bnNum)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </article>

        <article className="card rise rise-1 p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-forest-900 sm:text-lg">
            <Icon name="alert" size={19} className="text-amber-600" /> {t(lang, 'alerts')}
          </h2>
          {alerts.length === 0 ? (
            <p className="rounded-2xl bg-forest-50 px-4 py-3 text-sm font-semibold text-forest-800">{t(lang, 'noAlerts')}</p>
          ) : (
            <ul className="space-y-2">
              {alerts.map((a, i) => (
                <li key={i}>
                  <button className={`flex w-full items-start gap-2.5 rounded-2xl px-3.5 py-3 text-left text-sm font-semibold ${a.tone}`} onClick={() => go(a.page)}>
                    <Icon name={a.icon} size={17} className="mt-0.5 shrink-0" />
                    <span>{a.text}</span>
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
