import { useEffect, useRef } from 'react'

/* Modal/form back-button handling.
   Opening a layer pushes a same-URL history entry; the phone/browser
   Back button then closes the top layer instead of leaving the page.
   Closing via UI pops that entry silently (suppressed popstate). */
type CloseFn = () => void
const stack: CloseFn[] = []
let suppress = 0
let installed = false

function install() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('popstate', () => {
    if (suppress > 0) { suppress--; return }
    const close = stack.pop()
    if (close) close()
  })
}

export function useBackLayer(open: boolean, onClose: CloseFn) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    install()
    const entry: CloseFn = () => closeRef.current()
    stack.push(entry)
    window.history.pushState({ baLayer: stack.length }, '', window.location.href)
    return () => {
      const i = stack.lastIndexOf(entry)
      if (i === -1) return // already closed by Back button
      stack.splice(i, 1)
      // UI-initiated close: pop our history entry without re-closing.
      suppress++
      window.history.back()
    }
  }, [open])
}
