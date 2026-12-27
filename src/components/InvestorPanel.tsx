import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { fmtDate, money, monthLabel, num, pct, todayISO } from '../lib/format'
import { investorStats, monthlyPL, totals } from '../lib/calc'
import { AreaChart } from './Charts'
import { SECTORS } from '../lib/entities'
import Icon from './Icon'
import { Avatar, CountUp, Donut, PageHeader } from './ui'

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
    return (
      <div className="card rise px-6 py-16 text-center">
        <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-[1.4rem] bg-forest-50 text-forest-600 ring-1 ring-forest-100">
          <Icon name="users" size={30} />
        </span>
        <p className="text-sm font-semibold text-stone-500">{t(lang, 'noData')}</p>
      </div>
    )
  }

  const paidFrac = me.earned ? (me.paid / me.earned) * 100 : 0
  const cards = [
    { icon: 'pie', label: t(lang, 'myShare'), raw: me.sharePct, fmt: (v: number) => pct(v, lang, bnNum), tile: 'from-harvest-300 to-harvest-600' },
    { icon: 'trendUp', label: t(lang, 'profitEarned'), raw: me.earned, fmt: (v: number) => money(v, lang, bnNum), tile: 'from-emerald-400 to-emerald-700' },
    { icon: 'check', label: t(lang, 'profitPaid'), raw: me.paid, fmt: (v: number) => money(v, lang, bnNum), tile: 'from-teal-400 to-teal-700' },
    { icon: 'calendar', label: t(lang, 'profitPending'), raw: me.pending, fmt: (v: number) => money(v, lang, bnNum), tile: 'from-orange-400 to-amber-700' },
  ]

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader icon="users" title={t(lang, 'investorPanel')}
        sub={<span className="inline-flex items-center gap-2">
          <Avatar name={String(me.investor.name)} size={22} />
          <span className="font-bold text-forest-900">{String(me.investor.name)}</span>
          {me.investor.phone ? <span>· {String(me.investor.phone)}</span> : null}
        </span>}>
        <label className="min-w-60">
          <span className="sr-only">{t(lang, 'selectInvestor')}</span>
          <select className="input !rounded-full !bg-white/90 font-bold shadow-sm" value={me.investor.id}
            onChange={(e) => setInvestorId(e.target.value)} aria-label={t(lang, 'selectInvestor')}>
            {stats.map((s) => (
              <option key={s.investor.id} value={s.investor.id}>{String(s.investor.name)}</option>
            ))}
          </select>
        </label>
      </PageHeader>

      {/* portfolio hero */}
      <section className="dark-panel grad-border rise relative overflow-hidden rounded-[2rem] p-6 shadow-2xl shadow-forest-950/35 sm:p-8">
        <div className="pattern-dots pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(60%_80%_at_85%_10%,black,transparent)]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-harvest-500/25 blur-3xl" />
        <div className="relative grid items-center gap-7 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-harvest-300 ring-1 ring-white/20">
              <Icon name="sparkles" size={13} /> {t(lang, 'portfolio')}
            </p>
            <p className="mt-5 text-sm font-bold text-emerald-100/75">{t(lang, 'myInvestment')}</p>
            <p className="tnum font-display mt-1 text-5xl font-black leading-none tracking-tight sm:text-6xl">
              <CountUp value={me.invested} format={(v) => money(v, lang, bnNum)} />
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[13px] font-extrabold">
              <span className="glass rounded-full px-3.5 py-1.5">{t(lang, 'myShare')}: {pct(me.sharePct, lang, bnNum)}</span>
              <span className="glass rounded-full px-3.5 py-1.5">{t(lang, 'roi')}: <span className="text-harvest-300">{pct(me.roi, lang, bnNum)}</span></span>
              <span className="glass rounded-full px-3.5 py-1.5">{t(lang, 'totalEarned')}: {money(me.earned, lang, bnNum)}</span>
            </div>
            <div className="mt-6 max-w-md">
              <div className="mb-2 flex justify-between text-xs font-extrabold text-emerald-100/80">
                <span>{t(lang, 'profitPaid')}</span>
                <span className="tnum">{pct(paidFrac, lang, bnNum)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/12 shadow-inner">
                <div className="h-full rounded-full bg-gradient-to-r from-harvest-300 to-harvest-500 shadow-[0_0_14px_rgba(251,191,36,.7)]"
                  style={{ width: `${paidFrac}%`, transition: 'width 1.1s cubic-bezier(.22,.8,.3,1)' }} />
              </div>
              <p className="mt-2 text-xs font-semibold text-emerald-100/65">
                {money(me.paid, lang, bnNum)} / {money(me.earned, lang, bnNum)} · {t(lang, 'profitPending')}: {money(me.pending, lang, bnNum)}
              </p>
            </div>
          </div>
          <div className="glass grad-border mx-auto flex w-full max-w-xs flex-col items-center rounded-[1.75rem] px-5 py-6">
            <Donut size={168} thickness={22}
              segments={[
                { label: t(lang, 'profitPaid'), value: me.paid, color: '#f59e0b' },
                { label: t(lang, 'profitPending'), value: me.pending, color: '#34d399' },
              ]}
              centerTop={pct(me.roi, lang, bnNum)} centerBottom={t(lang, 'roi')} />
            <div className="mt-4 flex gap-4 text-xs font-extrabold text-emerald-50/90">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-harvest-500" />{t(lang, 'paid')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />{t(lang, 'pending')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* stat cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((c, i) => (
          <article key={c.label} className={`card card-hover rise rise-${(i % 4) + 1} p-4 sm:p-5`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-stone-500 sm:text-xs">{c.label}</p>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${c.tile}`}>
                <Icon name={c.icon} size={19} />
              </span>
            </div>
            <p className="mt-2 break-words text-[1.35rem] font-extrabold leading-none tracking-tight text-forest-950 sm:text-[1.65rem]">
              <CountUp value={c.raw} format={c.fmt} />
            </p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card rise overflow-hidden p-5 sm:p-6 xl:col-span-2">
          <h2 className="font-display text-lg font-black tracking-tight text-forest-950 sm:text-xl">{t(lang, 'monthlyProfit')}</h2>
          <AreaChart data={months.map((m) => ({ label: monthLabel(m.month, lang), a: Math.round(m.profit * 0.6 * (me.sharePct / 100)) }))} />
          <p className="mt-1 rounded-2xl bg-cream/80 px-4 py-3 text-xs font-medium leading-relaxed text-stone-500 ring-1 ring-forest-900/[.05]">
            {lang === 'bn'
              ? 'খামারের মাসিক লাভের ৬০% বিনিয়োগকারীদের মধ্যে অংশ অনুযায়ী বণ্টন হয় — এখানে আপনার অংশ দেখানো হচ্ছে।'
              : '60% of monthly farm profit is shared among investors by stake — this shows your portion.'}
          </p>
        </article>
        <article className="card rise rise-1 p-5 sm:p-6">
          <h2 className="font-display mb-4 text-lg font-black tracking-tight text-forest-950 sm:text-xl">{t(lang, 'farmOverview')}</h2>
          <dl className="space-y-1">
            {[
              ['coins', t(lang, 'totalInvestment'), money(tot.investment, lang, bnNum)],
              ['trendUp', t(lang, 'netProfit'), money(tot.profit, lang, bnNum)],
              ['cow', t(lang, 'cattleCount'), `${num(tot.cattle, lang, bnNum)} ${t(lang, 'heads')}`],
              ['egg', t(lang, 'poultryCount'), `${num(tot.poultry, lang, bnNum)} ${t(lang, 'pieces')}`],
              ['milk', t(lang, 'todayMilk'), `${num(tot.todayMilk, lang, bnNum)} ${t(lang, 'litre')}`],
              ['egg', t(lang, 'todayEggs'), `${num(tot.todayEggs, lang, bnNum)} ${t(lang, 'pieces')}`],
            ].map(([icon, k, v]) => (
              <div key={k} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-cream/80">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                  <Icon name={icon} size={16} />
                </span>
                <dt className="flex-1 text-sm font-semibold text-stone-500">{k}</dt>
                <dd className="tnum text-sm font-extrabold text-forest-950">{v}</dd>
              </div>
            ))}
          </dl>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="card rise overflow-hidden">
          <h2 className="font-display px-5 pt-5 text-lg font-black tracking-tight text-forest-950 sm:px-6 sm:text-xl">{t(lang, 'payoutHistory')}</h2>
          <ul className="relative px-4 py-4 sm:px-5">
            <span className="absolute bottom-8 left-[2.1rem] top-8 w-px bg-gradient-to-b from-harvest-300 via-forest-200 to-transparent" aria-hidden="true" />
            {myPayouts.map((d) => (
              <li key={d.id} className="relative flex items-center gap-3.5 rounded-2xl px-2 py-2.5 transition hover:bg-cream/70">
                <span className={`z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-md ring-4 ring-white ${d.status === 'paid' ? 'bg-gradient-to-br from-emerald-400 to-emerald-700' : 'bg-gradient-to-br from-harvest-300 to-harvest-600'}`}>
                  <Icon name={d.status === 'paid' ? 'check' : 'clock'} size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold text-forest-950">{String(d.period)}</span>
                  <span className="block text-xs font-medium text-stone-500">
                    {t(lang, 'sharePct')} {pct(Number(d.sharePct || 0), lang, bnNum)} · {fmtDate(String(d.date), lang, bnNum)}
                  </span>
                </span>
                <span className="text-right">
                  <span className="tnum block text-sm font-extrabold text-forest-950">{money(Number(d.payout), lang, bnNum)}</span>
                  <span className={`pill mt-1 ${d.status === 'paid' ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200' : 'bg-amber-100 text-amber-800 ring-1 ring-amber-200'}`}>
                    {d.status === 'paid' ? t(lang, 'paid') : t(lang, 'pending')}
                  </span>
                </span>
              </li>
            ))}
            {myPayouts.length === 0 && <li className="py-10 text-center text-sm font-semibold text-stone-500">{t(lang, 'noData')}</li>}
          </ul>
        </article>

        <article className="card rise rise-1 overflow-hidden">
          <h2 className="font-display px-5 pt-5 text-lg font-black tracking-tight text-forest-950 sm:px-6 sm:text-xl">{t(lang, 'myInvestment')}</h2>
          <div className="overflow-x-auto">
            <table className="data min-w-[420px]">
              <thead><tr>
                <th>{t(lang, 'date')}</th><th>{t(lang, 'sector')}</th><th className="num">{t(lang, 'amount')}</th>
              </tr></thead>
              <tbody>
                {myInvestments.map((i) => (
                  <tr key={i.id}>
                    <td className="font-semibold text-stone-700">{fmtDate(String(i.date), lang, bnNum)}</td>
                    <td>
                      <span className="pill bg-forest-50 text-forest-800 ring-1 ring-forest-100">
                        {(() => { const o = SECTORS.find((x) => x.value === i.sector); return o ? (lang === 'bn' ? o.bn : o.en) : String(i.sector) })()}
                      </span>
                    </td>
                    <td className="num"><span className="tnum font-extrabold text-forest-950">{money(Number(i.amount), lang, bnNum)}</span></td>
                  </tr>
                ))}
                {myInvestments.length === 0 && <tr><td colSpan={3} className="py-10 text-center font-semibold text-stone-500">{t(lang, 'noData')}</td></tr>}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  )
}
