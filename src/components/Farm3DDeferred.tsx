import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { farmDisplayName } from '../lib/format'

const Farm3D = lazy(() => import('./Farm3D'))

/* Static green farm hero (pure CSS, ~0 kB): paints instantly so first
   paint stays fast, then the real 3D farm fades in over it shortly
   after — on mobile, tablet and desktop alike. The 3D MUST show
   (owner requirement); it is only deferred past critical content,
   never skipped for screen size or connection speed. It stays as the
   permanent fallback only if WebGL is truly unavailable.
   Green lives ONLY in this 3D/hero artwork — the UI stays
   burnt orange / cream / stone. */
export function StaticFarmHero({ className = '', farmName = 'বিশ্বাস এগ্রো' }: { className?: string; farmName?: string }) {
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
        <div className="w-[92px] rounded-sm bg-[#a34a2e] pb-1.5 shadow-lg">
          <div className="mx-1 mt-1 truncate rounded-[3px] bg-[#FAF7F2] px-1 py-0.5 text-center text-[10px] font-black leading-tight text-stone-900 ring-2 ring-[#C2410C]">{farmName}</div>
          <div className="mx-auto mt-1.5 h-8 w-6 rounded-t-md bg-[#5d2d1d]" />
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
      {/* entrance signboard with the farm name — fixed in one spot,
          same as the planted board in the 3D scene */}
      <div className="absolute bottom-[7%] left-1/2 -translate-x-1/2 sm:left-auto sm:right-[7%] sm:translate-x-0">
        <div className="rounded-lg bg-[#FAF7F2] px-3 py-1.5 text-center shadow-lg ring-[3px] ring-[#C2410C] sm:px-4 sm:py-2">
          <p className="font-display whitespace-nowrap text-sm font-black leading-tight text-stone-900 sm:text-lg">{farmName}</p>
          <p className="whitespace-nowrap text-[10px] font-bold text-[#9A3412] sm:text-xs">খামার থেকে আপনার ঘরে</p>
        </div>
        <div className="mx-auto flex w-3/4 justify-between" aria-hidden="true">
          <span className="h-5 w-1.5 rounded-b bg-[#7a5230] sm:h-7" />
          <span className="h-5 w-1.5 rounded-b bg-[#7a5230] sm:h-7" />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-[#2e7d32]/35 to-transparent" />
    </div>
  )
}

/**
 * 3D farm on EVERY device: static hero paints instantly, then the
 * Three.js chunk loads right after first paint / idle (short timeout)
 * once the hero is near the viewport, and fades in. No screen-size or
 * connection gate — even on 3G it loads, just after critical content
 * so the page is usable first.
 */
export default function Farm3DDeferred({ className = '' }: { className?: string }) {
  const { lang, state } = useStore()
  const farmName = farmDisplayName(state.settings.farmName)
  const ref = useRef<HTMLDivElement>(null)
  const [load, setLoad] = useState(false) // start downloading Three.js
  const [shown, setShown] = useState(false) // first 3D frame rendered

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let idleId = 0
    let timer = 0
    let raf1 = 0
    let raf2 = 0
    let armed = false
    const arm = () => {
      if (armed) return
      armed = true
      // Wait for first paint (double rAF), then idle with a short
      // 800ms timeout so 3D starts promptly even on a busy phone.
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          const ric = (window as unknown as {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
          }).requestIdleCallback
          if (ric) idleId = ric(() => setLoad(true), { timeout: 800 })
          else timer = window.setTimeout(() => setLoad(true), 300)
        })
      })
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect()
          arm()
        }
      },
      { rootMargin: '200px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      window.clearTimeout(timer)
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
      if (idleId && cic) cic(idleId)
    }
  }, [])

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <StaticFarmHero className="absolute inset-0 h-full w-full" farmName={farmName} />
      {load && (
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${shown ? 'opacity-100' : 'opacity-0'}`}
          style={{ touchAction: 'pan-y' }}
        >
          <Suspense fallback={null}>
            <Farm3D className="h-full w-full" farmName={farmName} onReady={() => setShown(true)} />
          </Suspense>
        </div>
      )}
      {load && !shown && (
        <div
          className="absolute bottom-3 right-3 z-10 flex items-center gap-2 rounded-full bg-stone-900/55 py-1.5 pl-2.5 pr-3 text-[11px] font-bold text-white shadow-lg backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" aria-hidden="true" />
          {lang === 'bn' ? '3D লোড হচ্ছে…' : 'Loading 3D…'}
        </div>
      )}
    </div>
  )
}
