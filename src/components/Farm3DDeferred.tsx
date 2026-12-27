import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { isSmallScreen, slowConnection } from '../lib/config'

const Farm3D = lazy(() => import('./Farm3D'))

/* Static green farm hero (pure CSS, ~0 kB): shown instantly, and kept
   permanently on slow connections / data-saver so mobile users never
   download Three.js (~181 kB gzip) just to see the hero.
   Green lives ONLY in this 3D/hero artwork — the UI stays
   burnt orange / cream / stone. */
export function StaticFarmHero({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} aria-hidden="true"
      style={{ background: 'linear-gradient(180deg,#eaf6ff 0%,#d8ecd2 42%,#a8d88a 74%,#6db35a 100%)' }}>
      <div className="absolute right-[13%] top-[12%] h-16 w-16 rounded-full bg-[#fff1c4] shadow-[0_0_50px_20px_rgba(255,241,196,.8)] sm:h-20 sm:w-20" />
      <div className="absolute left-[7%] top-[18%] h-8 w-36 rounded-full bg-white/85 blur-[2px]" />
      <div className="absolute right-[22%] top-[30%] h-6 w-28 rounded-full bg-white/70 blur-[2px]" />
      {/* rolling green hills */}
      <div className="absolute -bottom-[38%] -left-[18%] h-[72%] w-[85%] rounded-[50%] bg-[#8fce6e]" />
      <div className="absolute -bottom-[42%] -right-[15%] h-[78%] w-[90%] rounded-[50%] bg-[#4e9a3d]" />
      <div className="absolute -bottom-[48%] left-[22%] h-[70%] w-[80%] rounded-[50%] bg-[#6db35a]" />
      {/* barn silhouette */}
      <div className="absolute bottom-[24%] left-[10%] hidden sm:block">
        <div className="mx-auto h-0 w-0 border-x-[34px] border-b-[26px] border-x-transparent border-b-[#7c2d12]" />
        <div className="h-12 w-[68px] rounded-sm bg-[#a34a2e] shadow-lg">
          <div className="mx-auto mt-3 h-8 w-6 rounded-t-md bg-[#5d2d1d]" />
        </div>
      </div>
      {/* trees */}
      {(['16%', '76%', '86%'] as const).map((left, i) => (
        <div key={left} className="absolute hidden sm:block" style={{ left, bottom: `${20 + i * 3}%` }}>
          <div className="mx-auto h-9 w-9 rounded-full bg-[#2e7d32] shadow-md" />
          <div className="mx-auto -mt-3 h-7 w-7 rounded-full bg-[#43a047]" />
          <div className="mx-auto h-5 w-1.5 bg-[#7a5230]" />
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-[#2e7d32]/35 to-transparent" />
    </div>
  )
}

/**
 * Loads the Three.js farm scene only when the hero is on screen, the
 * browser is idle AND the connection is fast enough. Slow-network /
 * data-saver users keep the static hero and never pay for 3D.
 */
export default function Farm3DDeferred({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  /* Mobile / slow / data-saver: static hero only, Three.js never downloads. */
  const [skip] = useState(() => slowConnection() || isSmallScreen())

  useEffect(() => {
    if (skip) return
    const el = ref.current
    if (!el) return
    let idleId = 0
    let timer = 0
    const arm = () => {
      const ric = (window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      }).requestIdleCallback
      if (ric) idleId = ric(() => setReady(true), { timeout: 4000 })
      else timer = window.setTimeout(() => setReady(true), 2500)
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect()
          arm()
        }
      },
      { rootMargin: '80px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(timer)
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
      if (idleId && cic) cic(idleId)
    }
  }, [skip])

  if (!ready) {
    return (
      <div ref={ref} className={className}>
        <StaticFarmHero className="h-full w-full" />
      </div>
    )
  }

  return (
    <Suspense fallback={<StaticFarmHero className={className} />}>
      <Farm3D className={className} />
    </Suspense>
  )
}
