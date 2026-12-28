import { useMemo, useState } from 'react'
import { livestock, periodBuckets, prevTotals, totals } from '../lib/calc'
import { t, type TKey } from '../lib/i18n'
import { useStore } from '../lib/store'
import { fmtDate, fmtMoney, fmtNum, inPeriod, num, type Rec } from '../lib/util'
import { AreaChart, Donut, DualTrend, GroupedBars, Sparkline } from './Charts'
import { CountUp } from './CountUp'
import Icon from './Icon'
import './dashboard.css'
import './premium.css'

const PERIODS: [string, TKey][] = [
  ['today', 'today'], ['week', 'week'], ['month', 'month'], ['year', 'year'], ['all', 'allTime'],
]
const isPaid = (r: Rec) => String(r.status || '').includes('পরিশোধিত')

function Trend({ cur, prev, lang }: { cur: number; prev: number | null; lang: 'bn' | 'en' }) {
  if (prev === null || (prev === 0 && cur === 0))
    return <span className="dash-trend is-flat">{t(lang, 'noPrevData')}</span>
  if (prev === 0) return <span className="dash-trend is-good">▲ {t(lang, 'vsPrev')}</span>
  const pct = ((cur - prev) / Math.abs(prev)) * 100
  const up = pct >= 0
  return (
    <span className={`dash-trend ${Math.abs(pct) < 0.5 ? 'is-flat' : up ? 'is-good' : 'is-bad'}`} title={t(lang, 'vsPrev')}>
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

interface Inv {
  name: string; email: string; phone: string; status: string; shareRecord: number
  invested: number; paid: number; pending: number
  investments: Rec[]; payouts: Rec[]
}

export default function Investor() {
  const { lang, data, settings, session, canEdit, photo } = useStore()
  const [period, setPeriod] = useState('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'investment' | 'payout' | 'roi'>('investment')
  const [open, setOpen] = useState<string | null>(null)
  const money = (n: number) => fmtMoney(lang, n)
  const farmName = settings.farmName || t(lang, 'farmName')

  const all = useMemo(() => totals(data), [data])
  const tot = useMemo(() => totals(data, period), [data, period])
  const prev = useMemo(() => prevTotals(data, period), [data, period])
  const buckets = useMemo(() => periodBuckets(data, period, lang), [data, period, lang])
  const stock = useMemo(() => livestock(data), [data])

  const investors = useMemo<Inv[]>(() => {
    const map = new Map<string, Inv>()
    const get = (name: string) => {
      const key = name.trim().toLowerCase() || '—'
      let inv = map.get(key)
      if (!inv) {
        inv = { name: name.trim() || '—', email: '', phone: '', status: '', shareRecord: 0, invested: 0, paid: 0, pending: 0, investments: [], payouts: [] }
        map.set(key, inv)
      }
      return inv
    }
    for (const r of data.investors || []) {
      const inv = get(String(r.name || ''))
      inv.email = String(r.email || ''); inv.phone = String(r.phone || '')
      inv.status = String(r.status || ''); inv.shareRecord = num(r.sharePercent)
    }
    for (const r of data.investments || []) {
      const inv = get(String(r.investor || ''))
      inv.invested += num(r.amount); inv.investments.push(r)
    }
    for (const r of data.profit || []) {
      const inv = get(String(r.investor || ''))
      if (isPaid(r)) inv.paid += num(r.amount); else inv.pending += num(r.amount)
      inv.payouts.push(r)
    }
    for (const inv of map.values()) {
      inv.investments.sort((a, b) => String(b.date).localeCompare(String(a.date)))
      inv.payouts.sort((a, b) => String(b.date).localeCompare(String(a.date)))
    }
    return [...map.values()]
  }, [data])

  const paidAll = investors.reduce((a, i) => a + i.paid, 0)
  const pendingAll = investors.reduce((a, i) => a + i.pending, 0)
  const portfolio = all.investment + pendingAll
  const roi = all.investment > 0 ? (paidAll / all.investment) * 100 : 0
  const distributable = Math.max(0, all.profit) * (num(settings.profitShare) / 100)
  const periodPaid = (data.profit || [])
    .filter((r) => isPaid(r) && inPeriod(String(r.date || ''), period))
    .reduce((a, r) => a + num(r.amount), 0)

  const mine = session ? investors.find((i) =>
    i.name.toLowerCase() === session.name.toLowerCase() ||
    (i.email && i.email.toLowerCase() === session.email.toLowerCase())) : undefined
  const shareOf = (i: Inv) => i.shareRecord > 0 ? i.shareRecord
    : all.investment > 0 ? (i.invested / all.investment) * 100 : 0
  const roiOf = (i: Inv) => i.invested > 0 ? (i.paid / i.invested) * 100 : 0

  const rankOf = useMemo(() => {
    const ranked = [...investors].sort((a, b) => b.invested - a.invested)
    return new Map(ranked.map((i, idx) => [i.name.toLowerCase(), idx + 1]))
  }, [investors])

  const visible = investors
    .filter((i) => !query.trim() || i.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      i.email.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === 'payout' ? b.paid - a.paid : sort === 'roi' ? roiOf(b) - roiOf(a) : b.invested - a.invested)

  const pendingRows = (data.profit || []).filter((r) => !isPaid(r))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const payoutRows = [...(data.profit || [])]
    .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20)

  const cumulative = useMemo(() => {
    let run = 0
    return buckets.map((b) => { run += b.payout; return { label: b.label, value: run } })
  }, [buckets])

  const hour = new Date().getHours()
  const greeting = t(lang, hour < 5 ? 'greetingNight' : hour < 12 ? 'greetingMorning'
    : hour < 17 ? 'greetingAfternoon' : hour < 21 ? 'greetingEvening' : 'greetingNight')
  const dateLine = new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const emptyChart = { emptyTitle: t(lang, 'chartEmpty'), emptyHint: t(lang, 'chartEmptyHint') }
  const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase() || 'ব'

  const quickAdd = (key: string) => {
    try { sessionStorage.setItem('ba2_quick_add', key) } catch { /* ignore */ }
    location.hash = `#/m/${key}`
  }
  const statusLabel = (r: Rec) =>
    String(r.status || '').split('/')[lang === 'bn' ? 0 : 1]?.trim() || (isPaid(r) ? t(lang, 'paid') : t(lang, 'pending'))

  return (
    <div className="dash">
      {/* ---------- Premium hero ---------- */}
      <section className="dash-hero rise">
        <div className="relative z-10 flex flex-wrap items-start gap-4">
          <div className="flex-1 min-w-0 basis-full sm:basis-auto">
            <p className="text-orange-200/90 text-sm font-semibold">
              {greeting}{session?.name ? `, ${session.name.split(' ')[0]}` : ''}
            </p>
            <h1 className="display-font text-2xl sm:text-[34px] leading-tight font-bold text-white mt-1">
              {t(lang, 'investorPanel')}
            </h1>
            <p className="text-stone-300 text-sm mt-1">{farmName} · {t(lang, 'investorWelcome')} · {dateLine}</p>
          </div>
          {session && (
            <div className="hidden sm:flex items-center gap-3 shrink-0">
              <span className="prem-avatar" style={{ width: 52, height: 52, fontSize: 20 }} aria-hidden="true">
                {photo ? <img src={photo} alt="" /> : initials(session.name)}
              </span>
              <span className="hidden sm:block">
                <span className="block font-bold text-white leading-tight">{session.name}</span>
                <span className="block text-xs text-orange-200/90 font-semibold">
                  {t(lang, session.role === 'admin' ? 'admin' : 'investor')}
                </span>
              </span>
            </div>
          )}
        </div>
        <div className="relative z-10 mt-5 flex flex-wrap items-end justify-between gap-4">
          <div className="dash-segmented" role="tablist" aria-label={t(lang, 'summary')}>
            {PERIODS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={period === key}
                onClick={() => setPeriod(key)} className={period === key ? 'is-active' : ''}>
                {t(lang, label)}
              </button>
            ))}
          </div>
          <div className="hero-stat">
            <p className="hs-label text-[11px] font-bold tracking-wide text-orange-200/80 uppercase">{t(lang, 'portfolioValue')}</p>
            <p className="hs-value text-2xl sm:text-[32px] font-bold text-white tabular-nums leading-tight">
              <CountUp value={portfolio} format={money} />
            </p>
            <p className="hidden sm:block text-xs text-stone-300 font-medium">{t(lang, 'portfolioSub')}</p>
          </div>
        </div>
      </section>

      {session && !session.approved && (
        <p className="card p-4 mt-3 !border-amber-200 bg-amber-50 text-amber-900 font-medium text-sm" role="alert">
          {t(lang, 'notApproved')}
        </p>
      )}

      {/* ---------- Admin quick add ---------- */}
      {canEdit && (
        <section aria-label={t(lang, 'quickAdd')} className="mt-3 no-print">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {([
              ['investors', 'users', 'addInvestor'], ['investments', 'invest', 'addInvestment'],
              ['profit', 'payout', 'addPayout'],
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
              <p className="text-sm font-semibold text-orange-100">{t(lang, 'investment')}</p>
              <Trend cur={tot.investment} prev={prev ? prev.investment : null} lang={lang} />
            </div>
            <p className="dash-kpi-big"><CountUp value={all.investment} format={money} /></p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-orange-100/90 font-medium">
              <span>{t(lang, 'periodInvestment')}: <b className="text-white tabular-nums">{money(tot.investment)}</b></span>
              <span>{t(lang, 'totalInvestors')}: <b className="text-white tabular-nums">{fmtNum(lang, investors.length)}</b></span>
            </div>
            <div className="mt-3 opacity-90">
              <Sparkline values={buckets.map((b) => b.investment)} color="#FDBA74" height={40} />
            </div>
          </div>
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="payout" size={16} className="text-orange-700" />{t(lang, 'receivedTotal')}</p>
          <p className="dash-kpi-value text-orange-800"><CountUp value={paidAll} format={money} /></p>
          <p className="dash-kpi-sub">{t(lang, 'periodPayout')}: <b className="tabular-nums">{money(periodPaid)}</b></p>
          <Sparkline values={buckets.map((b) => b.payout)} height={30} />
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="bell" size={16} className="text-amber-700" />{t(lang, 'pendingPayout')}</p>
          <p className="dash-kpi-value text-stone-900"><CountUp value={pendingAll} format={money} /></p>
          <p className="dash-kpi-sub">{t(lang, 'distributable')}: <b className="tabular-nums">{money(distributable)}</b></p>
          <p className="dash-kpi-sub">{t(lang, 'profitShare')}: {fmtNum(lang, num(settings.profitShare))}%</p>
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="report" size={16} className="text-orange-700" />{t(lang, 'roi')}</p>
          <div className="flex items-center gap-3">
            <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${t(lang, 'roi')} ${fmtNum(lang, roi, 1)}%`}>
              <circle cx="32" cy="32" r="26" fill="none" stroke="#F3EBDD" strokeWidth="8" />
              <circle className="prem-gauge" cx="32" cy="32" r="26" fill="none" stroke="#C2410C" strokeWidth="8"
                strokeLinecap="round" strokeDasharray={2 * Math.PI * 26}
                strokeDashoffset={2 * Math.PI * 26 * (1 - Math.min(100, roi) / 100)}
                style={{ transformOrigin: '32px 32px' }} />
              <text x="32" y="37" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1C1917">
                {fmtNum(lang, roi, roi < 10 ? 1 : 0)}%
              </text>
            </svg>
            <div className="min-w-0">
              <p className="dash-kpi-value text-stone-900">
                <CountUp value={roi} format={(n) => `${fmtNum(lang, n, 1)}%`} />
              </p>
              <p className="dash-kpi-sub">{t(lang, 'payoutRatio')}</p>
            </div>
          </div>
        </article>

        <article className="card dash-kpi rise">
          <p className="dash-kpi-label"><Icon name="tag" size={16} className="text-orange-700" />
            {mine ? t(lang, 'myShare') : t(lang, 'sharePercent')}</p>
          <p className="dash-kpi-value text-stone-900">
            <CountUp value={mine ? shareOf(mine) : num(settings.profitShare)}
              format={(n) => `${fmtNum(lang, n, 1)}%`} />
          </p>
          <p className="dash-kpi-sub">
            {mine ? `${mine.name} · ${t(lang, 'myInvestment')} ${money(mine.invested)}`
              : `${t(lang, 'profitShare')}: ${fmtNum(lang, num(settings.profitShare))}%`}
          </p>
          <p className="dash-kpi-sub">{t(lang, 'totalInvestors')}: {fmtNum(lang, investors.length)}</p>
        </article>
      </div>

      {/* ---------- My share ---------- */}
      {mine && (
        <section className="card p-5 mt-3 bg-gradient-to-br from-orange-50 to-white !border-orange-200 rise">
          <SectionHead icon="users" title={`${t(lang, 'myShare')} — ${mine.name}`}
            action={<span className="chip bg-orange-100 text-orange-800 tabular-nums">
              {t(lang, 'rank')} {fmtNum(lang, rankOf.get(mine.name.toLowerCase()) || 0)}</span>} />
          <dl className="dash-dl" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))' }}>
            <div><dt>{t(lang, 'myInvestment')}</dt><dd>{money(mine.invested)}</dd></div>
            <div><dt>{t(lang, 'myPayout')}</dt><dd className="text-orange-800">{money(mine.paid)}</dd></div>
            <div><dt>{t(lang, 'pendingPayout')}</dt><dd>{money(mine.pending)}</dd></div>
            <div><dt>{t(lang, 'roi')}</dt><dd>{fmtNum(lang, roiOf(mine), 1)}%</dd></div>
          </dl>
          <span className="prem-share-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, shareOf(mine))}%` }} />
          </span>
          <p className="text-xs font-semibold text-stone-400 mt-1.5">
            {t(lang, 'shareOfTotal')} {fmtNum(lang, shareOf(mine), 1)}%
          </p>
        </section>
      )}

      {investors.length === 0 ? (
        <section className="card p-8 mt-3 text-center rise">
          <span className="w-16 h-16 mx-auto rounded-full bg-orange-50 text-orange-600 grid place-items-center">
            <Icon name="users" size={30} />
          </span>
          <h2 className="font-bold text-lg text-stone-900 mt-4">{t(lang, 'noInvestors')}</h2>
          <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
            {canEdit ? t(lang, 'noInvestorsAdmin') : t(lang, 'noInvestorsGuest')}
          </p>
          {canEdit && (
            <button type="button" onClick={() => quickAdd('investors')} className="btn btn-brand mt-5">
              <Icon name="plus" size={17} />{t(lang, 'addInvestor')}
            </button>
          )}
        </section>
      ) : (
        <>
          {/* ---------- Charts ---------- */}
          <div className="grid lg:grid-cols-5 gap-3 mt-3">
            <section className="card p-5 lg:col-span-3 rise">
              <SectionHead icon="invest" title={t(lang, 'investmentVsPayout')} />
              <GroupedBars
                data={buckets.map((b) => ({ label: b.label, income: b.investment, expense: b.payout }))}
                labels={[t(lang, 'investment'), t(lang, 'payout')]}
                format={money} hint={t(lang, 'tapBarHint')} {...emptyChart} />
            </section>
            <section className="card p-5 lg:col-span-2 rise">
              <SectionHead icon="users" title={t(lang, 'shareDonut')} />
              <Donut centerLabel={t(lang, 'investment')} format={money} {...emptyChart}
                data={[...investors].sort((a, b) => b.invested - a.invested)
                  .map((i) => ({ label: i.name, value: i.invested })).filter((d) => d.value > 0)} />
            </section>
          </div>

          <div className="grid lg:grid-cols-2 gap-3 mt-3">
            <section className="card p-5 rise">
              <SectionHead icon="payout" title={t(lang, 'cumulativePayout')} />
              <AreaChart data={cumulative} format={money} ariaLabel={t(lang, 'cumulativePayout')} {...emptyChart} />
            </section>
            <section className="card p-5 rise">
              <SectionHead icon="report" title={t(lang, 'profitTrend')} />
              <DualTrend
                data={buckets.map((b) => ({
                  label: b.label, a: b.profit,
                  b: Math.max(0, b.profit) * (num(settings.profitShare) / 100),
                }))}
                labels={[t(lang, 'farmProfit'), t(lang, 'distributable')]}
                formats={[money, money]} {...emptyChart} />
            </section>
          </div>

          {/* ---------- Investor list ---------- */}
          <section className="card p-5 mt-3 rise">
            <SectionHead icon="users" title={t(lang, 'topInvestors')}
              action={<span className="chip bg-orange-50 text-orange-800 tabular-nums">
                {fmtNum(lang, investors.length)}</span>} />
            <div className="flex flex-col sm:flex-row gap-2 mb-3 no-print">
              <label className="relative flex-1">
                <span className="sr-only">{t(lang, 'searchInvestor')}</span>
                <input className="input !pl-11" value={query} onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(lang, 'searchInvestor')} type="search" />
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">
                  <Icon name="search" size={18} />
                </span>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-sm font-semibold text-stone-500">{t(lang, 'sortLabel')}</span>
                <select className="input !w-auto" value={sort} aria-label={t(lang, 'sortLabel')}
                  onChange={(e) => setSort(e.target.value as typeof sort)}>
                  <option value="investment">{t(lang, 'sortInvestment')}</option>
                  <option value="payout">{t(lang, 'sortPayout')}</option>
                  <option value="roi">{t(lang, 'sortRoi')}</option>
                </select>
              </label>
            </div>
            {visible.length === 0 ? (
              <p className="text-center text-stone-400 font-medium py-8">{t(lang, 'noResults')}</p>
            ) : (
              <ul className="divide-y divide-[#F3EBDD]">
                {visible.map((inv) => {
                  const key = inv.name.toLowerCase()
                  const rank = rankOf.get(key) || 0
                  const isOpen = open === key
                  const inactive = inv.status.includes('নিষ্ক্রিয়')
                  return (
                    <li key={key}>
                      <button type="button" className="prem-inv-row" aria-expanded={isOpen}
                        aria-label={`${inv.name} — ${t(lang, isOpen ? 'hideDetails' : 'details')}`}
                        onClick={() => setOpen(isOpen ? null : key)}>
                        <span className={`prem-rank ${rank <= 3 ? 'is-top' : ''}`}>{fmtNum(lang, rank)}</span>
                        <span className="prem-avatar" style={{ width: 46, height: 46, fontSize: 16 }} aria-hidden="true">
                          {initials(inv.name)}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="font-bold text-stone-800 truncate">{inv.name}</span>
                            {inv.status && (
                              <span className={`chip shrink-0 ${inactive ? 'bg-stone-100 text-stone-500' : 'bg-orange-50 text-orange-800'}`}>
                                {t(lang, inactive ? 'inactive' : 'active')}
                              </span>
                            )}
                          </span>
                          <span className="block text-xs text-stone-400 font-semibold tabular-nums">
                            {fmtNum(lang, shareOf(inv), 1)}% {t(lang, 'sharePercent')} · {t(lang, 'roi')} {fmtNum(lang, roiOf(inv), 1)}%
                            {inv.pending > 0 ? ` · ${t(lang, 'pending')} ${money(inv.pending)}` : ''}
                          </span>
                          <span className="prem-share-bar" aria-hidden="true">
                            <span style={{ width: `${Math.min(100, shareOf(inv))}%` }} />
                          </span>
                        </span>
                        <span className="text-right shrink-0">
                          <span className="block font-bold text-stone-900 tabular-nums">{money(inv.invested)}</span>
                          <span className="block text-xs font-semibold text-orange-700 tabular-nums">
                            {t(lang, 'myPayout')}: {money(inv.paid)}
                          </span>
                        </span>
                        <Icon name="back" size={17} className={`text-stone-400 shrink-0 transition-transform ${isOpen ? '-rotate-90' : 'rotate-180'}`} />
                      </button>
                      {isOpen && (
                        <div className="prem-expand px-2 sm:px-14 pb-4 grid sm:grid-cols-2 gap-4">
                          <div>
                            <h3 className="text-sm font-bold text-stone-700 mb-1.5">{t(lang, 'investmentHistory')}</h3>
                            {inv.investments.length === 0
                              ? <p className="text-sm text-stone-400">{t(lang, 'empty')}</p>
                              : inv.investments.slice(0, 8).map((r) => (
                                <p key={r.id} className="prem-row text-sm">
                                  <span className="flex-1 min-w-0">
                                    <span className="block font-semibold text-stone-700">{fmtDate(lang, String(r.date || ''))}</span>
                                    <span className="block text-xs text-stone-400">
                                      {String(r.method || '').split('/')[lang === 'bn' ? 0 : 1]?.trim()}
                                    </span>
                                  </span>
                                  <b className="tabular-nums text-stone-900">{money(num(r.amount))}</b>
                                </p>
                              ))}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-stone-700 mb-1.5">{t(lang, 'payoutHistory')}</h3>
                            {inv.payouts.length === 0
                              ? <p className="text-sm text-stone-400">{t(lang, 'empty')}</p>
                              : inv.payouts.slice(0, 8).map((r) => (
                                <p key={r.id} className="prem-row text-sm">
                                  <span className="flex-1 min-w-0">
                                    <span className="block font-semibold text-stone-700 truncate">
                                      {String(r.period || fmtDate(lang, String(r.date || '')))}
                                    </span>
                                    <span className="block text-xs text-stone-400">{fmtDate(lang, String(r.date || ''))}</span>
                                  </span>
                                  <span className={`chip ${isPaid(r) ? 'bg-orange-50 text-orange-800' : 'bg-amber-50 text-amber-800'}`}>
                                    {statusLabel(r)}
                                  </span>
                                  <b className="tabular-nums text-stone-900">{money(num(r.amount))}</b>
                                </p>
                              ))}
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* ---------- Payout timeline ---------- */}
          <section className="card p-5 mt-3 rise">
            <SectionHead icon="payout" title={t(lang, 'payoutTimeline')} />
            {pendingRows.length > 0 && (
              <div className="prem-pending p-4 mb-4">
                <p className="flex items-center gap-2 font-bold text-amber-800 text-sm">
                  <Icon name="bell" size={17} />{t(lang, 'nextPayout')} · {money(pendingAll)}
                </p>
                <ul className="mt-2 divide-y divide-amber-100">
                  {pendingRows.slice(0, 5).map((r) => (
                    <li key={r.id} className="prem-row text-sm">
                      <span className="flex-1 min-w-0">
                        <b className="text-stone-800">{String(r.investor)}</b>
                        <span className="text-stone-400 font-medium">
                          {' '}• {String(r.period || fmtDate(lang, String(r.date || '')))}
                        </span>
                      </span>
                      <span className="chip bg-amber-100 text-amber-800">{statusLabel(r)}</span>
                      <b className="tabular-nums text-stone-900">{money(num(r.amount))}</b>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {payoutRows.length === 0 ? (
              <p className="text-center text-stone-400 font-medium py-8">{t(lang, 'empty')}</p>
            ) : (
              <ul className="dash-timeline">
                {payoutRows.map((r) => (
                  <li key={r.id} className="prem-row text-sm">
                    <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${isPaid(r) ? 'bg-orange-50 text-orange-700' : 'bg-amber-50 text-amber-700'}`}>
                      <Icon name="payout" size={17} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-stone-800 truncate">{String(r.investor)}</span>
                      <span className="block text-xs text-stone-400">
                        {String(r.period || '')}{r.period ? ' · ' : ''}{fmtDate(lang, String(r.date || ''))}
                      </span>
                    </span>
                    <span className={`chip ${isPaid(r) ? 'bg-orange-50 text-orange-800' : 'bg-amber-50 text-amber-800'}`}>
                      {statusLabel(r)}
                    </span>
                    <b className="tabular-nums text-stone-900">{money(num(r.amount))}</b>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {/* ---------- Profit rule + farm performance ---------- */}
      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <section className="card p-5 rise bg-gradient-to-br from-stone-900 to-stone-800 !border-0 text-white">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-9 h-9 rounded-xl bg-white/10 text-orange-300 grid place-items-center">
              <Icon name="report" size={18} />
            </span>
            <h2 className="font-bold flex-1">{t(lang, 'profitRule')}</h2>
            <span className="text-3xl font-extrabold tabular-nums text-orange-300">
              {fmtNum(lang, num(settings.profitShare))}%
            </span>
          </div>
          <p className="text-sm text-stone-300 leading-relaxed">
            {t(lang, 'profitRuleText').replace('{pct}', fmtNum(lang, num(settings.profitShare)))}
          </p>
          <div className="grid grid-cols-2 gap-3 mt-4 text-center">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-orange-200/80">{t(lang, 'farmProfit')}</p>
              <p className="font-bold tabular-nums mt-0.5">{money(all.profit)}</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-orange-200/80">{t(lang, 'distributable')}</p>
              <p className="font-bold tabular-nums mt-0.5">{money(distributable)}</p>
            </div>
          </div>
        </section>

        <section className="card p-5 rise">
          <SectionHead icon="leaf" title={t(lang, 'farmPerformance')} />
          <dl className="dash-dl">
            <div><dt>{t(lang, 'netProfit')}</dt>
              <dd className={tot.profit >= 0 ? 'text-orange-800' : 'text-red-600'}>{money(tot.profit)}</dd></div>
            <div><dt>{t(lang, 'grossIncome')}</dt><dd>{money(tot.income + tot.sales)}</dd></div>
            <div><dt>{t(lang, 'grossExpense')}</dt><dd>{money(tot.expense + tot.purchases)}</dd></div>
            <div><dt>{t(lang, 'livestock')}</dt><dd>{fmtNum(lang, stock.total)}</dd></div>
            <div><dt>{t(lang, 'milkLiters')}</dt><dd>{fmtNum(lang, tot.milk)}</dd></div>
            <div><dt>{t(lang, 'eggs')}</dt><dd>{fmtNum(lang, tot.eggs)}</dd></div>
          </dl>
          <p className="text-sm text-stone-500 mt-4 flex gap-2">
            <Icon name="check" size={17} className="text-orange-700 shrink-0 mt-0.5" />
            {t(lang, 'transparencyNote')}
          </p>
          <div className="flex flex-wrap gap-2 mt-4 no-print">
            <a href="#/dashboard" className="btn btn-brand">
              <Icon name="grid" size={16} />{t(lang, 'viewDashboard')}
            </a>
            <a href="#/reports" className="btn btn-ghost">
              <Icon name="report" size={16} />{t(lang, 'viewReports')}
            </a>
          </div>
        </section>
      </div>
    </div>
  )
}
