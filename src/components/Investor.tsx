import { totals } from '../lib/calc'
import { t } from '../lib/i18n'
import { useStore } from '../lib/store'
import { fmtDate, fmtMoney, fmtNum, num } from '../lib/util'
import { Donut } from './Charts'
import Icon from './Icon'
import { Empty, Kpi, PageHead } from './ui'

export default function Investor() {
  const { lang, data, settings, session } = useStore()
  const all = totals(data)
  const money = (n: number) => fmtMoney(lang, n)
  const distributable = Math.max(0, all.profit) * (settings.profitShare / 100)
  const roi = all.investment > 0 ? (all.payout / all.investment) * 100 : 0

  const byInvestor = new Map<string, { invested: number; paid: number }>()
  for (const r of data.investments || []) {
    const e = byInvestor.get(String(r.investor)) || { invested: 0, paid: 0 }
    e.invested += num(r.amount); byInvestor.set(String(r.investor), e)
  }
  for (const r of data.profit || []) {
    const e = byInvestor.get(String(r.investor)) || { invested: 0, paid: 0 }
    if (String(r.status || '').includes('পরিশোধিত')) e.paid += num(r.amount)
    byInvestor.set(String(r.investor), e)
  }
  const mine = session ? [...byInvestor.entries()].find(([name]) =>
    name.toLowerCase() === session.name.toLowerCase() || name.toLowerCase() === session.email.toLowerCase()) : undefined

  return (
    <div>
      <PageHead title={t(lang, 'investorPanel')} sub={`${settings.farmName || t(lang, 'farmName')} • ${t(lang, 'portfolio')}`} />
      {session && !session.approved && (
        <p className="card p-4 mb-4 !border-amber-200 bg-amber-50 text-amber-900 font-medium text-sm" role="alert">{t(lang, 'notApproved')}</p>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi icon="invest" label={t(lang, 'investment')} value={all.investment} format={money} tone="brand" />
        <Kpi icon="payout" label={t(lang, 'payout')} value={all.payout} format={money} tone="dark" />
        <Kpi icon="report" label={t(lang, 'farmProfit')} value={all.profit} format={money} tone="soft" sub={`${t(lang, 'distributable')} ${money(distributable)}`} />
        <Kpi icon="tag" label={t(lang, 'roi')} value={roi} format={(n) => `${fmtNum(lang, n)}%`} tone="soft" sub={`${t(lang, 'profitShare')}: ${fmtNum(lang, settings.profitShare)}%`} />
      </div>

      {mine && (
        <section className="card p-5 mt-3 bg-gradient-to-br from-orange-50 to-white !border-orange-200">
          <h2 className="font-bold text-stone-900">{t(lang, 'myShare')} — {mine[0]}</h2>
          <div className="grid grid-cols-3 gap-3 mt-3 text-center">
            <div><p className="text-xs font-semibold text-stone-500">{t(lang, 'myInvestment')}</p><p className="text-lg sm:text-2xl font-bold text-stone-900">{money(mine[1].invested)}</p></div>
            <div><p className="text-xs font-semibold text-stone-500">{t(lang, 'myPayout')}</p><p className="text-lg sm:text-2xl font-bold text-orange-700">{money(mine[1].paid)}</p></div>
            <div><p className="text-xs font-semibold text-stone-500">{t(lang, 'roi')}</p>
              <p className="text-lg sm:text-2xl font-bold text-stone-900">{fmtNum(lang, mine[1].invested ? (mine[1].paid / mine[1].invested) * 100 : 0)}%</p></div>
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-5 gap-3 mt-3">
        <section className="card p-5 lg:col-span-2">
          <h2 className="font-bold text-stone-900 mb-4">{t(lang, 'investmentVsPayout')}</h2>
          <Donut centerLabel={t(lang, 'total')} format={money} data={[
            { label: t(lang, 'investment'), value: all.investment },
            { label: t(lang, 'payout'), value: all.payout },
          ].filter((d) => d.value > 0)} />
        </section>
        <section className="card p-5 lg:col-span-3 overflow-hidden">
          <h2 className="font-bold text-stone-900 mb-3">{t(lang, 'allInvestors')}</h2>
          {byInvestor.size === 0 ? <Empty icon="users" /> : (
            <ul className="divide-y divide-[#F3EBDD]">
              {[...byInvestor.entries()].map(([name, v]) => (
                <li key={name} className="py-3 flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-orange-50 text-orange-700 grid place-items-center shrink-0"><Icon name="worker" size={19} /></span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-stone-800 truncate">{name}</span>
                    <span className="block text-xs text-stone-400 font-semibold">
                      {all.investment ? fmtNum(lang, (v.invested / all.investment) * 100) : 0}% {t(lang, 'myShare')}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-bold text-stone-900">{money(v.invested)}</span>
                    <span className="block text-xs font-semibold text-orange-700">{t(lang, 'myPayout')}: {money(v.paid)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5 mt-3">
        <h2 className="font-bold text-stone-900 mb-3">{t(lang, 'payoutHistory')}</h2>
        {(data.profit || []).length === 0 ? <Empty icon="payout" /> : (
          <ul className="divide-y divide-[#F3EBDD]">
            {[...(data.profit || [])].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20).map((r) => (
              <li key={r.id} className="py-2.5 flex items-center gap-3 text-sm">
                <span className="flex-1 min-w-0">
                  <b className="text-stone-800">{String(r.investor)}</b>
                  <span className="text-stone-400 font-medium"> • {String(r.period || fmtDate(lang, String(r.date || '')))}</span>
                </span>
                <span className={`chip ${String(r.status || '').includes('পরিশোধিত') ? 'bg-orange-50 text-orange-800' : 'bg-amber-50 text-amber-800'}`}>
                  {String(r.status || '').split('/')[lang === 'bn' ? 0 : 1]?.trim()}
                </span>
                <b className="text-stone-900">{money(num(r.amount))}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
