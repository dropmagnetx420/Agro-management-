import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { downloadCSV, money, monthLabel, pct, todayISO } from '../lib/format'
import { investorStats, monthlyPL, sectorPL, totals } from '../lib/calc'
import { SECTORS } from '../lib/entities'
import Icon from './Icon'

export default function Reports() {
  const { state, lang } = useStore()
  const bnNum = state.settings.bnNumerals
  const data = state.data
  const months = useMemo(() => monthlyPL(data, 12), [data])
  const sectors = useMemo(() => sectorPL(data), [data])
  const stats = useMemo(() => investorStats(data), [data])
  const tot = useMemo(() => totals(data, todayISO()), [data])
  const sectorLabel = (s: string) => {
    const o = SECTORS.find((x) => x.value === s)
    return o ? (lang === 'bn' ? o.bn : o.en) : s
  }

  const exportPL = () =>
    downloadCSV(`monthly-pl-${todayISO()}.csv`, [
      [t(lang, 'month'), t(lang, 'income'), t(lang, 'expense'), t(lang, 'profit')],
      ...months.map((m) => [m.month, m.income, m.expense, m.profit]),
    ])

  const exportStatement = () =>
    downloadCSV(`investor-statement-${todayISO()}.csv`, [
      [lang === 'bn' ? 'নাম' : 'Name', t(lang, 'invested'), t(lang, 'sharePct'), t(lang, 'earned'), t(lang, 'paid'), t(lang, 'pending'), t(lang, 'roi')],
      ...stats.map((s) => [String(s.investor.name), s.invested, s.sharePct.toFixed(1), s.earned, s.paid, s.pending, s.roi.toFixed(1)]),
    ])

  return (
    <div className="space-y-5">
      <header className="rise flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-forest-900 sm:text-3xl">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-800 text-harvest-400">
              <Icon name="chart" size={22} />
            </span>
            {t(lang, 'reports')}
          </h1>
          <p className="mt-1.5 text-sm text-stone-500">
            {state.settings.farmName} · {state.settings.address} · {state.settings.phone}
          </p>
        </div>
        <button className="btn btn-ghost no-print" onClick={() => window.print()}>
          <Icon name="printer" size={17} /> {t(lang, 'print')}
        </button>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          [t(lang, 'totalIncome'), tot.income],
          [t(lang, 'totalExpense'), tot.expense],
          [t(lang, 'netProfit'), tot.profit],
          [t(lang, 'cashBalance'), tot.cash],
        ].map(([label, v]) => (
          <article key={String(label)} className="card rise p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">{label}</p>
            <p className="mt-1.5 break-words text-xl font-extrabold text-forest-950 sm:text-2xl">{money(Number(v), lang, bnNum)}</p>
          </article>
        ))}
      </section>

      <article className="card rise overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
          <h2 className="text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'monthlyPL')}</h2>
          <button className="btn btn-ghost no-print !min-h-10" onClick={exportPL}>
            <Icon name="download" size={15} /> {t(lang, 'exportCsv')}
          </button>
        </div>
        <div className="overflow-x-auto p-2">
          <table className="data min-w-[560px]">
            <thead><tr>
              <th>{t(lang, 'month')}</th><th>{t(lang, 'income')}</th><th>{t(lang, 'expense')}</th><th>{t(lang, 'profit')}</th>
            </tr></thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <td className="font-semibold">{monthLabel(m.month, lang)} {m.month.slice(0, 4)}</td>
                  <td>{money(m.income, lang, bnNum)}</td>
                  <td>{money(m.expense, lang, bnNum)}</td>
                  <td className={`font-extrabold ${m.profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{money(m.profit, lang, bnNum)}</td>
                </tr>
              ))}
              <tr className="bg-forest-50 font-extrabold">
                <td>{t(lang, 'total')}</td>
                <td>{money(months.reduce((s, m) => s + m.income, 0), lang, bnNum)}</td>
                <td>{money(months.reduce((s, m) => s + m.expense, 0), lang, bnNum)}</td>
                <td>{money(months.reduce((s, m) => s + m.profit, 0), lang, bnNum)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>

      <article className="card rise overflow-hidden">
        <h2 className="px-5 pt-5 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'sectorSummary')}</h2>
        <div className="overflow-x-auto p-2">
          <table className="data min-w-[560px]">
            <thead><tr>
              <th>{t(lang, 'sector')}</th><th>{t(lang, 'income')}</th><th>{t(lang, 'expense')}</th><th>{t(lang, 'profit')}</th>
            </tr></thead>
            <tbody>
              {sectors.map((s) => (
                <tr key={s.sector}>
                  <td className="font-semibold">{sectorLabel(s.sector)}</td>
                  <td>{money(s.income, lang, bnNum)}</td>
                  <td>{money(s.expense, lang, bnNum)}</td>
                  <td className={`font-extrabold ${s.profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{money(s.profit, lang, bnNum)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="card rise overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
          <h2 className="text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'investorStatement')}</h2>
          <button className="btn btn-ghost no-print !min-h-10" onClick={exportStatement}>
            <Icon name="download" size={15} /> {t(lang, 'exportCsv')}
          </button>
        </div>
        <div className="overflow-x-auto p-2">
          <table className="data min-w-[760px]">
            <thead><tr>
              <th>{lang === 'bn' ? 'নাম' : 'Name'}</th>
              <th>{t(lang, 'invested')}</th><th>{t(lang, 'sharePct')}</th>
              <th>{t(lang, 'earned')}</th><th>{t(lang, 'paid')}</th><th>{t(lang, 'pending')}</th><th>{t(lang, 'roi')}</th>
            </tr></thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.investor.id}>
                  <td className="font-semibold">{String(s.investor.name)}</td>
                  <td>{money(s.invested, lang, bnNum)}</td>
                  <td>{pct(s.sharePct, lang, bnNum)}</td>
                  <td>{money(s.earned, lang, bnNum)}</td>
                  <td className="text-emerald-700">{money(s.paid, lang, bnNum)}</td>
                  <td className="text-amber-700">{money(s.pending, lang, bnNum)}</td>
                  <td className="font-bold">{pct(s.roi, lang, bnNum)}</td>
                </tr>
              ))}
              <tr className="bg-forest-50 font-extrabold">
                <td>{t(lang, 'total')}</td>
                <td>{money(stats.reduce((a, s) => a + s.invested, 0), lang, bnNum)}</td>
                <td>{pct(100, lang, bnNum)}</td>
                <td>{money(stats.reduce((a, s) => a + s.earned, 0), lang, bnNum)}</td>
                <td>{money(stats.reduce((a, s) => a + s.paid, 0), lang, bnNum)}</td>
                <td>{money(stats.reduce((a, s) => a + s.pending, 0), lang, bnNum)}</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </div>
  )
}
