import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import Icon from './Icon'

/* Search trigger: only a small magnifier icon in a subtle circle.
   No pill, no text, no ⌘K chip — click/tap opens the search palette
   (⌘K / Ctrl+K shortcut still works, handled in App/Home). */
export function SearchTrigger({ onOpen }: { onOpen: () => void }) {
  const { lang } = useStore()
  return (
    <button type="button" onClick={onOpen} aria-label={t(lang, 'search')} title={t(lang, 'search')}
      className="group grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/80 text-brand-800 shadow-sm ring-1 ring-brand-900/10 backdrop-blur transition hover:bg-brand-600 hover:text-white hover:shadow-md hover:shadow-brand-600/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 active:scale-90">
      <Icon name="search" size={20} className="transition group-hover:scale-110" />
    </button>
  )
}
