import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

/* Async font stylesheet: flip media to all once parsed so it never
   blocks first paint (system font first, Hind Siliguri swaps in). */
const fontCss = document.getElementById('font-css') as HTMLLinkElement | null
if (fontCss) {
  if (fontCss.sheet) fontCss.media = 'all'
  else fontCss.addEventListener('load', () => { fontCss.media = 'all' }, { once: true })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

/* Service worker: repeat visits load instantly from cache (GitHub Pages
   cannot set cache headers, so the SW is the repeat-speed engine).
   Registered after load + idle so it never competes with first paint. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const register = () => { void navigator.serviceWorker.register('./sw.js').catch(() => {}) }
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    if (ric) ric(register, { timeout: 3000 })
    else window.setTimeout(register, 1500)
  })
}
