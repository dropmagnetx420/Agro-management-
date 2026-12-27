import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import Icon from './Icon'

/* ---------------- Toast ---------------- */
interface ToastItem { id: number; msg: string; icon: string }
const ToastCtx = createContext<(msg: string, icon?: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const push = useCallback((msg: string, icon = 'check') => {
    const id = Date.now() + Math.random()
    setItems((xs) => [...xs.slice(-2), { id, msg, icon }])
    window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3400)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-8" aria-live="polite">
        {items.map((it) => (
          <div key={it.id} className="toast-in grad-border flex items-center gap-2.5 rounded-2xl bg-brand-950/95 py-3 pl-3.5 pr-5 text-sm font-bold text-white shadow-2xl backdrop-blur">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-honey-300 to-honey-500 text-brand-950">
              <Icon name={it.icon} size={15} />
            </span>
            {it.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

