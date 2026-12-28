import { useMemo, useState, type FormEvent } from 'react'
import type { ModuleDef } from '../lib/entities'
import { t } from '../lib/i18n'
import { useStore } from '../lib/store'
import { download, fmtDate, fmtMoney, fmtNum, num, toCsv, todayStr, type Rec } from '../lib/util'
import Icon from './Icon'
import { Empty, Modal, PageHead } from './ui'

export default function EntityPage({ def }: { def: ModuleDef }) {
  const { lang, data, canEdit, addRecord, updateRecord, deleteRecords, showToast } = useStore()
  const rows = data[def.key] || []
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [sortNew, setSortNew] = useState(true)
  const [editing, setEditing] = useState<Rec | null | 'new'>(() => {
    try {
      if (canEdit && sessionStorage.getItem('ba2_quick_add') === def.key) {
        sessionStorage.removeItem('ba2_quick_add'); return 'new'
      }
    } catch { /* ignore */ }
    return null
  })
  const [selected, setSelected] = useState<string[]>([])
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null)

  const statusField = def.fields.find((f) => f.key === 'status' || f.key === 'category' || f.key === 'type')
  const fieldLabel = (key: string) => { const f = def.fields.find((x) => x.key === key); return f ? f[lang] : key }
  const cell = (r: Rec, key: string) => {
    const f = def.fields.find((x) => x.key === key)
    const v = r[key]
    if (v === undefined || v === '') return '—'
    if (f?.type === 'date') return fmtDate(lang, String(v))
    if (f?.money) return fmtMoney(lang, num(v))
    if (f?.type === 'number') return fmtNum(lang, num(v))
    return String(v).split('/')[lang === 'bn' ? 0 : 1]?.trim() || String(v)
  }
  const visible = useMemo(() => {
    let out = rows.filter((r) =>
      (!query || Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase())) &&
      (filter === 'all' || !statusField || String(r[statusField.key] || '') === filter))
    out = [...out].sort((a, b) => {
      const da = String(a[def.dateKey] || ''), db = String(b[def.dateKey] || '')
      return sortNew ? db.localeCompare(da) || b.createdAt - a.createdAt : da.localeCompare(db) || a.createdAt - b.createdAt
    })
    return out
  }, [rows, query, filter, sortNew, def, statusField])
  const totalAmount = def.amountKey ? visible.reduce((a, r) => a + num(r[def.amountKey!]), 0) : 0

  const exportCsv = () => {
    const headers = def.fields.map((f) => f[lang])
    download(`${def.key}.csv`, toCsv(headers, visible.map((r) => def.fields.map((f) => r[f.key] ?? ''))), 'text/csv;charset=utf-8')
  }
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  return (
    <div>
      <PageHead title={def[lang]} sub={`${fmtNum(lang, visible.length)} ${t(lang, 'records')}${def.amountKey ? ` • ${t(lang, 'total')} ${fmtMoney(lang, totalAmount)}` : ''}`}
        action={canEdit ? (
          <button className="btn btn-brand" onClick={() => setEditing('new')}><Icon name="plus" size={18} />{t(lang, 'add')}</button>
        ) : undefined} />

      <div className="card p-3 sm:p-4 mb-4 flex flex-wrap gap-2 items-center">
        <label className="relative flex-1 min-w-0 basis-[calc(100%-7.5rem)] sm:basis-auto">
          <span className="sr-only">{t(lang, 'search')}</span>
          <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input className="input !pl-10" placeholder={t(lang, 'searchHint')} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {statusField?.options && (
          <select className="input !w-28 sm:!w-auto shrink-0" aria-label={fieldLabel(statusField.key)} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">{t(lang, 'filterAll')}</option>
            {statusField.options.map((o) => <option key={o} value={o}>{o.split('/')[lang === 'bn' ? 0 : 1]?.trim()}</option>)}
          </select>
        )}
        <button className="btn btn-ghost" onClick={() => setSortNew((s) => !s)}>{sortNew ? t(lang, 'sortNew') : t(lang, 'sortOld')}</button>
        <button className="btn btn-ghost" onClick={exportCsv}><Icon name="download" size={17} />CSV</button>
        {canEdit && selected.length > 0 && (
          <button className="btn btn-danger" onClick={() => setConfirmIds(selected)}>
            <Icon name="trash" size={17} />{t(lang, 'deleteSelected')} ({fmtNum(lang, selected.length)})
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        {visible.length === 0 ? <Empty icon={def.icon} /> : (
          <>
            {/* Mobile cards */}
            <ul className="sm:hidden divide-y divide-[#F3EBDD]">
              {visible.map((r) => (
                <li key={r.id} className="p-3.5">
                  <div className="flex items-start gap-3">
                    {canEdit && <label className="shrink-0 -m-2 p-2 cursor-pointer" aria-label={t(lang, 'selected')}><input type="checkbox" className="w-5 h-5 accent-orange-700 block" checked={selected.includes(r.id)}
                      onChange={() => toggle(r.id)} /></label>}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-stone-900 leading-snug break-words">{cell(r, def.titleKey)}</p>
                      <dl className="mt-1.5 space-y-0.5">
                        {def.columns.filter((c) => c !== def.titleKey).slice(0, 4).map((c) => (
                          <div key={c} className="flex justify-between gap-3 text-[13px]">
                            <dt className="text-stone-400">{fieldLabel(c)}</dt><dd className="font-semibold text-stone-700 text-right tabular-nums break-words">{cell(r, c)}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    {canEdit && (
                      <div className="flex flex-col -mr-1.5 -mt-1.5 shrink-0">
                        <button className="icon-btn" aria-label={t(lang, 'edit')} onClick={() => setEditing(r)}><Icon name="edit" size={18} /></button>
                        <button className="icon-btn !text-red-600" aria-label={t(lang, 'del')} onClick={() => setConfirmIds([r.id])}><Icon name="trash" size={18} /></button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#FBF6EC] text-left text-stone-500">
                    {canEdit && <th className="p-3 w-10"><span className="sr-only">{t(lang, 'selected')}</span></th>}
                    {def.columns.map((c) => <th key={c} className="p-3 font-semibold whitespace-nowrap">{fieldLabel(c)}</th>)}
                    {canEdit && <th className="p-3 w-24"><span className="sr-only">{t(lang, 'edit')}</span></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EBDD]">
                  {visible.map((r) => (
                    <tr key={r.id} className="hover:bg-orange-50/50 transition-colors">
                      {canEdit && <td className="p-3"><input type="checkbox" className="w-5 h-5 accent-orange-700" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} aria-label={t(lang, 'selected')} /></td>}
                      {def.columns.map((c, i) => (
                        <td key={c} className={`p-3 whitespace-nowrap ${i === 0 ? 'font-bold text-stone-900' : 'text-stone-600'}`}>{cell(r, c)}</td>
                      ))}
                      {canEdit && (
                        <td className="p-2 whitespace-nowrap">
                          <button className="icon-btn" aria-label={t(lang, 'edit')} onClick={() => setEditing(r)}><Icon name="edit" size={18} /></button>
                          <button className="icon-btn !text-red-600" aria-label={t(lang, 'del')} onClick={() => setConfirmIds([r.id])}><Icon name="trash" size={18} /></button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {editing && canEdit && (
        <RecordForm def={def} record={editing === 'new' ? null : editing} onClose={() => setEditing(null)}
          onSave={(fields) => {
            const ok = editing === 'new' ? addRecord(def.key, fields) : updateRecord(def.key, (editing as Rec).id, fields)
            if (ok) { showToast(t(lang, 'saved')); setEditing(null) }
          }} />
      )}
      {confirmIds && canEdit && (
        <Modal title={t(lang, 'confirmDelete')} onClose={() => setConfirmIds(null)}>
          <p className="text-stone-600 mb-5">{def[lang]} — {fmtNum(lang, confirmIds.length)} {t(lang, 'records')}</p>
          <div className="flex gap-2 justify-end">
            <button className="btn btn-ghost" onClick={() => setConfirmIds(null)}>{t(lang, 'cancel')}</button>
            <button className="btn !bg-red-600 text-white" onClick={() => {
              if (deleteRecords(def.key, confirmIds)) { showToast(t(lang, 'deleted')); setSelected([]) }
              setConfirmIds(null)
            }}>{t(lang, 'del')}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function RecordForm({ def, record, onClose, onSave }: {
  def: ModuleDef; record: Rec | null; onClose: () => void; onSave: (f: Record<string, string | number>) => void
}) {
  const { lang } = useStore()
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const f of def.fields) init[f.key] = record?.[f.key] !== undefined ? String(record[f.key]) : f.type === 'date' ? todayStr() : ''
    return init
  })
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const out: Record<string, string | number> = {}
    for (const f of def.fields) {
      const v = values[f.key]?.trim() ?? ''
      if (f.required && !v) { setError(`${f[lang]} — ${t(lang, 'required')}`); return }
      if (!v) continue
      out[f.key] = f.type === 'number' ? num(v) : v
    }
    // Auto total for buy/sell when qty × price given but amount empty
    if ((def.key === 'purchases' || def.key === 'sales') && !out.amount && out.quantity && out.unitPrice)
      out.amount = num(out.quantity) * num(out.unitPrice)
    onSave(out)
  }
  return (
    <Modal title={`${record ? t(lang, 'edit') : t(lang, 'add')} — ${def[lang]}`} onClose={onClose}>
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        {def.fields.map((f) => (
          <div key={f.key} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
            <label className="label" htmlFor={`f-${f.key}`}>{f[lang]}{f.required ? ' *' : ''}</label>
            {f.type === 'select' ? (
              <select id={`f-${f.key}`} className="input" value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}>
                <option value="">—</option>
                {f.options?.map((o) => <option key={o} value={o}>{o.split('/')[lang === 'bn' ? 0 : 1]?.trim()}</option>)}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea id={`f-${f.key}`} className="input" rows={2} value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            ) : (
              <input id={`f-${f.key}`} className="input" type={f.type} inputMode={f.type === 'number' ? 'decimal' : undefined}
                step={f.type === 'number' ? 'any' : undefined} min={f.type === 'number' ? '0' : undefined}
                value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            )}
          </div>
        ))}
        {error && <p className="sm:col-span-2 text-sm font-semibold text-red-600" role="alert">{error}</p>}
        <div className="sm:col-span-2 flex gap-2 justify-end pt-1">
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t(lang, 'cancel')}</button>
          <button type="submit" className="btn btn-brand"><Icon name="check" size={18} />{t(lang, 'save')}</button>
        </div>
      </form>
    </Modal>
  )
}
