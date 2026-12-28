import { useMemo, useState } from 'react'
import { alerts, expenseBreakdown, livestock, periodBuckets, prevTotals, totals } from '../lib/calc'
import { t, type TKey } from '../lib/i18n'
import { useStore } from '../lib/store'
import { fmtDate, fmtMoney, fmtNum, num, sumBy, todayStr, type Rec } from '../lib/util'
import { AreaChart, Donut, DualTrend, GroupedBars, Sparkline } from './Charts'
import { CountUp } from './CountUp'
import Icon from './Icon'
import './dashboard.css'

const PERIODS: [string, TKey][] = [
  ['today', 'today'], ['week', 'week'], ['month', 'month'], ['year', 'year'], ['all', 'allTime'],
]

function Trend({ cur, prev, invert = false, lang }: {
  cur: number; prev: number | null; invert?: boolean; lang: 'bn' | 'en'
}) {
  if (prev === null || (prev === 0 && cur === 0))
    return <span className="dash-trend is-flat">{t(lang, 'noPrevData')}</span>
  if (prev === 0)
    return <span className="dash-trend is-good">▲ {t(lang, 'vsPrev')}</span>
  const pct = ((cur - prev) / Math.abs(prev)) * 100
  const up = pct >= 0
  const good = invert ? !up : up
  return (
    <span className={`dash-trend ${Math.abs(pct) < 0.5 ? 'is-flat' : good ? 'is-good' : 'is-bad'}`}
      title={t(lang, 'vsPrev')}>
      {up ? '▲' : '▼'} {fmtNum(lang, Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)}%
      <span className="hidden sm:inline font-medium opacity-75"> {t(lang, 'vsPrev')}</span>
    </span>
  )
}

function SectionHead({ icon, title, action }: { icon: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-700 grid place-items-center shrink-0">
        <Icon name={icon} size={18} />
      </span>
      <h2 className="font-bold text-stone-900 flex-1 min-w-0 truncate">{title}</h2>
      {action}
    </div>
  )
}

