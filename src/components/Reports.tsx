import { useMemo, useState } from 'react'
import { livestock, periodBuckets, prevTotals, totals, totalsBetween, type Bucket } from '../lib/calc'
import { MODULES } from '../lib/entities'
import { t, type TKey } from '../lib/i18n'
import { useStore } from '../lib/store'
import { download, fmtDate, fmtMoney, fmtNum, inPeriod, num, toCsv, type Rec } from '../lib/util'
import { AreaChart, Donut, DualTrend, GroupedBars, Sparkline } from './Charts'
import { CountUp } from './CountUp'
import Icon from './Icon'
import './dashboard.css'
import './premium.css'

const PERIODS: [string, TKey][] = [
  ['today', 'today'], ['week', 'week'], ['month', 'month'], ['year', 'year'], ['all', 'allTime'],
]
const isPaid = (r: Rec) => String(r.status || '').includes('পরিশোধিত')
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function Trend({ cur, prev, invert = false, lang }: {
  cur: number; prev: number | null; invert?: boolean; lang: 'bn' | 'en'
}) {
  if (prev === null || (prev === 0 && cur === 0))
    return <span className="dash-trend is-flat">{t(lang, 'noPrevData')}</span>
  if (prev === 0) return <span className="dash-trend is-good">▲ {t(lang, 'vsPrev')}</span>
  const pct = ((cur - prev) / Math.abs(prev)) * 100
  const up = pct >= 0
  const good = invert ? !up : up
  return (
    <span className={`dash-trend ${Math.abs(pct) < 0.5 ? 'is-flat' : good ? 'is-good' : 'is-bad'}`} title={t(lang, 'vsPrev')}>
      {up ? '▲' : '▼'} {fmtNum(lang, Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)}%
      <span className="hidden sm:inline font-medium opacity-75"> {t(lang, 'vsPrev')}</span>
    </span>
  )
}

function SectionHead({ icon, title, onCsv, csvLabel }: {
  icon: string; title: string; onCsv?: () => void; csvLabel: string
}) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-700 grid place-items-center shrink-0">
        <Icon name={icon} size={18} />
      </span>
      <h2 className="font-bold text-stone-900 flex-1 min-w-0 truncate">{title}</h2>
      {onCsv && (
        <button type="button" onClick={onCsv} className="btn btn-ghost !min-h-10 !py-1.5 !px-3 text-[13px] no-print"
          aria-label={`${title} — ${csvLabel}`}>
          <Icon name="download" size={15} />CSV
        </button>
      )}
    </div>
  )
}

