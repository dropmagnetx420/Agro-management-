import { useEffect, useMemo, useState } from 'react'
import type { EntityDef, FieldDef, Rec } from '../lib/types'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { downloadCSV, fmtDate, money, num, todayISO, uid } from '../lib/format'
import Icon from './Icon'
import { Avatar, ConfirmDialog, CountUp, PageHeader, useToast } from './ui'

export function fieldLabel(f: FieldDef, lang: 'bn' | 'en') {
  return lang === 'bn' ? f.bn : f.en
}

export function displayValue(def: EntityDef, f: FieldDef, rec: Rec, data: Record<string, Rec[]>, lang: 'bn' | 'en', bnNum: boolean): string {
  const v = rec[f.key]
  if (v === undefined || v === '' || v === null) return '—'
  if (f.type === 'money') return money(Number(v), lang, bnNum)
  if (f.type === 'number') return num(Number(v), lang, bnNum, Number.isInteger(Number(v)) ? 0 : 1)
  if (f.type === 'date') return fmtDate(String(v), lang, bnNum)
  if (f.type === 'select') {
    const o = f.options?.find((x) => x.value === v)
    return o ? (lang === 'bn' ? o.bn : o.en) : String(v)
  }
  if (f.type === 'ref' && f.refEntity) {
    const target = (data[f.refEntity] || []).find((r) => r.id === v)
    return target ? String(target[f.refLabel || 'name'] ?? v) : String(v)
  }
  void def
  return String(v)
}

const badgeTone = (v: string) => {
  if (['paid', 'active', 'milking', 'good', 'done'].includes(v)) return 'bg-success/10 text-success ring-1 ring-success/30'
  if (['pending', 'doing', 'pregnant', 'fair', 'open', 'medium'].includes(v)) return 'bg-amber-100 text-amber-800 ring-1 ring-amber-200'
  if (['sick', 'high', 'repair', 'overdue'].includes(v)) return 'bg-red-100 text-red-700 ring-1 ring-red-200'
  return 'bg-stone-100 text-stone-700 ring-1 ring-stone-200'
}

const PAGE = 15
const PEOPLE = ['investors', 'employees', 'cattle']