export default function Dashboard() {
  const { lang, data, activity, settings, canEdit, session } = useStore()
  const [period, setPeriod] = useState('month')
  const money = (n: number) => fmtMoney(lang, n)

  const tot = useMemo(() => totals(data, period), [data, period])
  const prev = useMemo(() => prevTotals(data, period), [data, period])
  const all = useMemo(() => totals(data), [data])
  const buckets = useMemo(() => periodBuckets(data, period, lang), [data, period, lang])
  const stock = useMemo(() => livestock(data), [data])
  const alertList = useMemo(() => alerts(data), [data])
  const breakdown = useMemo(
    () => expenseBreakdown(data, period).map((d) => ({
      ...d, label: d.label.split('/')[lang === 'bn' ? 0 : 1]?.trim() || d.label,
    })), [data, period, lang])

  const incomeTotal = tot.income + tot.sales
  const expenseTotal = tot.expense + tot.purchases
  const prevIncome = prev ? prev.income + prev.sales : null
  const prevExpense = prev ? prev.expense + prev.purchases : null
  const cash = all.profit + all.investment - all.payout
  const margin = incomeTotal > 0 ? (tot.profit / incomeTotal) * 100 : 0
  const roi = all.investment > 0 ? (all.payout / all.investment) * 100 : 0
  const distributable = Math.max(0, all.profit) * (num(settings.profitShare) / 100) - all.payout

  const dueRows: (Rec & { remaining: number })[] = (data.loans || [])
    .filter((r) => !String(r.status || '').includes('পরিশোধিত'))
    .map((r) => ({ ...r, remaining: num(r.amount) - num(r.paid) }))
    .filter((r) => r.remaining > 0)
  const due = dueRows.reduce((a, r) => a + r.remaining, 0)
  const salary = (data.employees || [])
    .filter((r) => String(r.status || '').includes('কর্মরত'))
    .reduce((a, r) => a + num(r.salary), 0)
  const assetValue = sumBy(data.assets || [], 'value')

  const cumulative = useMemo(() => {
    let run = period === 'all' ? 0 : 0
    return buckets.map((b) => { run += b.profit; return { label: b.label, value: run } })
  }, [buckets, period])

  const hour = new Date().getHours()
  const greeting = t(lang, hour < 5 ? 'greetingNight' : hour < 12 ? 'greetingMorning'
    : hour < 17 ? 'greetingAfternoon' : hour < 21 ? 'greetingEvening' : 'greetingNight')
  const dateLine = new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const farmName = settings.farmName || t(lang, 'farmName')

  const setupSteps = [
    { done: !!settings.setupDone || !!settings.farmName, label: t(lang, 'settings'), route: '#/settings' },
    { done: stock.total > 0, label: t(lang, 'livestock'), route: '#/m/cattle' },
    { done: (data.investors || []).length > 0, label: t(lang, 'investors'), route: '#/m/investors' },
    { done: (data.income || []).length + (data.sales || []).length > 0, label: t(lang, 'income'), route: '#/m/income' },
  ]
  const setupPct = Math.round((setupSteps.filter((s) => s.done).length / setupSteps.length) * 100)
  const showSetup = canEdit && setupPct < 100

  const quickAdd = (key: string) => {
    try { sessionStorage.setItem('ba2_quick_add', key) } catch { /* ignore */ }
    location.hash = `#/m/${key}`
  }

  const transactions = useMemo(() => {
    const rows: { id: string; date: string; title: string; amount: number; icon: string; route: string }[] = []
    const push = (key: string, titleKey: string, sign: 1 | -1, icon: string) => {
      for (const r of data[key] || [])
        rows.push({
          id: key + r.id, date: String(r.date || ''), title: String(r[titleKey] || ''),
          amount: sign * num(r.amount), icon, route: `#/m/${key}`,
        })
    }
    push('income', 'source', 1, 'income'); push('sales', 'item', 1, 'tag')
    push('expenses', 'title', -1, 'expense'); push('purchases', 'item', -1, 'cart')
    return rows.filter((r) => r.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7)
  }, [data])

  const today = todayStr()
  const taskDueRows = useMemo(() => {
    const tasks = (data.tasks || [])
      .filter((r) => !String(r.status || '').includes('শেষ'))
      .map((r) => ({
        id: 't' + r.id, title: String(r.title || ''), date: String(r.dueDate || ''),
        sub: String(r.assignee || ''), icon: 'task', route: '#/m/tasks', amount: 0,
      }))
    const loans = dueRows.map((r) => ({
      id: 'l' + r.id, title: String(r.person || ''), date: String(r.dueDate || ''),
      sub: '', icon: 'loan', route: '#/m/loans', amount: r.remaining,
    }))
    return [...tasks, ...loans]
      .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999')).slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const emptyChart = { emptyTitle: t(lang, 'chartEmpty'), emptyHint: t(lang, 'chartEmptyHint') }
  const alertIcon: Record<string, string> = {
    feed: 'feed', vaccine: 'health', loan: 'loan', task: 'task', breeding: 'heart', mortality: 'alert',
  }

  return (
    <div className="dash">
      {/* ---------- Command header ---------- */}
      <section className="dash-hero rise">
        <div className="relative z-10 flex flex-wrap items-start gap-4">
          <div className="flex-1 min-w-0 basis-full sm:basis-auto">
            <p className="text-orange-200/90 text-sm font-semibold">{greeting}{session?.name ? `, ${session.name.split(' ')[0]}` : ''}</p>
            <h1 className="display-font text-2xl sm:text-[34px] leading-tight font-bold text-white mt-1">{farmName}</h1>
            <p className="text-stone-300 text-sm mt-1">{t(lang, 'commandSub')} · {dateLine}</p>
          </div>
          <a href="#/reports" className="btn !bg-white/10 !text-white border border-white/25 backdrop-blur hover:!bg-white/20 shrink-0">
            <Icon name="report" size={17} />{t(lang, 'reports')}
          </a>
        </div>
        <div className="relative z-10 mt-5 flex flex-wrap items-end justify-between gap-4">
          <div className="dash-segmented" role="tablist" aria-label={t(lang, 'summary')}>
            {PERIODS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={period === key}
                onClick={() => setPeriod(key)}
                className={period === key ? 'is-active' : ''}>
                {t(lang, label)}
              </button>
            ))}
          </div>
          <div className="hero-stat">
            <p className="hs-label text-[11px] font-bold tracking-wide text-orange-200/80 uppercase">{t(lang, 'cashBalance')}</p>
            <p className="hs-value text-xl sm:text-2xl font-bold text-white tabular-nums leading-tight">
              <CountUp value={cash} format={money} />
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Setup checklist ---------- */}
      {showSetup && (
        <section className="card p-5 mt-3 !border-orange-200 bg-gradient-to-br from-orange-50 to-white rise">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-0 basis-full sm:basis-auto">
              <h2 className="font-bold text-lg text-stone-900">{t(lang, 'setupTitle')}</h2>
              <p className="text-sm text-stone-500 mt-0.5">{t(lang, 'setupHint')}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-orange-700 tabular-nums">{fmtNum(lang, setupPct)}%</p>
              <p className="text-xs font-semibold text-stone-400">{t(lang, 'setupProgress')}</p>
            </div>
          </div>
          <div className="h-2 rounded-full bg-orange-100 mt-4 overflow-hidden" role="progressbar"
            aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label={t(lang, 'setupProgress')}>
            <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-700 transition-all duration-700"
              style={{ width: `${setupPct}%` }} />
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {setupSteps.map((s, i) => (
              <a key={s.route} href={s.route}
                className={`btn ${s.done ? 'btn-ghost !text-orange-700 !border-orange-200' : 'btn-brand'}`}>
                {s.done ? <Icon name="check" size={16} /> : <span className="tabular-nums">{fmtNum(lang, i + 1)}.</span>}
                {s.label}
              </a>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Alerts strip ---------- */}
      {alertList.length > 0 ? (
        <section aria-label={t(lang, 'alerts')} className="mt-3">
          <div className="dash-alert-strip">
            {alertList.map((a, i) => (
              <a key={i} href={a.route} className="dash-alert">
                <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 grid place-items-center shrink-0">
                  <Icon name={alertIcon[a.kind] || 'alert'} size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold text-amber-700 uppercase tracking-wide">
                    {t(lang, a.kind === 'feed' ? 'lowFeed' : a.kind === 'vaccine' ? 'vaccineDue'
                      : a.kind === 'loan' ? 'loanDue' : a.kind === 'task' ? 'taskOverdue' : 'alerts')}
                  </span>
                  <span className="alert-text block text-sm font-semibold text-stone-700 leading-snug">
                    {lang === 'bn' ? a.bn : a.en}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </section>
      ) : (
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-stone-500 bg-white border border-[#EDE4D8] rounded-2xl px-4 py-3">
          <span className="w-8 h-8 rounded-full bg-orange-50 text-orange-700 grid place-items-center shrink-0">
            <Icon name="check" size={17} />
          </span>
          {t(lang, 'allClear')}
        </p>
      )}

      {/* ---------- Quick actions (admin) ---------- */}
      {canEdit && (
        <section aria-label={t(lang, 'quickAdd')} className="mt-3">
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {([
              ['income', 'income', 'addIncome'], ['expenses', 'expense', 'addExpense'],
              ['sales', 'tag', 'addSale'], ['purchases', 'cart', 'addPurchase'],
            ] as const).map(([key, icon, label]) => (
              <button key={key} type="button" onClick={() => quickAdd(key)} className="dash-quick">
                <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-800 text-white grid place-items-center shadow-md shadow-orange-600/25">
                  <Icon name={icon} size={19} />
                </span>
                <span className="text-[12px] sm:text-sm font-bold text-stone-700 leading-tight">{t(lang, label)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ---------- KPI row ---------- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
        <article className="dash-kpi-hero col-span-2 rise">
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-orange-100">{t(lang, 'netProfit')}</p>
              <Trend cur={tot.profit} prev={prev ? prev.profit : null} lang={lang} />
            </div>
            <p className="dash-kpi-big"><CountUp value={tot.profit} format={money} /></p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-orange-100/90 font-medium">
              <span>{t(lang, 'profitMargin')}: <b className="text-white tabular-nums">{fmtNum(lang, margin, 1)}%</b></span>
              <span>{t(lang, 'feedCost')}: <b className="text-white tabular-nums">{money(tot.feedCost)}</b></span>
            </div>
            <div className="mt-3 opacity-90">
              <Sparkline values={buckets.map((b) => b.profit)} color="#FDBA74" height={40} />
            </div>
          </div>
        </article>

        <article className="card dash-kpi rise">
          <div className="flex items-start justify-between gap-2">
            <p className="dash-kpi-label"><Icon name="income" size={16} className="text-orange-700" />{t(lang, 'totalIncome')}</p>
          </div>
          <p className="dash-kpi-value text-orange-800"><CountUp value={incomeTotal} format={money} /></p>
          <Trend cur={incomeTotal} prev={prevIncome} lang={lang} />
          <p className="dash-kpi-sub">{t(lang, 'sales')} {money(tot.sales)}</p>
          <Sparkline values={buckets.map((b) => b.income)} height={30} />
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="expense" size={16} className="text-stone-700" />{t(lang, 'totalExpense')}</p>
          <p className="dash-kpi-value text-stone-900"><CountUp value={expenseTotal} format={money} /></p>
          <Trend cur={expenseTotal} prev={prevExpense} invert lang={lang} />
          <p className="dash-kpi-sub">{t(lang, 'purchases')} {money(tot.purchases)}</p>
          <Sparkline values={buckets.map((b) => b.expense)} color="#57534E" height={30} />
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="milk" size={16} className="text-orange-700" />{t(lang, 'production')}</p>
          <p className="dash-kpi-value text-stone-900">
            <CountUp value={tot.milk} format={(n) => `${fmtNum(lang, n)} L`} />
          </p>
          <Trend cur={tot.milk} prev={prev ? prev.milk : null} lang={lang} />
          <p className="dash-kpi-sub">{t(lang, 'eggs')}: {fmtNum(lang, tot.eggs)}</p>
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="loan" size={16} className="text-amber-700" />{t(lang, 'dueAmount')}</p>
          <p className="dash-kpi-value text-stone-900"><CountUp value={due} format={money} /></p>
          <p className="dash-kpi-sub">{t(lang, 'salaryCost')} {money(salary)}/{lang === 'bn' ? 'মাস' : 'mo'}</p>
          <p className="dash-kpi-sub">{t(lang, 'assetValue')} {money(assetValue)}</p>
        </article>

        <article className="card dash-kpi col-span-2 lg:col-span-2 rise">
          <p className="dash-kpi-label"><Icon name="invest" size={16} className="text-orange-700" />{t(lang, 'investment')}</p>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <p className="dash-kpi-value text-stone-900"><CountUp value={all.investment} format={money} /></p>
            <p className="text-sm text-stone-500 font-medium pb-1">
              {t(lang, 'payout')} <b className="text-orange-800 tabular-nums">{money(all.payout)}</b>
              {' · '}{t(lang, 'roi')} <b className="text-orange-800 tabular-nums">{fmtNum(lang, roi, 1)}%</b>
            </p>
          </div>
          <div className="h-2 rounded-full bg-orange-100 mt-2 overflow-hidden" role="progressbar"
            aria-valuenow={Math.min(100, Math.round(roi))} aria-valuemin={0} aria-valuemax={100}
            aria-label={t(lang, 'payoutRatio')}>
            <div className="h-full bg-gradient-to-r from-orange-500 to-orange-700 rounded-full transition-all duration-700"
              style={{ width: `${Math.min(100, roi)}%` }} />
          </div>
          <p className="dash-kpi-sub">{t(lang, 'payoutRatio')} · {t(lang, 'distributable')} {money(distributable)}</p>
        </article>
      </div>

      {/* ---------- Income vs expense + breakdown ---------- */}
      <div className="grid lg:grid-cols-5 gap-3 mt-3">
        <section className="card p-5 lg:col-span-3 rise">
          <SectionHead icon="report" title={t(lang, 'chartIncomeExpense')} />
          <GroupedBars
            data={buckets.map((b) => ({ label: b.label, income: b.income, expense: b.expense }))}
            labels={[t(lang, 'income'), t(lang, 'expense')]}
            format={money} hint={t(lang, 'tapBarHint')} {...emptyChart} />
        </section>
        <section className="card p-5 lg:col-span-2 rise">
          <SectionHead icon="expense" title={t(lang, 'expenseBreakdown')} />
          <Donut data={breakdown} centerLabel={t(lang, 'totalExpense')} format={money} {...emptyChart} />
        </section>
      </div>

      {/* ---------- Cumulative + production ---------- */}
      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <section className="card p-5 rise">
          <SectionHead icon="invest" title={t(lang, 'cumulativeProfit')} />
          <AreaChart data={cumulative} format={money} ariaLabel={t(lang, 'cumulativeProfit')} {...emptyChart} />
        </section>
        <section className="card p-5 rise">
          <SectionHead icon="milk" title={t(lang, 'productionChart')} />
          <DualTrend
            data={buckets.map((b) => ({ label: b.label, a: b.milk, b: b.eggs }))}
            labels={[t(lang, 'milkLiters'), t(lang, 'eggs')]}
            formats={[(n) => `${fmtNum(lang, n)} L`, (n) => fmtNum(lang, n)]}
            {...emptyChart} />
        </section>
      </div>

      {/* ---------- Investment vs payout ---------- */}
      <section className="card p-5 mt-3 rise">
        <SectionHead icon="payout" title={t(lang, 'investmentVsPayout')} />
        <GroupedBars
          data={buckets.map((b) => ({ label: b.label, income: b.investment, expense: b.payout }))}
          labels={[t(lang, 'investment'), t(lang, 'payout')]}
          format={money} hint={t(lang, 'tapBarHint')} {...emptyChart} />
      </section>

      {/* ---------- Livestock + investor summaries ---------- */}
      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <section className="card p-5 rise">
          <SectionHead icon="cow" title={t(lang, 'livestockMix')}
            action={<span className="chip bg-orange-50 text-orange-800 tabular-nums">
              {t(lang, 'total')} {fmtNum(lang, stock.total)}</span>} />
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
        </section>

        <section className="card p-5 rise">
          <SectionHead icon="users" title={t(lang, 'investorSummary')}
            action={<a href="#/investor" className="btn btn-ghost !min-h-10 !py-1.5">{t(lang, 'investorPanel')}</a>} />
          <dl className="dash-dl">
            <div><dt>{t(lang, 'investors')}</dt><dd>{fmtNum(lang, (data.investors || []).length)}</dd></div>
            <div><dt>{t(lang, 'investment')}</dt><dd>{money(all.investment)}</dd></div>
            <div><dt>{t(lang, 'payout')}</dt><dd>{money(all.payout)}</dd></div>
            <div><dt>{t(lang, 'roi')}</dt><dd>{fmtNum(lang, roi, 1)}%</dd></div>
            <div><dt>{t(lang, 'farmProfit')}</dt><dd className={all.profit >= 0 ? 'text-orange-800' : 'text-red-600'}>{money(all.profit)}</dd></div>
            <div><dt>{t(lang, 'distributable')}</dt><dd>{money(distributable)}</dd></div>
          </dl>
        </section>
      </div>

      {/* ---------- Activity + tasks/dues ---------- */}
      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <section className="card p-5 rise">
          <SectionHead icon="task" title={t(lang, 'recentActivity')} />
          {transactions.length > 0 ? (
            <ul className="dash-timeline">
              {transactions.map((r) => (
                <li key={r.id}>
                  <a href={r.route} className="dash-tx">
                    <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${r.amount >= 0 ? 'bg-orange-50 text-orange-700' : 'bg-stone-100 text-stone-600'}`}>
                      <Icon name={r.icon} size={17} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-stone-800 truncate">{r.title || '—'}</span>
                      <time className="block text-xs text-stone-400">{fmtDate(lang, r.date)}</time>
                    </span>
                    <b className={`tabular-nums ${r.amount >= 0 ? 'text-orange-700' : 'text-stone-700'}`}>
                      {r.amount >= 0 ? '+' : ''}{money(r.amount)}
                    </b>
                  </a>
                </li>
              ))}
            </ul>
          ) : activity.length > 0 ? (
            <ul className="space-y-2.5">
              {activity.slice(0, 7).map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                  <span className="flex-1 text-stone-700 font-medium">{lang === 'bn' ? a.bn : a.en}</span>
                  <time className="text-xs text-stone-400 shrink-0">
                    {new Date(a.at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dash-chart-empty">
              <p className="font-semibold text-stone-600 text-sm">{t(lang, 'empty')}</p>
              <p className="text-xs text-stone-400 mt-0.5">{t(lang, 'emptyHint')}</p>
            </div>
          )}
        </section>

        <section className="card p-5 rise">
          <SectionHead icon="bell" title={t(lang, 'tasksDues')} />
          {taskDueRows.length === 0 ? (
            <div className="dash-chart-empty">
              <span className="w-12 h-12 rounded-full bg-orange-50 text-orange-700 grid place-items-center">
                <Icon name="check" size={22} />
              </span>
              <p className="font-semibold text-stone-600 text-sm mt-2">{t(lang, 'noTasksDues')}</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {taskDueRows.map((r) => {
                const overdue = r.date && r.date < today
                return (
                  <li key={r.id}>
                    <a href={r.route} className="dash-tx">
                      <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${overdue ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>
                        <Icon name={r.icon} size={17} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold text-stone-800 truncate">{r.title || '—'}</span>
                        <span className="block text-xs text-stone-400">
                          {r.date ? fmtDate(lang, r.date) : t(lang, 'upcoming')}{r.sub ? ` · ${r.sub}` : ''}
                        </span>
                      </span>
                      {r.amount > 0 && <b className="tabular-nums text-stone-800">{money(r.amount)}</b>}
                      {overdue && <span className="chip bg-red-50 text-red-700">{t(lang, 'overdue')}</span>}
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