export default function Reports() {
  const { lang, data, settings, showToast } = useStore()
  const [period, setPeriod] = useState('month')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const custom = Boolean(from && to && from <= to)
  const money = (n: number) => fmtMoney(lang, n)
  const farmName = settings.farmName || t(lang, 'farmName')

  const tot = useMemo(() => custom ? totalsBetween(data, from, to) : totals(data, period),
    [data, period, custom, from, to])
  const prev = useMemo(() => {
    if (!custom) return prevTotals(data, period)
    const start = new Date(from + 'T00:00:00'), end = new Date(to + 'T00:00:00')
    const days = Math.round((end.getTime() - start.getTime()) / 86400000)
    const prevEnd = new Date(start); prevEnd.setDate(prevEnd.getDate() - 1)
    const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate() - days)
    return totalsBetween(data, iso(prevStart), iso(prevEnd))
  }, [data, period, custom, from, to])

  const buckets = useMemo<Bucket[]>(() => {
    if (!custom) return periodBuckets(data, period, lang)
    const start = new Date(from + 'T00:00:00'), end = new Date(to + 'T00:00:00')
    const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
    const chunks = Math.min(12, days)
    const size = Math.ceil(days / chunks)
    const out: Bucket[] = []
    for (let i = 0; i < days; i += size) {
      const s = new Date(start); s.setDate(s.getDate() + i)
      const e = new Date(start); e.setDate(e.getDate() + Math.min(days - 1, i + size - 1))
      const x = totalsBetween(data, iso(s), iso(e))
      out.push({
        label: s.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en', { day: 'numeric', month: 'short' }),
        income: x.income + x.sales, expense: x.expense + x.purchases, profit: x.profit,
        milk: x.milk, eggs: x.eggs, investment: x.investment, payout: x.payout,
      })
    }
    return out
  }, [data, period, lang, custom, from, to])

  const inRange = (r: Rec) => {
    const d = String(r.date || '')
    return custom ? d >= from && d <= to : inPeriod(d, period)
  }
  const stock = useMemo(() => livestock(data), [data])
  const incomeTotal = tot.income + tot.sales
  const expenseTotal = tot.expense + tot.purchases
  const margin = incomeTotal > 0 ? (tot.profit / incomeTotal) * 100 : 0

  const breakdown = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of (data.expenses || []).filter(inRange)) {
      const cat = String(r.category || 'অন্যান্য / Other').split('/')[lang === 'bn' ? 0 : 1]?.trim()
        || String(r.category || '')
      map.set(cat, (map.get(cat) || 0) + num(r.amount))
    }
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, period, custom, from, to, lang])
  const breakdownTotal = breakdown.reduce((a, d) => a + d.value, 0)

  const topOf = (key: string, field: string) => {
    const map = new Map<string, { amount: number; count: number }>()
    for (const r of (data[key] || []).filter(inRange)) {
      const name = String(r[field] || '—')
      const e = map.get(name) || { amount: 0, count: 0 }
      e.amount += num(r.amount); e.count++; map.set(name, e)
    }
    return [...map.entries()].map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.amount - a.amount).slice(0, 6)
  }
  const topSales = topOf('sales', 'item')
  const topPurchases = topOf('purchases', 'item')

  const paidPayout = (data.profit || []).filter((r) => isPaid(r)).reduce((a, r) => a + num(r.amount), 0)
  const pendingPayout = (data.profit || []).filter((r) => !isPaid(r)).reduce((a, r) => a + num(r.amount), 0)
  const allInvestment = (data.investments || []).reduce((a, r) => a + num(r.amount), 0)
  const roi = allInvestment > 0 ? (paidPayout / allInvestment) * 100 : 0
  const distributable = Math.max(0, tot.profit) * (num(settings.profitShare) / 100)

  const dueRows: (Rec & { remaining: number })[] = (data.loans || [])
    .filter((r) => !isPaid(r))
    .map((r): Rec & { remaining: number } => ({ ...r, remaining: num(r.amount) - num(r.paid) }))
    .filter((r) => r.remaining > 0)
    .sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')))
  const dueTotal = dueRows.reduce((a, r) => a + r.remaining, 0)
  const mortality = (data.mortality || []).filter(inRange).reduce((a, r) => a + num(r.quantity), 0)

  const cumulative = useMemo(() => {
    let run = 0
    return buckets.map((b) => { run += b.profit; return { label: b.label, value: run } })
  }, [buckets])

  const periodLabel = custom
    ? `${fmtDate(lang, from)} — ${fmtDate(lang, to)}`
    : t(lang, PERIODS.find(([k]) => k === period)?.[1] || 'allTime')
  const todayLine = new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const emptyChart = { emptyTitle: t(lang, 'chartEmpty'), emptyHint: t(lang, 'chartEmptyHint') }
  const csvLabel = t(lang, 'exportSection')
  const saveCsv = (name: string, headers: string[], rows: unknown[][]) =>
    download(name, toCsv(headers, rows), 'text/csv;charset=utf-8')

  const summaryRows: [string, string][] = [
    [t(lang, 'grossIncome'), money(incomeTotal)], [t(lang, 'income'), money(tot.income)],
    [t(lang, 'totalSales'), money(tot.sales)], [t(lang, 'grossExpense'), money(expenseTotal)],
    [t(lang, 'totalExpense'), money(tot.expense)], [t(lang, 'totalPurchases'), money(tot.purchases)],
    [t(lang, 'feedCost'), money(tot.feedCost)], [t(lang, 'netProfit'), money(tot.profit)],
    [t(lang, 'profitMargin'), `${fmtNum(lang, margin, 1)}%`],
    [t(lang, 'investment'), money(tot.investment)], [t(lang, 'payout'), money(tot.payout)],
    [t(lang, 'milkLiters'), fmtNum(lang, tot.milk)], [t(lang, 'eggs'), fmtNum(lang, tot.eggs)],
    [t(lang, 'livestock'), fmtNum(lang, stock.total)], [t(lang, 'mortality'), fmtNum(lang, mortality)],
  ]

  const share = async () => {
    const url = location.href
    try {
      if (navigator.share) { await navigator.share({ title: `${farmName} — ${t(lang, 'reports')}`, url }); return }
      throw new Error('no-share')
    } catch {
      try { await navigator.clipboard.writeText(url); showToast(t(lang, 'linkCopied')) } catch { /* ignore */ }
    }
  }

  const EmptySection = () => (
    <p className="text-center text-stone-400 font-medium py-8 text-sm">{t(lang, 'noDataSection')}</p>
  )

  return (
    <div className="dash">
      {/* Print-only professional header */}
      <div className="prem-print-head">
        <h1>{farmName}</h1>
        <p><b>{t(lang, 'reports')}</b> · {t(lang, 'periodLabel')}: {periodLabel}</p>
        <p>{t(lang, 'generatedOn')}: {todayLine} · {t(lang, 'printNote')}</p>
        {settings.phone && <p>{t(lang, 'contact')}: {settings.phone}{settings.address ? ` · ${settings.address}` : ''}</p>}
      </div>

      {/* ---------- Premium hero ---------- */}
      <section className="dash-hero rise no-print">
        <div className="relative z-10 flex flex-wrap items-start gap-4">
          <div className="flex-1 min-w-0 basis-full sm:basis-auto">
            <p className="text-orange-200/90 text-sm font-semibold">{farmName}</p>
            <h1 className="display-font text-[22px] sm:text-[28px] leading-tight font-bold text-white mt-1">
              {t(lang, 'reports')}
            </h1>
            <p className="text-stone-300 text-sm mt-1">{t(lang, 'reportsSub')} · {todayLine}</p>
          </div>
          <div className="hero-actions shrink-0">
            <button type="button" onClick={share}
              className="btn !bg-white/10 !text-white border border-white/25 backdrop-blur hover:!bg-white/20">
              <Icon name="upload" size={16} />{t(lang, 'shareReport')}
            </button>
            <button type="button" onClick={() => saveCsv('biswas-agro-report.csv',
              [t(lang, 'summary'), t(lang, 'amount')], summaryRows)}
              className="btn !bg-white/10 !text-white border border-white/25 backdrop-blur hover:!bg-white/20">
              <Icon name="download" size={16} />CSV
            </button>
            <button type="button" onClick={() => window.print()} className="btn btn-brand">
              <Icon name="print" size={16} />{t(lang, 'print')}
            </button>
          </div>
        </div>
        <div className="relative z-10 mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="w-full sm:w-auto min-w-0">
            <div className="dash-segmented" role="tablist" aria-label={t(lang, 'periodLabel')}>
              {PERIODS.map(([key, label]) => (
                <button key={key} role="tab" aria-selected={!custom && period === key}
                  onClick={() => { setPeriod(key); setFrom(''); setTo('') }}
                  className={!custom && period === key ? 'is-active' : ''}>
                  {t(lang, label)}
                </button>
              ))}
            </div>
            <div className="date-range mt-3">
              <span className="dr-title text-xs font-bold text-orange-200/90 uppercase tracking-wide">
                {t(lang, 'customRange')}
              </span>
              <label className="text-xs font-semibold text-stone-300">
                {t(lang, 'fromDate')}
                <input type="date" className="prem-date-input" value={from} max={to || undefined}
                  onChange={(e) => setFrom(e.target.value)} aria-label={t(lang, 'fromDate')} />
              </label>
              <label className="text-xs font-semibold text-stone-300">
                {t(lang, 'toDate')}
                <input type="date" className="prem-date-input" value={to} min={from || undefined}
                  onChange={(e) => setTo(e.target.value)} aria-label={t(lang, 'toDate')} />
              </label>
              {custom && <span className="chip bg-orange-500 text-white">{periodLabel}</span>}
            </div>
          </div>
          <div className="hero-stat">
            <p className="hs-label text-[11px] font-bold tracking-wide text-orange-200/80 uppercase">{t(lang, 'netProfit')}</p>
            <p className="hs-value text-2xl sm:text-[32px] font-bold text-white tabular-nums leading-tight">
              <CountUp value={tot.profit} format={money} />
            </p>
            <p className="hs-value hidden sm:block text-xs text-stone-300 font-medium">{periodLabel}</p>
          </div>
        </div>
      </section>

      {/* ---------- KPI row ---------- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
        <article className="dash-kpi-hero col-span-2 rise">
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-stone-500">{t(lang, 'netProfit')} · {periodLabel}</p>
              <Trend cur={tot.profit} prev={prev ? prev.profit : null} lang={lang} />
            </div>
            <p className="dash-kpi-big"><CountUp value={tot.profit} format={money} /></p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-stone-500 font-medium">
              <span>{t(lang, 'profitMargin')}: <b className="text-stone-900 tabular-nums">{fmtNum(lang, margin, 1)}%</b></span>
              <span>{t(lang, 'feedCost')}: <b className="text-stone-900 tabular-nums">{money(tot.feedCost)}</b></span>
            </div>
            <div className="mt-3 opacity-90">
              <Sparkline values={buckets.map((b) => b.profit)} color="#C2410C" height={40} />
            </div>
          </div>
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="income" size={16} className="text-orange-700" />{t(lang, 'grossIncome')}</p>
          <p className="dash-kpi-value text-orange-800"><CountUp value={incomeTotal} format={money} /></p>
          <Trend cur={incomeTotal} prev={prev ? prev.income + prev.sales : null} lang={lang} />
          <p className="dash-kpi-sub">{t(lang, 'income')} {money(tot.income)} · {t(lang, 'sales')} {money(tot.sales)}</p>
          <Sparkline values={buckets.map((b) => b.income)} height={30} />
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="expense" size={16} className="text-stone-700" />{t(lang, 'grossExpense')}</p>
          <p className="dash-kpi-value text-stone-900"><CountUp value={expenseTotal} format={money} /></p>
          <Trend cur={expenseTotal} prev={prev ? prev.expense + prev.purchases : null} invert lang={lang} />
          <p className="dash-kpi-sub">{t(lang, 'expense')} {money(tot.expense)} · {t(lang, 'purchases')} {money(tot.purchases)}</p>
          <Sparkline values={buckets.map((b) => b.expense)} color="#57534E" height={30} />
        </article>
      </div>

      {/* ---------- Summary table ---------- */}
      <section className="card p-5 mt-3 rise">
        <SectionHead icon="report" title={`${farmName} — ${t(lang, 'summary')}`} csvLabel={csvLabel}
          onCsv={() => saveCsv('biswas-agro-summary.csv', [t(lang, 'summary'), t(lang, 'amount')], summaryRows)} />
        <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
          {summaryRows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 py-2.5 border-b border-[#F3EBDD]">
              <dt className="text-stone-500 font-medium text-sm">{label}</dt>
              <dd className="font-bold text-stone-900 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- Charts ---------- */}
      <div className="grid lg:grid-cols-5 gap-3 mt-3">
        <section className="card p-5 lg:col-span-3 rise">
          <SectionHead icon="report" title={t(lang, 'chartIncomeExpense')} csvLabel={csvLabel}
            onCsv={() => saveCsv('income-expense.csv',
              [t(lang, 'periodLabel'), t(lang, 'income'), t(lang, 'expense'), t(lang, 'profit')],
              buckets.map((b) => [b.label, b.income, b.expense, b.profit]))} />
          <GroupedBars
            data={buckets.map((b) => ({ label: b.label, income: b.income, expense: b.expense }))}
            labels={[t(lang, 'income'), t(lang, 'expense')]}
            format={money} hint={t(lang, 'tapBarHint')} {...emptyChart} />
        </section>
        <section className="card p-5 lg:col-span-2 rise">
          <SectionHead icon="expense" title={t(lang, 'expenseBreakdown')} csvLabel={csvLabel}
            onCsv={() => saveCsv('expense-breakdown.csv',
              [t(lang, 'category'), t(lang, 'amount'), '%'],
              breakdown.map((d) => [d.label, d.value, breakdownTotal ? Math.round((d.value / breakdownTotal) * 100) : 0]))} />
          <Donut data={breakdown} centerLabel={t(lang, 'totalExpense')} format={money} {...emptyChart} />
        </section>
      </div>

      <section className="card p-5 mt-3 rise">
        <SectionHead icon="invest" title={t(lang, 'cumulativeProfit')} csvLabel={csvLabel}
          onCsv={() => saveCsv('cumulative-profit.csv', [t(lang, 'periodLabel'), t(lang, 'profit')],
            cumulative.map((c) => [c.label, c.value]))} />
        <AreaChart data={cumulative} format={money} ariaLabel={t(lang, 'cumulativeProfit')} {...emptyChart} />
      </section>

      {/* ---------- Expense category table ---------- */}
      <section className="card p-5 mt-3 rise">
        <SectionHead icon="expense" title={t(lang, 'categoryTable')} csvLabel={csvLabel}
          onCsv={() => saveCsv('expense-category.csv', [t(lang, 'category'), t(lang, 'amount'), '%'],
            breakdown.map((d) => [d.label, d.value, breakdownTotal ? Math.round((d.value / breakdownTotal) * 100) : 0]))} />
        {breakdown.length === 0 ? <EmptySection /> : (
          <div>
            <div className="prem-table-head" style={{ gridTemplateColumns: '1fr 110px 90px' }}>
              <span>{t(lang, 'category')}</span><span className="text-right">{t(lang, 'amount')}</span>
              <span className="text-right">{t(lang, 'shareOfTotal')}</span>
            </div>
            {breakdown.map((d) => (
              <div key={d.label} className="prem-table-row" style={{ gridTemplateColumns: '1fr 110px 90px' }}>
                <span className="min-w-0">
                  <span className="block font-semibold text-stone-800 truncate">{d.label}</span>
                  <span className="prem-share-bar" aria-hidden="true">
                    <span style={{ width: `${breakdownTotal ? (d.value / breakdownTotal) * 100 : 0}%` }} />
                  </span>
                </span>
                <b className="text-right text-stone-900">{money(d.value)}</b>
                <span className="text-right font-semibold text-orange-700">
                  {breakdownTotal ? fmtNum(lang, (d.value / breakdownTotal) * 100, 1) : fmtNum(lang, 0)}%
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---------- Sales / purchases ---------- */}
      <section className="card p-5 mt-3 rise">
        <SectionHead icon="tag" title={t(lang, 'salesPurchases')} csvLabel={csvLabel}
          onCsv={() => saveCsv('sales-purchases.csv',
            [t(lang, 'category'), t(lang, 'name'), t(lang, 'recordsCount'), t(lang, 'amount')],
            [...topSales.map((x) => [t(lang, 'sales'), x.label, x.count, x.amount]),
             ...topPurchases.map((x) => [t(lang, 'purchases'), x.label, x.count, x.amount])])} />
        <dl className="dash-dl mb-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))' }}>
          <div><dt>{t(lang, 'totalSales')}</dt><dd className="text-orange-800">{money(tot.sales)}</dd></div>
          <div><dt>{t(lang, 'totalPurchases')}</dt><dd>{money(tot.purchases)}</dd></div>
          <div><dt>{t(lang, 'sales')} − {t(lang, 'purchases')}</dt><dd>{money(tot.sales - tot.purchases)}</dd></div>
        </dl>
        <div className="grid sm:grid-cols-2 gap-5">
          {([
            [t(lang, 'sales'), topSales, 'tag'], [t(lang, 'purchases'), topPurchases, 'cart'],
          ] as const).map(([title, rows, icon]) => (
            <div key={title}>
              <h3 className="text-sm font-bold text-stone-700 mb-1.5 flex items-center gap-2">
                <Icon name={icon} size={16} className="text-orange-700" />
                {title} · {t(lang, 'topItems')}
              </h3>
              {rows.length === 0 ? <EmptySection /> : rows.map((x) => (
                <p key={x.label} className="prem-row text-sm">
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-stone-800 truncate">{x.label}</span>
                    <span className="block text-xs text-stone-400">{fmtNum(lang, x.count)} {t(lang, 'records')}</span>
                  </span>
                  <b className="tabular-nums text-stone-900">{money(x.amount)}</b>
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Production + livestock ---------- */}
      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <section className="card p-5 rise">
          <SectionHead icon="milk" title={t(lang, 'productionReport')} csvLabel={csvLabel}
            onCsv={() => saveCsv('production.csv',
              [t(lang, 'periodLabel'), t(lang, 'milkLiters'), t(lang, 'eggs')],
              buckets.map((b) => [b.label, b.milk, b.eggs]))} />
          <dl className="dash-dl mb-4">
            <div><dt>{t(lang, 'milkLiters')}</dt><dd>{fmtNum(lang, tot.milk)}</dd></div>
            <div><dt>{t(lang, 'totalEggs')}</dt><dd>{fmtNum(lang, tot.eggs)}</dd></div>
          </dl>
          <DualTrend
            data={buckets.map((b) => ({ label: b.label, a: b.milk, b: b.eggs }))}
            labels={[t(lang, 'milkLiters'), t(lang, 'eggs')]}
            formats={[(n) => `${fmtNum(lang, n)} L`, (n) => fmtNum(lang, n)]}
            {...emptyChart} />
        </section>

        <section className="card p-5 rise">
          <SectionHead icon="cow" title={t(lang, 'livestockReport')} csvLabel={csvLabel}
            onCsv={() => saveCsv('livestock.csv', [t(lang, 'category'), t(lang, 'count')], [
              [t(lang, 'cows'), stock.cattle], [t(lang, 'chickens'), stock.poultry],
              [t(lang, 'goats'), stock.goats], [t(lang, 'ducks'), stock.ducks],
              [t(lang, 'livestock'), stock.total], [t(lang, 'mortality'), mortality],
            ])} />
          <div className="grid grid-cols-2 gap-2.5">
            {([
              ['cow', 'cows', stock.cattle, '#/m/cattle'], ['chicken', 'chickens', stock.poultry, '#/m/poultry'],
              ['goat', 'goats', stock.goats, '#/m/goats'], ['duck', 'ducks', stock.ducks, '#/m/ducks'],
            ] as const).map(([icon, label, value, route]) => (
              <a key={route} href={route} className="dash-stock">
                <span className="flex items-center gap-2 text-sm font-semibold text-stone-500">
                  <Icon name={icon} size={19} className="text-orange-700" />{t(lang, label)}
                </span>
                <span className="text-2xl font-bold text-stone-900 tabular-nums">
                  <CountUp value={value} format={(n) => fmtNum(lang, n)} />
                </span>
                <span className="dash-stock-bar" aria-hidden="true">
                  <span style={{ width: `${stock.total > 0 ? Math.max(3, (value / stock.total) * 100) : 0}%` }} />
                </span>
                <span className="text-[11px] font-semibold text-stone-400">
                  {t(lang, 'shareOfTotal')} {stock.total > 0 ? fmtNum(lang, (value / stock.total) * 100) : fmtNum(lang, 0)}%
                </span>
              </a>
            ))}
          </div>
          <p className="text-sm text-stone-500 mt-4">
            {t(lang, 'livestock')}: <b className="text-stone-900 tabular-nums">{fmtNum(lang, stock.total)}</b>
            {' · '}{t(lang, 'mortality')}: <b className="text-stone-900 tabular-nums">{fmtNum(lang, mortality)}</b>
          </p>
        </section>
      </div>

      {/* ---------- Investor + feed ---------- */}
      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <section className="card p-5 rise">
          <SectionHead icon="users" title={t(lang, 'investorReport')} csvLabel={csvLabel}
            onCsv={() => saveCsv('investor-report.csv', [t(lang, 'summary'), t(lang, 'amount')], [
              [t(lang, 'investment'), allInvestment], [t(lang, 'paidPayout'), paidPayout],
              [t(lang, 'pendingPayout'), pendingPayout], [t(lang, 'roi'), `${roi.toFixed(1)}%`],
              [t(lang, 'distributable'), distributable],
            ])} />
          <dl className="dash-dl">
            <div><dt>{t(lang, 'investment')}</dt><dd>{money(allInvestment)}</dd></div>
            <div><dt>{t(lang, 'paidPayout')}</dt><dd className="text-orange-800">{money(paidPayout)}</dd></div>
            <div><dt>{t(lang, 'pendingPayout')}</dt><dd>{money(pendingPayout)}</dd></div>
            <div><dt>{t(lang, 'roi')}</dt><dd>{fmtNum(lang, roi, 1)}%</dd></div>
            <div><dt>{t(lang, 'distributable')}</dt><dd>{money(distributable)}</dd></div>
            <div><dt>{t(lang, 'totalInvestors')}</dt><dd>{fmtNum(lang, (data.investors || []).length)}</dd></div>
          </dl>
          <a href="#/investor" className="btn btn-ghost mt-4 no-print">
            <Icon name="users" size={16} />{t(lang, 'investorPanel')}
          </a>
        </section>

        <section className="card p-5 rise">
          <SectionHead icon="feed" title={t(lang, 'feedReport')} csvLabel={csvLabel}
            onCsv={() => saveCsv('feed-report.csv',
              [t(lang, 'name'), t(lang, 'stockLeft'), t(lang, 'dailyUse'), t(lang, 'amount')],
              (data.feed || []).map((r) => [String(r.item || ''), num(r.stockKg), num(r.dailyUseKg), num(r.amount)]))} />
          <dl className="dash-dl mb-3">
            <div><dt>{t(lang, 'feedCost')} · {periodLabel}</dt><dd>{money(tot.feedCost)}</dd></div>
            <div><dt>{t(lang, 'feedStockValue')}</dt>
              <dd>{fmtNum(lang, (data.feed || []).reduce((a, r) => a + num(r.stockKg), 0))} {t(lang, 'kg')}</dd></div>
          </dl>
          {(data.feed || []).length === 0 ? <EmptySection /> : (
            <ul>
              {(data.feed || []).slice(0, 8).map((r) => {
                const stockKg = num(r.stockKg), daily = num(r.dailyUseKg)
                const low = stockKg <= 0 || (daily > 0 && stockKg / daily <= 5)
                return (
                  <li key={r.id} className="prem-row text-sm">
                    <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${low ? 'bg-amber-50 text-amber-700' : 'bg-orange-50 text-orange-700'}`}>
                      <Icon name="feed" size={17} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-stone-800 truncate">{String(r.item || '—')}</span>
                      <span className="block text-xs text-stone-400 tabular-nums">
                        {t(lang, 'stockLeft')} {fmtNum(lang, stockKg)} {t(lang, 'kg')}
                        {daily > 0 ? ` · ${t(lang, 'dailyUse')} ${fmtNum(lang, daily)} ${t(lang, 'kg')}` : ''}
                      </span>
                    </span>
                    {low && <span className="chip bg-amber-50 text-amber-800">{t(lang, 'lowStock')}</span>}
                    <b className="tabular-nums text-stone-900">{money(num(r.amount))}</b>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      {/* ---------- Dues / loans ---------- */}
      <section className="card p-5 mt-3 rise">
        <SectionHead icon="loan" title={t(lang, 'duesReport')} csvLabel={csvLabel}
          onCsv={() => saveCsv('dues-report.csv',
            [t(lang, 'person'), t(lang, 'amount'), t(lang, 'remaining'), t(lang, 'dueDate')],
            dueRows.map((r) => [String(r.person || ''), num(r.amount), r.remaining, String(r.dueDate || '')]))} />
        <p className="text-sm text-stone-500 mb-3">
          {t(lang, 'dueAmount')}: <b className="text-stone-900 tabular-nums">{money(dueTotal)}</b>
          {' · '}{fmtNum(lang, dueRows.length)} {t(lang, 'records')}
        </p>
        {dueRows.length === 0 ? <EmptySection /> : (
          <div>
            <div className="prem-table-head" style={{ gridTemplateColumns: '1fr 120px 120px 130px' }}>
              <span>{t(lang, 'person')}</span><span className="text-right">{t(lang, 'amount')}</span>
              <span className="text-right">{t(lang, 'remaining')}</span><span className="text-right">{t(lang, 'dueDate')}</span>
            </div>
            {dueRows.slice(0, 12).map((r) => {
              const overdue = r.dueDate && String(r.dueDate) < iso(new Date())
              return (
                <div key={r.id} className="prem-table-row" style={{ gridTemplateColumns: '1fr 120px 120px 130px' }}>
                  <span className="font-semibold text-stone-800 truncate">{String(r.person || '—')}</span>
                  <span className="text-right text-stone-600">{money(num(r.amount))}</span>
                  <b className="text-right text-stone-900">{money(r.remaining)}</b>
                  <span className="prem-cell-sub text-right">
                    {r.dueDate ? fmtDate(lang, String(r.dueDate)) : '—'}
                    {overdue && <span className="chip bg-red-50 text-red-700 ml-2">{t(lang, 'overdue')}</span>}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* ---------- Module CSV ---------- */}
      <section className="card p-5 mt-3 no-print rise">
        <SectionHead icon="download" title={t(lang, 'moduleCsv')} csvLabel={csvLabel} />
        <div className="flex flex-wrap gap-2">
          {MODULES.map((m) => (
            <button key={m.key} type="button"
              className="btn btn-ghost !min-h-11 !py-1.5 text-sm"
              onClick={() => saveCsv(`${m.key}.csv`, m.fields.map((f) => f[lang]),
                (data[m.key] || []).map((r) => m.fields.map((f) => r[f.key] ?? '')))}>
              <Icon name={m.icon} size={15} />{m[lang]}
              <span className="text-xs text-stone-400 tabular-nums">{fmtNum(lang, (data[m.key] || []).length)}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