export default function EntityPage({ def }: { def: EntityDef }) {
  const { state, lang, canEdit, add, update, remove } = useStore()
  const toast = useToast()
  const bnNum = state.settings.bnNumerals
  const records = state.data[def.key] || []
  const [query, setQuery] = useState('')
  const [filterField, setFilterField] = useState('')
  const [filterValue, setFilterValue] = useState('')
  const [editing, setEditing] = useState<Rec | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<Rec | null>(null)
  const [shown, setShown] = useState(PAGE)

  useEffect(() => { setShown(PAGE) }, [query, filterField, filterValue, def.key])

  const selectFields = def.fields.filter((f) => f.type === 'select')
  const tableFields = def.fields.filter((f) => f.table)
  const chipField = selectFields.find((f) => f.key === 'status') || selectFields[0]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return records.filter((rec) => {
      if (filterField && filterValue && String(rec[filterField]) !== filterValue) return false
      if (!q) return true
      const hay = def.fields
        .map((f) => displayValue(def, f, rec, state.data, lang, bnNum))
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [records, query, filterField, filterValue, def, state.data, lang, bnNum])

  const total = def.totalKey
    ? filtered.reduce((s, r) => s + (Number(r[def.totalKey!]) || 0), 0)
    : null
  const totalIsMoney = def.fields.find((f) => f.key === def.totalKey)?.type === 'money'
  const visible = filtered.slice(0, shown)
  const hasFilter = Boolean(query || filterValue)

  const exportCsv = () => {
    const header = def.fields.map((f) => fieldLabel(f, lang))
    const rows = filtered.map((rec) =>
      def.fields.map((f) => {
        const v = rec[f.key]
        if (f.type === 'ref' || f.type === 'select') return displayValue(def, f, rec, state.data, lang, false)
        return v ?? ''
      }),
    )
    downloadCSV(`${def.key}-${todayISO()}.csv`, [header, ...rows])
    toast(t(lang, 'exportCsv'), 'download')
  }

  return (
    <section>
      <PageHeader icon={def.icon} title={lang === 'bn' ? def.bn : def.en}
        sub={<>
          <span className="tnum font-bold text-brand-800">{num(filtered.length, lang, bnNum)}</span> {t(lang, 'records')}
          {total !== null && (
            <> · {lang === 'bn' ? def.totalBn : def.totalEn}:{' '}
              <span className="tnum font-extrabold text-brand-900">
                <CountUp value={total} format={(v) => (totalIsMoney ? money(v, lang, bnNum) : num(Math.round(v), lang, bnNum))} />
              </span>
            </>
          )}
        </>}>
        <button className="btn btn-ghost" onClick={exportCsv}>
          <Icon name="download" size={17} /> {t(lang, 'exportCsv')}
        </button>
        <button className="btn btn-ghost" onClick={() => window.print()}>
          <Icon name="printer" size={17} /> {t(lang, 'print')}
        </button>
        {canEdit ? (
          <button className="btn btn-cta" onClick={() => { setEditing(null); setFormOpen(true) }}>
            <Icon name="plus" size={17} /> {t(lang, 'addNew')}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-950 px-3.5 py-2 text-xs font-extrabold text-honey-300">
            <Icon name="eye" size={14} /> {t(lang, 'viewOnly')}
          </span>
        )}
      </PageHeader>

      {/* toolbar */}
      <div className="no-print card rise rise-1 mb-4 p-3 sm:p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-52 flex-1 sm:max-w-sm">
            <span className="sr-only">{t(lang, 'search')}</span>
            <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input className="input !rounded-full !bg-cream/70 pl-10" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={t(lang, 'search')} type="search" />
          </label>
          {selectFields.slice(0, 2).map((f) => (
            <label key={f.key} className="min-w-40 flex-1 sm:flex-none">
              <span className="sr-only">{fieldLabel(f, lang)}</span>
              <select className="input !rounded-full !bg-cream/70 font-semibold"
                value={filterField === f.key ? filterValue : ''}
                onChange={(e) => { setFilterField(f.key); setFilterValue(e.target.value) }}>
                <option value="">{fieldLabel(f, lang)}: {t(lang, 'all')}</option>
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>{lang === 'bn' ? o.bn : o.en}</option>
                ))}
              </select>
            </label>
          ))}
          {hasFilter && (
            <button className="chip" onClick={() => { setQuery(''); setFilterValue(''); setFilterField('') }}>
              <Icon name="x" size={14} /> {t(lang, 'clearFilter')}
            </button>
          )}
        </div>
        {chipField && (
          <div className="scrollbar-thin mt-3 flex gap-2 overflow-x-auto pb-0.5">
            <button className={`chip ${filterValue === '' ? 'chip-active' : ''}`}
              onClick={() => { setFilterField(chipField.key); setFilterValue('') }}>
              {t(lang, 'all')} · {num(records.length, lang, bnNum)}
            </button>
            {chipField.options?.map((o) => {
              const count = records.filter((r) => String(r[chipField.key]) === o.value).length
              if (!count) return null
              const active = filterField === chipField.key && filterValue === o.value
              return (
                <button key={o.value} className={`chip ${active ? 'chip-active' : ''}`}
                  onClick={() => { setFilterField(chipField.key); setFilterValue(active ? '' : o.value) }}>
                  {lang === 'bn' ? o.bn : o.en} · {num(count, lang, bnNum)}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* table */}
      <div className="card rise rise-2 overflow-hidden">
        <div className="max-h-[68dvh] overflow-auto">
          <table className="data min-w-[680px]">
            <thead>
              <tr>
                {tableFields.map((f) => (
                  <th key={f.key} className={f.type === 'money' || f.type === 'number' ? 'num' : ''}>{fieldLabel(f, lang)}</th>
                ))}
                {canEdit && <th className="no-print text-right">{t(lang, 'actions')}</th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((rec, ri) => (
                <tr key={rec.id} className="group" style={{ animation: `fadeIn .35s ease ${Math.min(ri, 12) * 30}ms both` }}>
                  {tableFields.map((f, fi) => {
                    const raw = String(rec[f.key] ?? '')
                    const isBadge = f.type === 'select' && (f.key === 'status' || f.key === 'priority' || f.key === 'condition')
                    const isFirst = fi === 0
                    const text = displayValue(def, f, rec, state.data, lang, bnNum)
                    return (
                      <td key={f.key} className={f.type === 'money' || f.type === 'number' ? 'num' : ''}>
                        {isBadge && raw ? (
                          <span className={`pill ${badgeTone(raw)}`}>{text}</span>
                        ) : isFirst ? (
                          <span className="flex items-center gap-3">
                            {PEOPLE.includes(def.key)
                              ? <Avatar name={text} size={36} />
                              : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100"><Icon name={def.icon} size={16} /></span>}
                            <span className="font-bold text-brand-950">{text}</span>
                          </span>
                        ) : f.type === 'money' ? (
                          <span className="tnum font-extrabold text-brand-950">{text}</span>
                        ) : f.type === 'ref' ? (
                          <span className="flex items-center gap-2.5">
                            <Avatar name={text} size={30} />
                            <span className="font-semibold text-stone-800">{text}</span>
                          </span>
                        ) : (
                          <span className="font-medium text-stone-700">{text}</span>
                        )}
                      </td>
                    )
                  })}
                  {canEdit && <td className="no-print whitespace-nowrap text-right">
                    <span className="inline-flex gap-1 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                      <button className="icon-btn !bg-brand-50 hover:!bg-brand-100" aria-label={t(lang, 'edit')} title={t(lang, 'edit')}
                        onClick={() => { setEditing(rec); setFormOpen(true) }}>
                        <Icon name="edit" size={16} />
                      </button>
                      <button className="icon-btn !bg-red-50 !text-red-600 hover:!bg-red-100" aria-label={t(lang, 'del')} title={t(lang, 'del')}
                        onClick={() => setDeleting(rec)}>
                        <Icon name="trash" size={16} />
                      </button>
                    </span>
                  </td>}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={tableFields.length + (canEdit ? 1 : 0)} className="py-16 text-center">
                    <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-[1.4rem] bg-gradient-to-br from-brand-50 to-cream text-brand-600 ring-1 ring-brand-100">
                      <Icon name={def.icon} size={30} />
                    </span>
                    <p className="mx-auto max-w-sm text-sm font-semibold leading-relaxed text-stone-500">
                      {records.length === 0 ? (canEdit ? t(lang, 'noData') : t(lang, 'noDataView')) : t(lang, 'noMatch')}
                    </p>
                    {records.length === 0 && canEdit && (
                      <button className="btn btn-cta no-print mt-5" onClick={() => { setEditing(null); setFormOpen(true) }}>
                        <Icon name="plus" size={16} /> {t(lang, 'addNew')}
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-brand-900/[.07] bg-cream/60 px-5 py-3.5">
            <p className="text-[13px] font-bold text-stone-500">
              {t(lang, 'showing')} <span className="tnum text-brand-900">{num(visible.length, lang, bnNum)}</span>
              {' '}{t(lang, 'of')} <span className="tnum text-brand-900">{num(filtered.length, lang, bnNum)}</span> {t(lang, 'records')}
            </p>
            {shown < filtered.length && (
              <button className="btn btn-ghost !min-h-10 !text-[13px]" onClick={() => setShown((s) => s + PAGE)}>
                <Icon name="chevronDown" size={15} /> {lang === 'bn' ? 'আরও দেখুন' : 'Show more'}
              </button>
            )}
          </div>
        )}
      </div>

      {canEdit && deleting && (
        <ConfirmDialog
          title={t(lang, 'deleteTitle')} body={t(lang, 'confirmDelete')}
          confirmLabel={t(lang, 'del')} cancelLabel={t(lang, 'cancel')}
          onClose={() => setDeleting(null)}
          onConfirm={() => { remove(def.key, deleting.id); setDeleting(null); toast(t(lang, 'deletedMsg'), 'trash') }}
        />
      )}

      {canEdit && formOpen && (
        <RecordForm def={def} initial={editing} onClose={() => setFormOpen(false)}
          onSave={(rec) => {
            if (editing) { update(def.key, rec); toast(t(lang, 'updatedMsg')) }
            else { add(def.key, rec); toast(t(lang, 'addedMsg'), 'plus') }
            setFormOpen(false)
          }} />
      )}
    </section>
  )
}

function RecordForm({ def, initial, onClose, onSave }: {
  def: EntityDef
  initial: Rec | null
  onClose: () => void
  onSave: (rec: Rec) => void
}) {
  const { state, lang } = useStore()
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {}
    for (const f of def.fields) {
      if (initial) v[f.key] = String(initial[f.key] ?? '')
      else if (f.type === 'date') v[f.key] = todayISO()
      else if (f.type === 'select') v[f.key] = f.options?.[0]?.value || ''
      else v[f.key] = ''
    }
    return v
  })
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const set = (k: string, val: string) => setValues((v) => ({ ...v, [k]: val }))

  /** Distribution helper: payout = totalProfit × 60% pool × investor share. */
  const autoCalc = () => {
    const totalProfit = Number(values.totalProfit) || 0
    const invId = values.investorId
    const totalInv = (state.data.investments || []).reduce((s, i) => s + Number(i.amount || 0), 0) || 1
    const mine = (state.data.investments || [])
      .filter((i) => i.investorId === invId)
      .reduce((s, i) => s + Number(i.amount || 0), 0)
    const share = (mine / totalInv) * 100
    setValues((v) => ({
      ...v,
      sharePct: (Math.round(share * 10) / 10).toString(),
      payout: Math.round(totalProfit * 0.6 * (share / 100)).toString(),
    }))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    for (const f of def.fields) {
      if (f.required && !String(values[f.key] || '').trim()) {
        setError(`${fieldLabel(f, lang)} — ${t(lang, 'required')}`)
        document.getElementById(`f-${f.key}`)?.focus()
        return
      }
    }
    const rec: Rec = { id: initial?.id || uid() }
    for (const f of def.fields) {
      const raw = values[f.key] ?? ''
      rec[f.key] = f.type === 'number' || f.type === 'money' ? (raw === '' ? 0 : Number(raw)) : raw
    }
    if (def.key === 'production' && !Number(rec.value) && Number(rec.qty) && Number(rec.unitPrice)) {
      rec.value = Math.round(Number(rec.qty) * Number(rec.unitPrice))
    }
    onSave(rec)
  }

  return (
    <div className="fade-in fixed inset-0 z-[60] grid place-items-end bg-brand-950/60 backdrop-blur-sm sm:place-items-center sm:p-4" role="dialog" aria-modal="true"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form onSubmit={submit} className="sheet-up flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] bg-[#FFFDF9] shadow-2xl sm:rounded-[2rem]">
        <div className="dark-panel relative shrink-0 overflow-hidden px-6 py-5 sm:px-7">
          <div className="pattern-dots pointer-events-none absolute inset-0 opacity-30 [mask-image:linear-gradient(90deg,black,transparent)]" />
          <div className="relative flex items-center gap-4">
            <span className="grad-border grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-honey-300 to-honey-600 text-brand-950 shadow-lg">
              <Icon name={def.icon} size={23} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display truncate text-xl font-black tracking-tight text-white sm:text-2xl">
                {initial ? t(lang, 'edit') : t(lang, 'addNew')} — {lang === 'bn' ? def.bn : def.en}
              </h2>
              <p className="text-xs font-semibold text-stone-200/70">{state.settings.farmName}</p>
            </div>
            <button type="button" className="icon-btn !text-white hover:!bg-white/10" onClick={onClose} aria-label={t(lang, 'cancel')}>
              <Icon name="x" size={19} />
            </button>
          </div>
          <span className="mx-auto mt-4 block h-1.5 w-12 rounded-full bg-white/25 sm:hidden" aria-hidden="true" />
        </div>

        <div className="overflow-y-auto px-6 py-5 sm:px-7">
          {error && (
            <p className="mb-4 flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 ring-1 ring-red-100" role="alert">
              <Icon name="alert" size={16} /> {error}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {def.fields.map((f) => (
              <div key={f.key} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
                <label className="label" htmlFor={`f-${f.key}`}>
                  {fieldLabel(f, lang)}{f.required ? <span className="text-honey-600"> *</span> : ''}
                </label>
                {f.type === 'textarea' ? (
                  <textarea id={`f-${f.key}`} className="input" rows={2} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                ) : f.type === 'select' ? (
                  <select id={`f-${f.key}`} className="input font-semibold" value={values[f.key]} onChange={(e) => set(f.key, e.target.value)}>
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{lang === 'bn' ? o.bn : o.en}</option>)}
                  </select>
                ) : f.type === 'ref' && f.refEntity ? (
                  <select id={`f-${f.key}`} className="input font-semibold" value={values[f.key]} onChange={(e) => set(f.key, e.target.value)}>
                    <option value="">—</option>
                    {(state.data[f.refEntity] || []).map((r) => (
                      <option key={r.id} value={r.id}>{String(r[f.refLabel || 'name'] ?? r.id)}</option>
                    ))}
                  </select>
                ) : (
                  <div className="relative">
                    {f.type === 'money' && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-extrabold text-brand-700">৳</span>}
                    <input id={`f-${f.key}`} className={`input ${f.type === 'money' ? 'pl-8 font-bold' : ''}`}
                      type={f.type === 'money' || f.type === 'number' ? 'number' : f.type}
                      step={f.step || (f.type === 'money' ? '1' : undefined)}
                      min={f.type === 'money' || f.type === 'number' ? '0' : undefined}
                      inputMode={f.type === 'money' || f.type === 'number' ? 'decimal' : undefined}
                      value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                  </div>
                )}
              </div>
            ))}
          </div>
          {def.key === 'distributions' && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-3xl bg-gradient-to-br from-brand-50 to-amber-50 px-4 py-3.5 ring-1 ring-brand-100">
              <button type="button" className="btn btn-primary !min-h-10" onClick={autoCalc}>
                <Icon name="pie" size={16} /> {t(lang, 'autoCalc')}
              </button>
              <p className="text-xs font-medium leading-relaxed text-stone-500">{t(lang, 'autoCalcHint')}</p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 gap-2.5 border-t border-brand-900/[.07] bg-white/85 px-6 py-4 pb-[max(env(safe-area-inset-bottom),1rem)] backdrop-blur sm:justify-end sm:px-7">
          <button type="button" className="btn btn-ghost flex-1 sm:flex-none" onClick={onClose}>{t(lang, 'cancel')}</button>
          <button type="submit" className="btn btn-cta flex-1 sm:min-w-40 sm:flex-none">
            <Icon name="check" size={17} /> {t(lang, 'save')}
          </button>
        </div>
      </form>
    </div>
  )
}
