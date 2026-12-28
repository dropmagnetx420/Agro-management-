// Biswas Agro service worker — super-fast repeat visits, never stale.
// Bump VERSION on each deploy that changes this file's strategy; hashed
// /assets/* files are immutable, navigations are network-first so a new
// index.html (pointing at new hashes) is picked up immediately.
const VERSION = 'ba-v4-2026-12-28-redesign'
const CACHE = `biswas-agro-${VERSION}`

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return // fonts/Supabase: network

  // Page navigations: network-first, cache fallback when offline.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request)
        const cache = await caches.open(CACHE)
        cache.put(request, fresh.clone())
        return fresh
      } catch {
        const cached = await caches.match(request)
        return cached || caches.match('./index.html') || Response.error()
      }
    })())
    return
  }

  // Hashed build assets + favicon: cache-first (immutable per deploy).
  if (url.pathname.includes('/assets/') || url.pathname.endsWith('favicon.svg')) {
    event.respondWith((async () => {
      const cached = await caches.match(request)
      if (cached) return cached
      const fresh = await fetch(request)
      if (fresh.ok) {
        const cache = await caches.open(CACHE)
        cache.put(request, fresh.clone())
      }
      return fresh
    })())
  }
})
