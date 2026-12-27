/* Per-user profile picture.
   Each logged-in user has their OWN avatar, separate from the farm
   profile photo (settings.photo, admin-edited). Stored per identity
   in localStorage on this device; when Supabase is connected it also
   syncs to profiles.avatar_url (see supabase/04_avatar.sql). */

const KEY = 'biswas-agro-avatars-v1'
const MAX_DATA_URL = 400_000 // ~300 KB binary ceiling after compression

export function isSafeAvatarUrl(url: string): boolean {
  if (!url) return false
  if (/^https:\/\//i.test(url)) return url.length <= 2048
  // Only raster data URLs we produced ourselves (canvas JPEG/PNG/WebP).
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)
    && url.length <= MAX_DATA_URL
}

function loadMap(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || 'null')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch { return {} }
}

export function loadAvatar(identity: string): string {
  if (!identity) return ''
  const url = loadMap()[identity] || ''
  return isSafeAvatarUrl(url) ? url : ''
}

export function saveAvatarLocal(identity: string, url: string | null): void {
  if (!identity) return
  try {
    const map = loadMap()
    if (url && isSafeAvatarUrl(url)) map[identity] = url
    else delete map[identity]
    localStorage.setItem(KEY, JSON.stringify(map))
  } catch { /* storage full — avatar just won't persist */ }
}

/** Resize/compress an uploaded image to a 256px square JPEG data URL. */
export async function fileToAvatarDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not-image')
  if (file.size > 12 * 1024 * 1024) throw new Error('too-large')
  const bitmap = await createImageBitmap(file).catch(() => null)
  const img = bitmap ?? await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    const obj = URL.createObjectURL(file)
    el.onload = () => { URL.revokeObjectURL(obj); resolve(el) }
    el.onerror = () => { URL.revokeObjectURL(obj); reject(new Error('bad-image')) }
    el.src = obj
  })
  const srcW = 'width' in img ? img.width : 0
  const srcH = 'height' in img ? img.height : 0
  if (!srcW || !srcH) throw new Error('bad-image')
  const side = Math.min(srcW, srcH)
  const sx = (srcW - side) / 2
  const sy = (srcH - side) / 2
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no-canvas')
  ctx.drawImage(img as CanvasImageSource, sx, sy, side, side, 0, 0, 256, 256)
  if (bitmap) bitmap.close()
  const url = canvas.toDataURL('image/jpeg', 0.85)
  if (!isSafeAvatarUrl(url)) throw new Error('too-large')
  return url
}
