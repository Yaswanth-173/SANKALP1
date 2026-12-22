import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router'
import { BadgeCheck, BadgeX, Camera, CircleCheck, ClipboardList, FileUser, PackageCheck, PackageX, ShoppingCart, UserMinus, UserPlus, Wallet, ImageOff } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import { apiFetch } from '../../utils/api.js'
import { toDateKey } from '../../utils/date.js'
import { cx, formatDay, formatINR, relativeTime } from '../app/ui.jsx'
import { BellIcon } from './icons.jsx'

/* ------------------------------------------------------------------ */
/* What each notification says. One sentence per type, built here so  */
/* the Telugu/Hindi phrase table can match it ("~{0} added you to …"). */
/* `detail` is what someone typed (a task or update title) and is      */
/* never translated.                                                   */
/* ------------------------------------------------------------------ */
const ORDER_TEXT = {
  confirmed: (d) => `${d.supplierName} confirmed your order ${d.displayId}.`,
  delivered: (d) => `${d.supplierName} marked your order ${d.displayId} as delivered.`,
  cancelled: (d) => `${d.supplierName} cancelled your order ${d.displayId}.`,
}
const LISTING_TEXT = {
  verified: 'Your business listing was verified.',
  rejected: 'Your business listing was not approved.',
  disabled: 'Your business listing was turned off by Sankalp.',
}

function describe(n) {
  const d = n.data || {}
  switch (n.type) {
    case 'project_added':
      return { Icon: UserPlus, text: `${d.actorName} added you to “${d.projectName}” as the ${d.role}.` }
    case 'project_removed':
      return { Icon: UserMinus, text: `${d.actorName} removed you from “${d.projectName}”.` }
    case 'progress_posted':
      return {
        Icon: Camera,
        text: `${d.actorName} posted an update on “${d.projectName}”.`,
        detail: d.percent != null ? `${d.title} · ${d.percent}%` : d.title,
      }
    case 'task_assigned':
      return { Icon: ClipboardList, text: `${d.actorName} assigned you a task on “${d.projectName}”.`, detail: d.title }
    case 'task_completed':
      return { Icon: CircleCheck, text: `${d.actorName} completed a task on “${d.projectName}”.`, detail: d.title }
    case 'expense_added':
      return {
        Icon: Wallet,
        text: `${d.actorName} recorded an expense on “${d.projectName}”.`,
        detail: `${d.title} · ${formatINR(d.amount)}`,
      }
    case 'order_placed':
      return { Icon: ShoppingCart, text: `${d.actorName} placed order ${d.displayId}.`, detail: formatINR(d.amount) }
    case 'order_status':
      return { Icon: d.status === 'cancelled' ? PackageX : PackageCheck, text: (ORDER_TEXT[d.status] ?? ORDER_TEXT.confirmed)(d) }
    case 'order_cancelled':
      return { Icon: PackageX, text: `${d.actorName} cancelled order ${d.displayId}.` }
    case 'application_received':
      return { Icon: FileUser, text: `New application from ${d.actorName} (${d.role}).` }
    case 'supplier_status':
      return { Icon: d.status === 'verified' ? BadgeCheck : BadgeX, text: LISTING_TEXT[d.status] ?? LISTING_TEXT.verified }
    case 'photo_removed':
      return {
        Icon: ImageOff,
        text: d.status === 'avatar' ? 'The Sankalp team removed your profile photo.' : 'The Sankalp team removed one of your work photos.',
      }
    default:
      return { Icon: BellIcon, text: 'You have a new update.' }
  }
}

/* ------------------------------------------------------------------ */
/* Data. Every page draws its own shell, so the bell remounts on each   */
/* page change; a short shared cache stops that from refetching.        */
/* ------------------------------------------------------------------ */
const POLL_MS = 120_000 // checked every 2 minutes while the tab is visible
const FRESH_MS = 30_000
const cache = { unread: null, unreadAt: 0, items: null, itemsAt: 0, user: null }

function useNotifications(userId) {
  if (cache.user !== userId) Object.assign(cache, { unread: null, unreadAt: 0, items: null, itemsAt: 0, user: userId })
  const [unread, setUnread] = useState(cache.unread ?? 0)
  const [items, setItems] = useState(cache.items)

  const setCount = (n) => {
    cache.unread = n
    cache.unreadAt = Date.now()
    setUnread(n)
  }

  const refreshCount = useCallback(async (force = false) => {
    if (!force && Date.now() - cache.unreadAt < FRESH_MS) return
    try {
      const d = await apiFetch('/api/notifications/unread-count')
      if (d.unreadCount !== cache.unread) cache.itemsAt = 0 // something new: reload the list next time it opens
      setCount(d.unreadCount)
    } catch {
      /* offline or signed out: keep what we have */
    }
  }, [])

  const loadList = useCallback(async () => {
    if (cache.items && Date.now() - cache.itemsAt < FRESH_MS) return
    try {
      const d = await apiFetch('/api/notifications?limit=30')
      cache.items = d.notifications
      cache.itemsAt = Date.now()
      setItems(d.notifications)
      setCount(d.unreadCount)
    } catch {
      if (!cache.items) setItems([])
    }
  }, [])

  useEffect(() => {
    if (!userId) return undefined
    refreshCount()
    const tick = () => document.visibilityState === 'visible' && refreshCount(true)
    const timer = setInterval(tick, POLL_MS)
    const onFocus = () => refreshCount()
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [userId, refreshCount])

  const markRead = useCallback(async (id) => {
    const next = (cache.items || []).map((n) => (n.id === id ? { ...n, read: true } : n))
    cache.items = next
    setItems(next)
    try {
      const d = await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' })
      setCount(d.unreadCount)
    } catch {
      /* the next check corrects the count */
    }
  }, [])

  const markAllRead = useCallback(async () => {
    const next = (cache.items || []).map((n) => ({ ...n, read: true }))
    cache.items = next
    setItems(next)
    setCount(0)
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' })
    } catch {
      refreshCount(true)
    }
  }, [refreshCount])

  return { unread, items, loadList, markRead, markAllRead }
}

