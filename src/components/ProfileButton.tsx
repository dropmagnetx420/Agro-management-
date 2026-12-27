import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import ProfileAvatar from './ProfileAvatar'

/* Header avatar: picture only. Click goes to the dedicated profile
   page (#/profile) — no dropdown. */
export default function ProfileButton({ dark = false }: { dark?: boolean }) {
  const { state, lang } = useStore()
  return (
    <a
      href="#/profile"
      aria-label={t(lang, 'profile')}
      title={t(lang, 'profile')}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:scale-105 active:scale-95"
    >
      <ProfileAvatar photo={state.settings.photo} size={40} dark={dark} />
    </a>
  )
}
