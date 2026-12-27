import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import Icon from './Icon'

/* Unique search trigger: floating pill, orange gradient icon, ⌘K chip. */
export function SearchTrigger({ onOpen, compact = false }: { onOpen: () => void; compact?: boolean }) {
  const { lang } = useStore()
  if (compact) {
    return (
      <button onClick={onOpen} aria-label={t(lang, 'search')}
        className="group grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 via-brand-600 to-brand-900 text-white shadow-lg shadow-brand-600/35 ring-1 ring-white/30 transition hover:shadow-xl hover:shadow-brand-600/45 active:scale-90">
        <Icon name="search" size={20} className="transition group-hover:scale-110" />
      </button>
    )
  }
  return (
    <button onClick={onOpen} aria-label={t(lang, 'search')}
      className="group flex min-h-11 w-full max-w-md items-center gap-3 rounded-full bg-white/85 py-1.5 pl-1.5 pr-2 text-left shadow-[0_10px_30px_-12px_rgba(154,52,18,.45)] ring-1 ring-brand-900/10 backdrop-blur transition hover:bg-white hover:shadow-[0_16px_36px_-12px_rgba(154,52,18,.55)] hover:ring-brand-500/40 active:scale-[.99]">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-honey-300 via-brand-500 to-brand-800 text-white shadow-md shadow-brand-600/40 transition group-hover:scale-105">
        <Icon name="search" size={16} />
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-stone-400">
        {lang === 'bn' ? 'গরু, আয়, বিনিয়োগকারী খুঁজুন…' : 'Search cattle, income, investors…'}
      </span>
      <kbd className="hidden shrink-0 items-center gap-0.5 rounded-lg bg-brand-950/[.06] px-2 py-1 text-[11px] font-extrabold text-stone-500 ring-1 ring-brand-900/10 lg:inline-flex">
        ⌘K
      </kbd>
    </button>
  )
}

