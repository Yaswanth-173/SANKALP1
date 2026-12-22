import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useLocation } from 'react-router'
import Sidebar, { useNavGroups } from './Sidebar.jsx'
import NotificationBell from './NotificationBell.jsx'
import ThemeToggle from '../ThemeToggle.jsx'
import { cx } from '../app/ui.jsx'
import { ChevronRightIcon, MenuIcon } from './icons.jsx'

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
      {/* Homeowners only (data-palette="dusk"): slow lights and faint stars behind the pages. */}
      <div aria-hidden="true" className="dusk-backdrop">
        <span className="db-stars" />
        <span className="db-1" />
        <span className="db-2" />
        <span className="db-3" />
      </div>
      <div className="sticky top-0 z-[1] hidden h-screen lg:flex">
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
      <div className="relative flex min-w-0 flex-1 flex-col">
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
            <NotificationBell />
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
