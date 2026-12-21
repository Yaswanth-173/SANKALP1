import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useLocation } from 'react-router'
import Sidebar, { useNavGroups } from './Sidebar.jsx'
import ThemeToggle from '../ThemeToggle.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { apiFetch } from '../../utils/api.js'
import { toDateKey } from '../../utils/date.js'
import { cx, formatDay } from '../app/ui.jsx'
import { BellIcon, ChevronRightIcon, MenuIcon } from './icons.jsx'

/* ------------------------------------------------------------------ */
/* Notifications: the homeowner's own calendar for the next 7 days.    */
/* Real entries only; cached briefly so page changes don't refetch.   */
/* ------------------------------------------------------------------ */
const EVENT_LABEL = { site_visit: 'Site visit', delivery: 'Delivery', milestone: 'Milestone', other: 'Reminder' }
let upcomingCache = { at: 0, items: null }

function useUpcoming(enabled) {
  const [items, setItems] = useState(upcomingCache.items)
  useEffect(() => {
    if (!enabled) return
    if (upcomingCache.items && Date.now() - upcomingCache.at < 60_000) return
    let cancelled = false
    ;(async () => {
      const now = new Date()
      const later = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7)
      const months = [[now.getFullYear(), now.getMonth() + 1]]
      if (later.getMonth() !== now.getMonth()) months.push([later.getFullYear(), later.getMonth() + 1])
      try {
        const lists = await Promise.all(months.map(([y, m]) => apiFetch(`/api/calendar/events?year=${y}&month=${m}`)))
        const from = toDateKey(now)
        const to = toDateKey(later)
        const next = lists
          .flatMap((l) => l.events || [])
          .filter((e) => e.date >= from && e.date <= to)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(0, 6)
        upcomingCache = { at: Date.now(), items: next }
        if (!cancelled) setItems(next)
      } catch {
        if (!cancelled) setItems([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [enabled])
  return items
}

function Notifications() {
  const { user } = useAuth()
  const isCustomer = user?.role === 'customer'
  const items = useUpcoming(isCustomer)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const today = toDateKey(new Date())
  const soon = (items || []).filter((e) => e.date <= toDateKey(new Date(Date.now() + 86400000))).length

  useEffect(() => {
    if (!open) return
    const onPointer = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={soon ? `Notifications, ${soon} today or tomorrow` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink/60 transition-colors hover:bg-ink/[0.06] hover:text-ink"
      >
        <BellIcon className="h-[18px] w-[18px]" />
        {soon > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold-500 ring-2 ring-navy-950" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            role="dialog"
            aria-label="Notifications"
            className="app-pop absolute right-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--app-line)] px-4 py-2.5">
              <p className="text-[13px] font-semibold text-ink">{isCustomer ? 'Coming up this week' : 'Notifications'}</p>
              {isCustomer && (
                <Link to="/dashboard/calendar" onClick={() => setOpen(false)} className="text-xs font-medium text-gold-400 hover:underline">
                  Calendar
                </Link>
              )}
            </div>
            {!isCustomer || !items || items.length === 0 ? (
              <p className="px-4 py-6 text-center text-[13px] text-ink/55">
                {isCustomer && !items ? 'Loading…' : "You're all caught up."}
              </p>
            ) : (
              <ul className="max-h-80 overflow-y-auto py-1">
                {items.map((e) => (
                  <li key={e.id} className="flex items-start gap-3 px-4 py-2.5">
                    <span className="mt-0.5 w-11 shrink-0 text-center">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink/45">
                        {e.date === today ? 'Today' : formatDay(e.date, { weekday: 'short' })}
                      </span>
                      <span className="tnum block text-base font-semibold leading-tight text-ink">{Number(e.date.slice(8))}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">{e.title}</span>
                      <span className="block text-xs text-ink/50">{EVENT_LABEL[e.type] || 'Reminder'}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Breadcrumb from the menu: "Site / Task tracker".                    */
/* ------------------------------------------------------------------ */
function Breadcrumb({ navItems }) {
  const { pathname } = useLocation()
  const groups = useNavGroups(navItems)
  let best = null
  for (const g of groups) {
    for (const item of g.items) {
      const match = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)
      if (match && (!best || item.to.length > best.item.to.length)) best = { group: g.heading, item }
    }
  }
  if (!best && pathname.startsWith('/dashboard/settings')) best = { item: { label: 'Settings', to: '/dashboard/settings' } }
  if (!best) return null
  const deeper = pathname !== best.item.to && !best.item.end
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
      {best.group && (
        <>
          <span className="hidden text-ink/45 sm:inline">{best.group}</span>
          <ChevronRightIcon className="hidden h-3.5 w-3.5 text-ink/30 sm:block" />
        </>
      )}
      {deeper ? (
        <>
          <Link to={best.item.to} className="truncate text-ink/60 hover:text-ink">
            {best.item.label}
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-ink/30" />
          <span className="truncate font-medium text-ink">Details</span>
        </>
      ) : (
        <span className="truncate font-medium text-ink">{best.item.label}</span>
      )}
    </nav>
  )
}

// `sidebarProps` is forwarded to Sidebar so other roles' shells can swap in
// their own nav items without duplicating this whole layout.
function DashboardShell({ children, sidebarProps }) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { pathname } = useLocation()

  // Close the phone menu whenever the page changes.
  useEffect(() => setDrawerOpen(false), [pathname])

  return (
    <div className="flex min-h-screen w-full bg-navy-950">
      <div className="sticky top-0 hidden h-screen lg:flex">
        <Sidebar {...sidebarProps} />
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-y-0 left-0 z-50 shadow-2xl lg:hidden"
            >
              <Sidebar {...sidebarProps} onClose={() => setDrawerOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* min-w-0 lets this flex child shrink below its content width on phones. */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-[var(--app-line)] bg-navy-950/90 px-3 backdrop-blur-md supports-[backdrop-filter]:bg-navy-950/75 sm:px-6 lg:px-8">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/70 hover:bg-ink/[0.06] lg:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <Breadcrumb navItems={sidebarProps?.navItems} />
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle variant="app" />
            <Notifications />
          </div>
        </header>

        <main className={cx('mx-auto w-full min-w-0 max-w-[1400px] flex-1 px-4 pb-12 sm:px-6 lg:px-8')}>
          {/* Each page settles in with a short rise and fade. Once it has
              settled the wrapper has no transform, so fixed pop-ups and
              toasts inside the page are placed as before. */}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            {typeof children === 'function' ? children({ onMenuClick: () => setDrawerOpen(true) }) : children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}

export default DashboardShell
