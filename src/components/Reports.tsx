import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { downloadCSV, money, monthLabel, pct, todayISO } from '../lib/format'
import { investorStats, monthlyPL, sectorPL, totals } from '../lib/calc'
import { SECTORS } from '../lib/entities'
import Icon from './Icon'
import { Avatar, CountUp, PageHeader } from './ui'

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
    <div className="space-y-5 sm:space-y-6">
      <PageHeader icon="chart" title={t(lang, 'reports')}
        sub={`${state.settings.farmName} · ${state.settings.address} · ${state.settings.phone}`}>
        <button className="btn btn-amber" onClick={() => window.print()}>
          <Icon name="printer" size={17} /> {t(lang, 'print')}
        </button>
      </PageHeader>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {([
          [t(lang, 'totalIncome'), tot.income, 'trendUp', 'from-emerald-400 to-emerald-700'],
          [t(lang, 'totalExpense'), tot.expense, 'trendDown', 'from-harvest-300 to-harvest-600'],
          [t(lang, 'netProfit'), tot.profit, 'coins', 'from-forest-500 to-forest-900'],
          [t(lang, 'cashBalance'), tot.cash, 'wallet', 'from-teal-400 to-teal-700'],
        ] as const).map(([label, v, icon, tile], i) => (
          <article key={String(label)} className={`card card-hover rise rise-${i + 1} p-4 sm:p-5`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-stone-500 sm:text-xs">{label}</p>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${tile}`}>
                <Icon name={icon} size={19} />
              </span>
            </div>
            <p className="mt-2 break-words text-[1.35rem] font-extrabold leading-none tracking-tight text-forest-950 sm:text-[1.65rem]">
              <CountUp value={Number(v)} format={(x) => money(x, lang, bnNum)} />
            </p>
          </article>
        ))}
      </section>

      <article className="card rise overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5 sm:px-6">
          <h2 className="font-display text-lg font-black tracking-tight text-forest-950 sm:text-xl">{t(lang, 'monthlyPL')}</h2>
          <button className="btn btn-ghost no-print !min-h-10" onClick={exportPL}>
            <Icon name="download" size={15} /> {t(lang, 'exportCsv')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="data min-w-[560px]">
            <thead><tr>
              <th>{t(lang, 'month')}</th><th className="num">{t(lang, 'income')}</th><th className="num">{t(lang, 'expense')}</th><th className="num">{t(lang, 'profit')}</th>
            </tr></thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <td className="font-semibold">{monthLabel(m.month, lang)} {m.month.slice(0, 4)}</td>
                  <td className="num tnum font-semibold text-stone-700">{money(m.income, lang, bnNum)}</td>
                  <td className="num tnum font-semibold text-stone-700">{money(m.expense, lang, bnNum)}</td>
                  <td className={`num tnum font-extrabold ${m.profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{money(m.profit, lang, bnNum)}</td>
                </tr>
              ))}
              <tr className="bg-gradient-to-r from-forest-50 to-amber-50 font-extrabold">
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
        <h2 className="font-display px-5 pt-5 text-lg font-black tracking-tight text-forest-950 sm:px-6 sm:text-xl">{t(lang, 'sectorSummary')}</h2>
        <div className="overflow-x-auto">
          <table className="data min-w-[560px]">
            <thead><tr>
              <th>{t(lang, 'sector')}</th><th className="num">{t(lang, 'income')}</th><th className="num">{t(lang, 'expense')}</th><th className="num">{t(lang, 'profit')}</th>
            </tr></thead>
            <tbody>
              {sectors.map((s) => (
                <tr key={s.sector}>
                  <td><span className="pill bg-forest-50 text-forest-800 ring-1 ring-forest-100">{sectorLabel(s.sector)}</span></td>
                  <td className="num tnum font-semibold text-stone-700">{money(s.income, lang, bnNum)}</td>
                  <td className="num tnum font-semibold text-stone-700">{money(s.expense, lang, bnNum)}</td>
                  <td className={`num tnum font-extrabold ${s.profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{money(s.profit, lang, bnNum)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="card rise overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5 sm:px-6">
          <h2 className="font-display text-lg font-black tracking-tight text-forest-950 sm:text-xl">{t(lang, 'investorStatement')}</h2>
          <button className="btn btn-ghost no-print !min-h-10" onClick={exportStatement}>
            <Icon name="download" size={15} /> {t(lang, 'exportCsv')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="data min-w-[760px]">
            <thead><tr>
              <th>{lang === 'bn' ? 'নাম' : 'Name'}</th>
              <th className="num">{t(lang, 'invested')}</th><th className="num">{t(lang, 'sharePct')}</th>
              <th className="num">{t(lang, 'earned')}</th><th className="num">{t(lang, 'paid')}</th><th className="num">{t(lang, 'pending')}</th><th className="num">{t(lang, 'roi')}</th>
            </tr></thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.investor.id}>
                  <td><span className="flex items-center gap-3"><Avatar name={String(s.investor.name)} size={34} /><span className="font-extrabold text-forest-950">{String(s.investor.name)}</span></span></td>
                  <td className="num tnum font-semibold text-stone-700">{money(s.invested, lang, bnNum)}</td>
                  <td className="num tnum font-semibold text-stone-700">{pct(s.sharePct, lang, bnNum)}</td>
                  <td className="num tnum font-semibold text-stone-700">{money(s.earned, lang, bnNum)}</td>
                  <td className="num tnum font-bold text-emerald-700">{money(s.paid, lang, bnNum)}</td>
                  <td className="num tnum font-bold text-amber-700">{money(s.pending, lang, bnNum)}</td>
                  <td className="num"><span className="pill bg-forest-50 text-forest-800 ring-1 ring-forest-100">{pct(s.roi, lang, bnNum)}</span></td>
                </tr>
              ))}
              <tr className="bg-gradient-to-r from-forest-50 to-amber-50 font-extrabold">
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
