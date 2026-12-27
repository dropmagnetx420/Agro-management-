import Icon from './Icon'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'

/* ---------------- Language switch (small + unique) ----------------
   Tiny globe + sliding বাং/EN segmented pill, 32px tall inside a 44px
   tap area. One tap on either side switches; indicator slides. */
export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useStore()
  return (
    <div className="flex min-h-11 shrink-0 items-center" role="group" aria-label={t(lang, 'language')}>
      <div className={`flex h-8 items-center gap-1 rounded-full py-0.5 pl-2 pr-0.5 ring-1 backdrop-blur ${
        dark ? 'bg-white/10 ring-white/20' : 'bg-white/80 ring-brand-900/10'
      }`}>
        <Icon name="globe" size={13} className={dark ? 'text-honey-300' : 'text-brand-600'} />
        <div className={`relative grid h-7 w-[4.35rem] grid-cols-2 rounded-full ${dark ? 'bg-black/25' : 'bg-brand-950/[.06]'}`}>
          <span aria-hidden="true"
            className={`absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-b from-brand-500 to-brand-800 shadow transition-transform duration-300 ease-out ${
              lang === 'en' ? 'translate-x-full' : 'translate-x-0'
            }`} />
          {(['bn', 'en'] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
              aria-label={l === 'bn' ? 'বাংলা' : 'English'}
              className={`relative z-10 grid place-items-center rounded-full text-[11px] font-black leading-none transition active:scale-95 ${
                lang === l ? 'text-white' : dark ? 'text-stone-300 hover:text-white' : 'text-brand-800 hover:text-brand-950'
              }`}>
              {l === 'bn' ? 'বাং' : 'EN'}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

