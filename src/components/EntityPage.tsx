import { useMemo, useState } from 'react'
import type { EntityDef, FieldDef, Rec } from '../lib/types'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import { downloadCSV, fmtDate, money, num, todayISO, uid } from '../lib/format'
import Icon from './Icon'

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
  if (['paid', 'active', 'milking', 'good', 'done'].includes(v)) return 'bg-emerald-100 text-emerald-800'
  if (['pending', 'doing', 'pregnant', 'fair', 'open', 'medium'].includes(v)) return 'bg-amber-100 text-amber-800'
  if (['sick', 'high', 'repair'].includes(v)) return 'bg-red-100 text-red-700'
  return 'bg-stone-100 text-stone-700'
}

export default function EntityPage({ def }: { def: EntityDef }) {
  const { state, lang, add, update, remove } = useStore()
  const bnNum = state.settings.bnNumerals
  const records = state.data[def.key] || []
  const [query, setQuery] = useState('')
  const [filterField, setFilterField] = useState('')
  const [filterValue, setFilterValue] = useState('')
  const [editing, setEditing] = useState<Rec | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const selectFields = def.fields.filter((f) => f.type === 'select')
  const tableFields = def.fields.filter((f) => f.table)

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
  }

  return (
    <section className="rise">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-forest-900 sm:text-3xl">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-800 text-harvest-400">
              <Icon name={def.icon} size={22} />
            </span>
            {lang === 'bn' ? def.bn : def.en}
          </h1>
          <p className="mt-1.5 text-sm text-stone-500">
            {num(filtered.length, lang, bnNum)} {t(lang, 'records')}
            {total !== null && (
              <>
                {' · '}
                <span className="font-semibold text-forest-800">
                  {lang === 'bn' ? def.totalBn : def.totalEn}:{' '}
                  {totalIsMoney ? money(total, lang, bnNum) : num(total, lang, bnNum)}
                </span>
              </>
            )}
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={exportCsv}>
            <Icon name="download" size={17} /> {t(lang, 'exportCsv')}
          </button>
          <button className="btn btn-ghost" onClick={() => window.print()}>
            <Icon name="printer" size={17} /> {t(lang, 'print')}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => { setEditing(null); setFormOpen(true) }}
          >
            <Icon name="plus" size={17} /> {t(lang, 'addNew')}
          </button>
        </div>
      </header>

      <div className="no-print mb-4 flex flex-wrap gap-2">
        <label className="relative min-w-52 flex-1 sm:max-w-sm">
          <span className="sr-only">{t(lang, 'search')}</span>
          <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            className="input pl-9" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'search')} type="search"
          />
        </label>
        {selectFields.slice(0, 2).map((f) => (
          <label key={f.key} className="min-w-40">
            <span className="sr-only">{fieldLabel(f, lang)}</span>
            <select
              className="input"
              value={filterField === f.key ? filterValue : ''}
              onChange={(e) => { setFilterField(f.key); setFilterValue(e.target.value) }}
            >
              <option value="">{fieldLabel(f, lang)}: {t(lang, 'all')}</option>
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>{lang === 'bn' ? o.bn : o.en}</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data min-w-[640px]">
            <thead>
              <tr>
                {tableFields.map((f) => <th key={f.key}>{fieldLabel(f, lang)}</th>)}
                <th className="no-print text-right">{t(lang, 'actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rec) => (
                <tr key={rec.id}>
                  {tableFields.map((f) => {
                    const raw = String(rec[f.key] ?? '')
                    const isBadge = f.type === 'select' && (f.key === 'status' || f.key === 'priority' || f.key === 'condition')
                    return (
                      <td key={f.key} className={f.type === 'money' ? 'font-semibold text-forest-900' : ''}>
                        {isBadge && raw ? (
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeTone(raw)}`}>
                            {displayValue(def, f, rec, state.data, lang, bnNum)}
                          </span>
                        ) : (
                          displayValue(def, f, rec, state.data, lang, bnNum)
                        )}
                      </td>
                    )
                  })}
                  <td className="no-print whitespace-nowrap text-right">
                    <button className="icon-btn" aria-label={t(lang, 'edit')} title={t(lang, 'edit')}
                      onClick={() => { setEditing(rec); setFormOpen(true) }}>
                      <Icon name="edit" size={17} />
                    </button>
                    <button className="icon-btn hover:!bg-red-50 hover:!text-red-600" aria-label={t(lang, 'del')} title={t(lang, 'del')}
                      onClick={() => { if (window.confirm(t(lang, 'confirmDelete'))) remove(def.key, rec.id) }}>
                      <Icon name="trash" size={17} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={tableFields.length + 1} className="py-14 text-center text-stone-500">
                    {records.length === 0 ? t(lang, 'noData') : t(lang, 'noMatch')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <RecordForm
          def={def}
          initial={editing}
          onClose={() => setFormOpen(false)}
          onSave={(rec) => {
            if (editing) update(def.key, rec)
            else add(def.key, rec)
            setFormOpen(false)
          }}
        />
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
        return
      }
    }
    const rec: Rec = { id: initial?.id || uid() }
    for (const f of def.fields) {
      const raw = values[f.key] ?? ''
      rec[f.key] = f.type === 'number' || f.type === 'money' ? (raw === '' ? 0 : Number(raw)) : raw
    }
    // production value helper
    if (def.key === 'production' && !Number(rec.value) && Number(rec.qty) && Number(rec.unitPrice)) {
      rec.value = Math.round(Number(rec.qty) * Number(rec.unitPrice))
    }
    onSave(rec)
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-forest-950/55 p-0 backdrop-blur-[2px] sm:place-items-center sm:p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="rise max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 className="text-xl font-extrabold text-forest-900">
            {initial ? t(lang, 'edit') : t(lang, 'addNew')} — {lang === 'bn' ? def.bn : def.en}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t(lang, 'cancel')}>
            <Icon name="x" size={19} />
          </button>
        </div>
        {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {def.fields.map((f) => (
            <div key={f.key} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
              <label className="label" htmlFor={`f-${f.key}`}>
                {fieldLabel(f, lang)}{f.required ? ' *' : ''}
              </label>
              {f.type === 'textarea' ? (
                <textarea id={`f-${f.key}`} className="input" rows={2} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} />
              ) : f.type === 'select' ? (
                <select id={`f-${f.key}`} className="input" value={values[f.key]} onChange={(e) => set(f.key, e.target.value)}>
                  {f.options?.map((o) => <option key={o.value} value={o.value}>{lang === 'bn' ? o.bn : o.en}</option>)}
                </select>
              ) : f.type === 'ref' && f.refEntity ? (
                <select id={`f-${f.key}`} className="input" value={values[f.key]} onChange={(e) => set(f.key, e.target.value)}>
                  <option value="">—</option>
                  {(state.data[f.refEntity] || []).map((r) => (
                    <option key={r.id} value={r.id}>{String(r[f.refLabel || 'name'] ?? r.id)}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={`f-${f.key}`} className="input"
                  type={f.type === 'money' || f.type === 'number' ? 'number' : f.type}
                  step={f.step || (f.type === 'money' ? '1' : undefined)}
                  min={f.type === 'money' || f.type === 'number' ? '0' : undefined}
                  inputMode={f.type === 'money' || f.type === 'number' ? 'decimal' : undefined}
                  value={values[f.key]} onChange={(e) => set(f.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
        {def.key === 'distributions' && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-forest-50 px-4 py-3">
            <button type="button" className="btn btn-ghost !min-h-10" onClick={autoCalc}>
              <Icon name="pie" size={16} /> {t(lang, 'autoCalc')}
            </button>
            <p className="text-xs text-stone-500">{t(lang, 'autoCalcHint')}</p>
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t(lang, 'cancel')}</button>
          <button type="submit" className="btn btn-primary">{t(lang, 'save')}</button>
        </div>
      </form>
    </div>
  )
}
