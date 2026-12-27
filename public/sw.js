/* Biswas Agro service worker — repeat visits load instantly.
   GitHub Pages cannot set cache headers, so this SW is the cache layer.
   - Hashed JS/CSS assets: cache-first (immutable by filename).
   - Navigations (HTML): network-first, cache fallback (never stale app).
   - Google Fonts CSS: stale-while-revalidate; font files: cache-first.
   - Supabase API: never cached (live data always fresh).
   Bump VERSION to force-clear old caches on deploy if ever needed;
   skipWaiting + clients.claim mean updates apply on next navigation. */
const VERSION = 'v7'
const STATIC = `ba-static-${VERSION}`
const RUNTIME = `ba-runtime-${VERSION}`

self.addEventListener('install', () => { self.skipWaiting() })

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  // Live data: always network.
  if (url.hostname.endsWith('.supabase.co')) return

  // Navigations: network-first so new deploys show immediately,
  // cached shell only as offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone()
          caches.open(RUNTIME).then((c) => c.put('./index.html', copy))
          return res
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))),
    )
    return
  }

  // Google Fonts stylesheet: stale-while-revalidate.
  if (url.hostname === 'fonts.googleapis.com') {
    event.respondWith(
      caches.open(RUNTIME).then(async (cache) => {
        const cached = await cache.match(request)
        const fresh = fetch(request).then((res) => { cache.put(request, res.clone()); return res }).catch(() => cached)
        return cached || fresh
      }),
    )
    return
  }

  // Font files + hashed build assets: cache-first (immutable).
  const isHashedAsset = /\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css|woff2?)$/.test(url.pathname)
  if (url.hostname === 'fonts.gstatic.com' || isHashedAsset) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const cached = await cache.match(request)
        if (cached) return cached
        const res = await fetch(request)
        if (res.ok || res.type === 'opaque') cache.put(request, res.clone())
        return res
      }),
    )
    return
  }

  // Everything else same-origin: stale-while-revalidate.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(RUNTIME).then(async (cache) => {
        const cached = await cache.match(request)
        const fresh = fetch(request)
          .then((res) => { if (res.ok) cache.put(request, res.clone()); return res })
          .catch(() => cached)
        return cached || fresh
      }),
    )
  }
})
