import { useState } from 'react'
import { alerts, expenseBreakdown, livestock, monthlySeries, totals } from '../lib/calc'
import { t, type TKey } from '../lib/i18n'
import { useStore } from '../lib/store'
import { fmtMoney, fmtNum, num, sumBy } from '../lib/util'
import { Donut, GroupedBars, Sparkline } from './Charts'
import Icon from './Icon'
import { Kpi, PageHead } from './ui'

const PERIODS: [string, TKey][] = [['today', 'today'], ['week', 'week'], ['month', 'month'], ['year', 'year'], ['all', 'allTime']]

export default function Dashboard() {
  const { lang, data, activity, settings, canEdit } = useStore()
  const [period, setPeriod] = useState('month')
  const tot = totals(data, period); const all = totals(data)
  const stock = livestock(data)
  const series = monthlySeries(data)
  const due = (data.loans || []).filter((r) => !String(r.status || '').includes('পরিশোধিত'))
    .reduce((a, r) => a + num(r.amount) - num(r.paid), 0)
  const assetValue = sumBy(data.assets || [], 'value')
  const salary = (data.employees || []).filter((r) => String(r.status || '').includes('কর্মরত')).reduce((a, r) => a + num(r.salary), 0)
  const alertList = alerts(data)
  const money = (n: number) => fmtMoney(lang, n)

  return (
    <div>
      <PageHead title={t(lang, 'dashboard')} back={false}
        sub={`${settings.farmName || t(lang, 'farmName')} • ${t(lang, 'summary')}`}
        action={<a href="#/reports" className="btn btn-ghost"><Icon name="report" size={17} />{t(lang, 'reports')}</a>} />

      {!settings.setupDone && canEdit && (
        <section className="card p-5 mb-5 !border-orange-200 bg-gradient-to-br from-orange-50 to-white rise">
          <h2 className="font-bold text-lg text-stone-900">{t(lang, 'setupTitle')}</h2>
          <p className="text-sm text-stone-500 mt-1 max-w-xl">{t(lang, 'setupHint')}</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <a href="#/settings" className="btn btn-brand">1. {t(lang, 'settings')}</a>
            <a href="#/m/cattle" className="btn btn-ghost">2. {t(lang, 'cows')}</a>
            <a href="#/m/investors" className="btn btn-ghost">3. {t(lang, 'investors')}</a>
            <a href="#/m/income" className="btn btn-ghost">4. {t(lang, 'income')}</a>
          </div>
        </section>
      )}

      <div className="flex gap-1.5 mb-4 overflow-x-auto no-scrollbar" role="tablist" aria-label={t(lang, 'summary')}>
        {PERIODS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={period === key} onClick={() => setPeriod(key)}
            className={`btn shrink-0 ${period === key ? 'btn-brand' : 'btn-ghost'}`}>{t(lang, label)}</button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi icon="income" label={t(lang, 'totalIncome')} value={tot.income + tot.sales} format={money} tone="brand" sub={`${t(lang, 'sales')} ${money(tot.sales)}`} />
        <Kpi icon="expense" label={t(lang, 'totalExpense')} value={tot.expense + tot.purchases} format={money} tone="dark" sub={`${t(lang, 'purchases')} ${money(tot.purchases)}`} />
        <Kpi icon="payout" label={t(lang, 'netProfit')} value={tot.profit} format={money} tone="soft" sub={`${t(lang, 'feedCost')} ${money(tot.feedCost)}`} />
        <Kpi icon="invest" label={t(lang, 'investment')} value={all.investment} format={money} tone="soft" sub={`${t(lang, 'payout')} ${money(all.payout)}`} />
        <Kpi icon="cow" label={t(lang, 'livestock')} value={stock.total} format={(n) => fmtNum(lang, n)} tone="soft"
          sub={`${t(lang, 'cows')} ${fmtNum(lang, stock.cattle)} • ${t(lang, 'chickens')} ${fmtNum(lang, stock.poultry)} • ${t(lang, 'goats')} ${fmtNum(lang, stock.goats)}`} />
        <Kpi icon="milk" label={t(lang, 'production')} value={tot.milk} format={(n) => `${fmtNum(lang, n)} L`} tone="soft" sub={`${t(lang, 'eggs')}: ${fmtNum(lang, tot.eggs)}`} />
        <Kpi icon="loan" label={t(lang, 'dueAmount')} value={due} format={money} tone="soft" sub={`${t(lang, 'salaryCost')} ${money(salary)}`} />
        <Kpi icon="asset" label={t(lang, 'assetValue')} value={assetValue} format={money} tone="soft" sub={`${t(lang, 'investors')}: ${fmtNum(lang, (data.investors || []).length)}`} />
      </div>

      <div className="grid lg:grid-cols-5 gap-3 mt-3">
        <section className="card p-5 lg:col-span-3">
          <h2 className="font-bold text-stone-900 mb-4">{t(lang, 'chartIncomeExpense')}</h2>
          <GroupedBars data={series} labels={[t(lang, 'income'), t(lang, 'expense')]} />
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#F3EBDD]">
            <span className="text-sm font-semibold text-stone-500">{t(lang, 'thisMonthProfit')}</span>
            <Sparkline values={series.map((s) => Math.max(0, s.income - s.expense))} />
            <b className={totals(data, 'month').profit >= 0 ? 'text-orange-700' : 'text-red-600'}>{money(totals(data, 'month').profit)}</b>
          </div>
        </section>
        <section className="card p-5 lg:col-span-2">
          <h2 className="font-bold text-stone-900 mb-4">{t(lang, 'expenseBreakdown')}</h2>
          <Donut data={expenseBreakdown(data)} centerLabel={t(lang, 'totalExpense')} format={money} />
        </section>
      </div>

      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <section className="card p-5">
          <h2 className="font-bold text-stone-900 flex items-center gap-2 mb-3">
            <span className="text-amber-600"><Icon name="bell" /></span>{t(lang, 'alerts')}
          </h2>
          {alertList.length === 0 ? <p className="text-sm text-stone-400">{t(lang, 'noAlerts')}</p> : (
            <ul className="space-y-2">
              {alertList.map((a, i) => (
                <li key={i}><a href={a.route} className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5 text-sm font-medium text-stone-700 hover:border-amber-300 transition-colors">
                  <Icon name="alert" size={16} className="text-amber-600 shrink-0" />{lang === 'bn' ? a.bn : a.en}</a></li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-5">
          <h2 className="font-bold text-stone-900 mb-3">{t(lang, 'recentActivity')}</h2>
          {activity.length === 0 ? <p className="text-sm text-stone-400">{t(lang, 'empty')}</p> : (
            <ul className="space-y-2.5">
              {activity.slice(0, 8).map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                  <span className="flex-1 text-stone-700 font-medium">{lang === 'bn' ? a.bn : a.en}</span>
                  <time className="text-xs text-stone-400 shrink-0">{new Date(a.at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
