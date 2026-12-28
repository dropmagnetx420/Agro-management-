import { useState } from 'react'
import { expenseBreakdown, livestock, monthlySeries, totals } from '../lib/calc'
import { MODULES } from '../lib/entities'
import { t, type TKey } from '../lib/i18n'
import { useStore } from '../lib/store'
import { download, fmtMoney, fmtNum, num, toCsv } from '../lib/util'
import { Donut, GroupedBars } from './Charts'
import Icon from './Icon'
import { PageHead } from './ui'

const PERIODS: [string, TKey][] = [['today', 'today'], ['week', 'week'], ['month', 'month'], ['year', 'year'], ['all', 'allTime']]

export default function Reports() {
  const { lang, data, settings } = useStore()
  const [period, setPeriod] = useState('all')
  const tot = totals(data, period); const stock = livestock(data)
  const money = (n: number) => fmtMoney(lang, n)
  const rows: [string, string][] = [
    [t(lang, 'totalIncome'), money(tot.income)], [t(lang, 'totalSales'), money(tot.sales)],
    [t(lang, 'totalExpense'), money(tot.expense)], [t(lang, 'totalPurchases'), money(tot.purchases)],
    [t(lang, 'feedCost'), money(tot.feedCost)], [t(lang, 'netProfit'), money(tot.profit)],
    [t(lang, 'investment'), money(tot.investment)], [t(lang, 'payout'), money(tot.payout)],
    [t(lang, 'milkLiters'), fmtNum(lang, tot.milk)], [t(lang, 'eggs'), fmtNum(lang, tot.eggs)],
    [t(lang, 'livestock'), fmtNum(lang, stock.total)],
    [t(lang, 'mortality'), fmtNum(lang, (data.mortality || []).reduce((a, r) => a + num(r.quantity), 0))],
  ]
  const exportSummary = () => download('biswas-agro-report.csv',
    toCsv([t(lang, 'summary'), t(lang, 'amount')], rows), 'text/csv;charset=utf-8')
  const exportModule = (key: string) => {
    const def = MODULES.find((m) => m.key === key)!
    download(`${key}.csv`, toCsv(def.fields.map((f) => f[lang]),
      (data[key] || []).map((r) => def.fields.map((f) => r[f.key] ?? ''))), 'text/csv;charset=utf-8')
  }

  return (
    <div>
      <PageHead title={t(lang, 'reports')} sub={settings.farmName || t(lang, 'farmName')}
        action={(
          <div className="flex gap-2 no-print">
            <button className="btn btn-ghost" onClick={exportSummary}><Icon name="download" size={17} />CSV</button>
            <button className="btn btn-brand" onClick={() => window.print()}><Icon name="print" size={17} />{t(lang, 'print')}</button>
          </div>
        )} />
      <div className="flex gap-1.5 mb-4 overflow-x-auto no-scrollbar no-print" role="tablist">
        {PERIODS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={period === key} onClick={() => setPeriod(key)}
            className={`btn shrink-0 ${period === key ? 'btn-brand' : 'btn-ghost'}`}>{t(lang, label)}</button>
        ))}
      </div>

      <section className="card p-5">
        <h2 className="font-bold text-lg text-stone-900">{settings.farmName || t(lang, 'farmName')} — {t(lang, 'summary')}</h2>
        <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 mt-4">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 py-2.5 border-b border-[#F3EBDD]">
              <dt className="text-stone-500 font-medium text-sm">{label}</dt>
              <dd className="font-bold text-stone-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid lg:grid-cols-5 gap-3 mt-3">
        <section className="card p-5 lg:col-span-3">
          <h2 className="font-bold text-stone-900 mb-4">{t(lang, 'chartIncomeExpense')}</h2>
          <GroupedBars data={monthlySeries(data, 12)} labels={[t(lang, 'income'), t(lang, 'expense')]} />
        </section>
        <section className="card p-5 lg:col-span-2">
          <h2 className="font-bold text-stone-900 mb-4">{t(lang, 'expenseBreakdown')}</h2>
          <Donut data={expenseBreakdown(data)} centerLabel={t(lang, 'totalExpense')} format={money} />
        </section>
      </div>

      <section className="card p-5 mt-3 no-print">
        <h2 className="font-bold text-stone-900 mb-3">{t(lang, 'exportCsv')} — {t(lang, 'modules')}</h2>
        <div className="flex flex-wrap gap-2">
          {MODULES.map((m) => (
            <button key={m.key} className="btn btn-ghost !min-h-10 !py-1.5 text-sm" onClick={() => exportModule(m.key)}>
              <Icon name={m.icon} size={15} />{m[lang]}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
