import { useEffect, useState } from 'react'
import Icon from './Icon'

/* ---------------- Profile avatar (header: picture only, no name) ----------------
   Photo when the owner set one (settings.photo, https only), otherwise a
   generic person icon in an orange-gradient circle — deliberately no
   name or initials in the header. Details live on the profile page. */
export default function ProfileAvatar({ photo, size = 40, dark = false }: {
  photo?: string; size?: number; dark?: boolean
}) {
  const [broken, setBroken] = useState(false)
  useEffect(() => { setBroken(false) }, [photo])
  const showPhoto = !!photo && (/^https:\/\//i.test(photo) || /^data:image\/(jpeg|png|webp);base64,/.test(photo)) && !broken
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      {showPhoto ? (
        <img src={photo} alt="" aria-hidden="true" loading="lazy" referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className={`h-full w-full rounded-full object-cover shadow-md ring-2 ${dark ? 'ring-white/40' : 'ring-white'}`} />
      ) : (
        <span aria-hidden="true"
          className={`grid h-full w-full place-items-center rounded-full bg-gradient-to-br from-honey-400 via-brand-600 to-brand-900 text-white shadow-md shadow-brand-900/30 ring-2 ${dark ? 'ring-white/40' : 'ring-white'}`}>
          <Icon name="user" size={Math.round(size * 0.52)} />
        </span>
      )}
      <span aria-hidden="true"
        className={`absolute bottom-0 right-0 h-[26%] w-[26%] min-h-2.5 min-w-2.5 rounded-full bg-honey-400 ring-2 ${dark ? 'ring-brand-950' : 'ring-white'}`} />
    </span>
  )
}

