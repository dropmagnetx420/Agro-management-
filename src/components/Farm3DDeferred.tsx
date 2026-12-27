import { lazy, Suspense, useEffect, useRef, useState } from 'react'

const Farm3D = lazy(() => import('./Farm3D'))

/**
 * Loads the Three.js farm scene only when the hero is on screen AND the
 * browser is idle, so first paint / interaction is never blocked by 3D.
 * The placeholder is a warm sunset cream→terracotta gradient with the exact same box,
 * so there is zero layout shift when the scene swaps in.
 */
export default function Farm3DDeferred({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let idleId = 0
    let timer = 0
    const arm = () => {
      const ric = (window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      }).requestIdleCallback
      if (ric) idleId = ric(() => setReady(true), { timeout: 1200 })
      else timer = window.setTimeout(() => setReady(true), 250)
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect()
          arm()
        }
      },
      { rootMargin: '120px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(timer)
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
      if (idleId && cic) cic(idleId)
    }
  }, [])

  if (!ready) {
    return (
      <div ref={ref} className={`relative overflow-hidden ${className}`} aria-hidden="true"
        style={{ background: 'linear-gradient(180deg,#fde8d7 0%,#f9cfae 38%,#e8dcc3 72%,#d9c49a 100%)' }}>
        <div className="pattern-dots absolute inset-0 opacity-30" />
        <div className="absolute right-[14%] top-[14%] h-20 w-20 rounded-full bg-honey-300/80 blur-md" />
        <div className="absolute bottom-[26%] left-[8%] h-9 w-44 rounded-full bg-white/25 blur-sm" />
        <div className="absolute bottom-[36%] right-[10%] h-7 w-32 rounded-full bg-white/20 blur-sm" />
        <div className="absolute inset-x-0 bottom-0 h-[24%] bg-gradient-to-t from-[#9a3412]/35 to-transparent" />
      </div>
    )
  }

  return (
    <Suspense fallback={<div className={className} aria-hidden="true"
      style={{ background: 'linear-gradient(180deg,#fde8d7 0%,#f9cfae 38%,#e8dcc3 72%,#d9c49a 100%)' }} />}>
      <Farm3D className={className} />
    </Suspense>
  )
}
