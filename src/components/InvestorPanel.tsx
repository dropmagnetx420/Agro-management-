import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { fmtDate, money, monthLabel, num, pct, todayISO } from '../lib/format'
import { investorStats, monthlyPL, totals } from '../lib/calc'
import { AreaChart } from './Charts'
import { SECTORS } from '../lib/entities'
import Icon from './Icon'

export default function InvestorPanel() {
  const { state, lang, investorId, setInvestorId } = useStore()
  const bnNum = state.settings.bnNumerals
  const data = state.data
  const stats = useMemo(() => investorStats(data), [data])
  const me = stats.find((s) => s.investor.id === investorId) || stats[0]
  const months = useMemo(() => monthlyPL(data, 12), [data])
  const tot = useMemo(() => totals(data, todayISO()), [data])
  const myPayouts = useMemo(
    () => (data.distributions || [])
      .filter((d) => d.investorId === me?.investor.id)
      .sort((a, b) => String(b.period).localeCompare(String(a.period))),
    [data, me],
  )
  const myInvestments = useMemo(
    () => (data.investments || [])
      .filter((i) => i.investorId === me?.investor.id)
      .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [data, me],
  )

  if (!me) {
    return <div className="card rise p-8 text-center text-stone-500">{t(lang, 'noData')}</div>
  }

  const cards = [
    { icon: 'coins', label: t(lang, 'myInvestment'), value: money(me.invested, lang, bnNum) },
    { icon: 'pie', label: t(lang, 'myShare'), value: pct(me.sharePct, lang, bnNum) },
    { icon: 'trendUp', label: t(lang, 'profitEarned'), value: money(me.earned, lang, bnNum) },
    { icon: 'check', label: t(lang, 'profitPaid'), value: money(me.paid, lang, bnNum) },
    { icon: 'calendar', label: t(lang, 'profitPending'), value: money(me.pending, lang, bnNum) },
    { icon: 'chart', label: t(lang, 'roi'), value: pct(me.roi, lang, bnNum) },
  ]

  return (
    <div className="space-y-5">
      <header className="rise flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-forest-900 sm:text-3xl">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-800 text-harvest-400">
              <Icon name="users" size={22} />
            </span>
            {t(lang, 'investorPanel')}
          </h1>
          <p className="mt-1.5 text-sm text-stone-500">
            {String(me.investor.name)} · {String(me.investor.phone || '')}
          </p>
        </div>
        <label className="no-print min-w-60">
          <span className="label">{t(lang, 'selectInvestor')}</span>
          <select className="input" value={me.investor.id} onChange={(e) => setInvestorId(e.target.value)}>
            {stats.map((s) => (
              <option key={s.investor.id} value={s.investor.id}>{String(s.investor.name)}</option>
            ))}
          </select>
        </label>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        {cards.map((c, i) => (
          <article key={c.label} className={`card rise rise-${(i % 3) + 1} p-4 sm:p-5`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-500 sm:text-[13px]">{c.label}</p>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest-50 text-forest-700">
                <Icon name={c.icon} size={18} />
              </span>
            </div>
            <p className="mt-1.5 break-words text-xl font-extrabold tracking-tight text-forest-950 sm:text-2xl">{c.value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise p-5 xl:col-span-2">
          <h2 className="mb-3 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'monthlyProfit')}</h2>
          <AreaChart data={months.map((m) => ({ label: monthLabel(m.month, lang), a: Math.round(m.profit * 0.6 * (me.sharePct / 100)) }))} />
          <p className="mt-2 text-xs text-stone-500">
            {lang === 'bn'
              ? 'খামারের মাসিক লাভের ৬০% বিনিয়োগকারীদের মধ্যে অংশ অনুযায়ী বণ্টন হয় — এখানে আপনার অংশ দেখানো হচ্ছে।'
              : '60% of monthly farm profit is shared among investors by stake — this shows your portion.'}
          </p>
        </article>
        <article className="card rise rise-1 p-5">
          <h2 className="mb-4 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'farmOverview')}</h2>
          <dl className="space-y-3 text-sm">
            {[
              [t(lang, 'totalInvestment'), money(tot.investment, lang, bnNum)],
              [t(lang, 'netProfit'), money(tot.profit, lang, bnNum)],
              [t(lang, 'cattleCount'), `${num(tot.cattle, lang, bnNum)} ${t(lang, 'heads')}`],
              [t(lang, 'poultryCount'), `${num(tot.poultry, lang, bnNum)} ${t(lang, 'pieces')}`],
              [t(lang, 'todayMilk'), `${num(tot.todayMilk, lang, bnNum)} ${t(lang, 'litre')}`],
              [t(lang, 'todayEggs'), `${num(tot.todayEggs, lang, bnNum)} ${t(lang, 'pieces')}`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-dashed border-stone-200 pb-2 last:border-0">
                <dt className="text-stone-500">{k}</dt>
                <dd className="font-extrabold text-forest-900">{v}</dd>
              </div>
            ))}
          </dl>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="card rise overflow-hidden">
          <h2 className="px-5 pt-5 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'payoutHistory')}</h2>
          <div className="overflow-x-auto p-2">
            <table className="data min-w-[420px]">
              <thead><tr>
                <th>{t(lang, 'month')}</th><th>{t(lang, 'sharePct')}</th><th>{t(lang, 'amount')}</th><th>{lang === 'bn' ? 'অবস্থা' : 'Status'}</th><th>{t(lang, 'date')}</th>
              </tr></thead>
              <tbody>
                {myPayouts.map((d) => (
                  <tr key={d.id}>
                    <td className="font-semibold">{String(d.period)}</td>
                    <td>{pct(Number(d.sharePct || 0), lang, bnNum)}</td>
                    <td className="font-bold text-forest-900">{money(Number(d.payout), lang, bnNum)}</td>
                    <td>
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${d.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {d.status === 'paid' ? t(lang, 'paid') : t(lang, 'pending')}
                      </span>
                    </td>
                    <td>{fmtDate(String(d.date), lang, bnNum)}</td>
                  </tr>
                ))}
                {myPayouts.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-stone-500">{t(lang, 'noData')}</td></tr>}
              </tbody>
            </table>
          </div>
        </article>

        <article className="card rise rise-1 overflow-hidden">
          <h2 className="px-5 pt-5 text-base font-extrabold text-forest-900 sm:text-lg">{t(lang, 'myInvestment')}</h2>
          <div className="overflow-x-auto p-2">
            <table className="data min-w-[420px]">
              <thead><tr>
                <th>{t(lang, 'date')}</th><th>{t(lang, 'sector')}</th><th>{t(lang, 'amount')}</th>
              </tr></thead>
              <tbody>
                {myInvestments.map((i) => (
                  <tr key={i.id}>
                    <td>{fmtDate(String(i.date), lang, bnNum)}</td>
                    <td>{(() => { const o = SECTORS.find((x) => x.value === i.sector); return o ? (lang === 'bn' ? o.bn : o.en) : String(i.sector) })()}</td>
                    <td className="font-bold text-forest-900">{money(Number(i.amount), lang, bnNum)}</td>
                  </tr>
                ))}
                {myInvestments.length === 0 && <tr><td colSpan={3} className="py-10 text-center text-stone-500">{t(lang, 'noData')}</td></tr>}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  )
}
