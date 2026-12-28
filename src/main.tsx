import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { StoreProvider } from './lib/store'
import './index.css'

// Async fonts: activate the preloaded stylesheet without blocking first paint.
const fontLink = document.querySelector<HTMLLinkElement>('link[data-font]')
if (fontLink) fontLink.rel = 'stylesheet'

createRoot(document.getElementById('root')!).render(
  <StrictMode><StoreProvider><App /></StoreProvider></StrictMode>,
)

// Versioned service-worker cache for instant repeat visits (prod only).
// Navigations are network-first in sw.js, so a new deploy is never stale.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline cache is best-effort */ })
  })
}