/* The homeowner's own calendar for the next 7 days (real entries only). */
const EVENT_LABEL = { site_visit: 'Site visit', delivery: 'Delivery', milestone: 'Milestone', other: 'Reminder' }
let upcomingCache = { at: 0, items: null, user: null }

function useUpcoming(enabled, userId) {
  if (upcomingCache.user !== userId) upcomingCache = { at: 0, items: null, user: userId }
  const [items, setItems] = useState(upcomingCache.items)
  useEffect(() => {
    if (!enabled) return undefined
    if (upcomingCache.items && Date.now() - upcomingCache.at < 60_000) return undefined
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
        upcomingCache = { at: Date.now(), items: next, user: userId }
        if (!cancelled) setItems(next)
      } catch {
        if (!cancelled) setItems([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [enabled, userId])
  return items
}

function NotificationRow({ n, onOpen }) {
  const { Icon, text, detail } = describe(n)
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(n)}
        className={cx(
          'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-ink/[0.04] focus-visible:bg-ink/[0.05] focus-visible:outline-none',
          !n.read && 'bg-gold-500/[0.06]',
        )}
      >
        <span
          className={cx(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
            n.read ? 'bg-ink/[0.06] text-ink/50' : 'bg-gold-500/15 text-gold-400',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cx('block text-[13px] leading-snug', n.read ? 'text-ink/70' : 'font-medium text-ink')}>{text}</span>
          {detail && (
            <span data-no-translate className="mt-0.5 block truncate text-xs text-ink/50">
              {detail}
            </span>
          )}
          <span className="mt-1 block text-[11px] text-ink/40">{relativeTime(n.createdAt)}</span>
        </span>
        {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold-500" aria-label="Unread" />}
      </button>
    </li>
  )
}

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isCustomer = user?.role === 'customer'
  const { unread, items, loadList, markRead, markAllRead } = useNotifications(user?.id ?? null)
  const upcoming = useUpcoming(isCustomer, user?.id ?? null)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const today = toDateKey(new Date())
  const soon = (upcoming || []).filter((e) => e.date <= toDateKey(new Date(Date.now() + 86400000))).length

  useEffect(() => {
    if (!open) return undefined
    loadList()
    const onPointer = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, loadList])

  const openOne = (n) => {
    if (!n.read) markRead(n.id)
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  const label = unread ? `Notifications, ${unread} unread` : soon ? `Notifications, ${soon} today or tomorrow` : 'Notifications'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink/60 transition-colors hover:bg-ink/[0.06] hover:text-ink"
      >
        <BellIcon className="h-[18px] w-[18px]" />
        <AnimatePresence>
          {unread > 0 ? (
            <motion.span
              key="count"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              className="tnum absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold leading-none text-charcoal ring-2 ring-navy-950"
            >
              {unread > 9 ? '9+' : unread}
            </motion.span>
          ) : (
            soon > 0 && <span key="dot" className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold-500 ring-2 ring-navy-950" />
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Notifications"
            className="app-pop absolute right-0 top-full z-40 mt-2 w-[min(23rem,calc(100vw-1.5rem))] origin-top-right overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-2.5">
              <p className="text-[13px] font-semibold text-ink">Notifications</p>
              {unread > 0 && (
                <button type="button" onClick={markAllRead} className="text-xs font-medium text-gold-400 hover:underline">
                  Mark all as read
                </button>
              )}
            </div>

            <div className="max-h-[min(26rem,70vh)] overflow-y-auto">
              {!items ? (
                <p className="px-4 py-6 text-center text-[13px] text-ink/55">Loading…</p>
              ) : items.length === 0 ? (
                <div className="px-4 py-6 text-center">
                  <p className="text-[13px] font-medium text-ink/70">No notifications yet.</p>
                  <p className="mt-1 text-xs text-ink/45">News about your projects, tasks and orders will show up here.</p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--app-line)]">
                  {items.map((n) => (
                    <NotificationRow key={n.id} n={n} onOpen={openOne} />
                  ))}
                </ul>
              )}

              {isCustomer && (
                <section className="border-t border-[var(--app-line)]">
                  <div className="flex items-center justify-between px-4 pb-1 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/45">Coming up this week</p>
                    <Link to="/dashboard/calendar" onClick={() => setOpen(false)} className="text-xs font-medium text-gold-400 hover:underline">
                      Calendar
                    </Link>
                  </div>
                  {!upcoming || upcoming.length === 0 ? (
                    <p className="px-4 pb-4 pt-1 text-xs text-ink/50">{upcoming ? 'Nothing on your calendar this week.' : 'Loading…'}</p>
                  ) : (
                    <ul className="pb-1">
                      {upcoming.map((e) => (
                        <li key={e.id} className="flex items-start gap-3 px-4 py-2">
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
                </section>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
