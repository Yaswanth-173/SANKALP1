import { useEffect, useLayoutEffect, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import AnimatedIcon from './AnimatedIcon.jsx'
import Logo from '../Logo.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useTranslation } from '../../i18n/index.js'
import { CartIcon, HammerIcon } from '../contractors/contractorIcons.jsx'
import { PARTNER_LABEL } from '../../utils/partners.js'
import { roleHome } from '../../utils/roleHome.js'
import { contractorNavItems, supervisorNavItems, supplierNavItems } from '../../utils/supervisorNav.js'
import { Avatar, cx } from '../app/ui.jsx'
import {
  BudgetIcon,
  CalendarIcon,
  CloseIcon,
  CompareIcon,
  ContractorsIcon,
  DashboardIcon,
  LogoutIcon,
  MaterialIcon,
  MessagesIcon,
  NotesIcon,
  ProgressIcon,
  ProjectsIcon,
  SettingsIcon,
  TaskTrackerIcon,
} from './icons.jsx'

/**
 * App navigation. Homeowners get the full menu, grouped the way the work
 * happens on a build (site, materials, people, planner). Other roles pass
 * their own flat `navItems` (see utils/supervisorNav.js and AdminPage),
 * which render as a single group.
 */
function useCustomerNav() {
  const { t } = useTranslation()
  return [
    {
      items: [
        { to: '/dashboard', label: t('nav.dashboard'), icon: DashboardIcon, end: true },
        { to: '/dashboard/projects', label: 'Projects', icon: ProjectsIcon },
      ],
    },
    {
      heading: 'Site',
      items: [
        { to: '/dashboard/tasks', label: 'Task tracker', icon: TaskTrackerIcon },
        { to: '/dashboard/progress', label: 'Progress updates', icon: ProgressIcon },
        { to: '/dashboard/budget', label: 'Budget & expenses', icon: BudgetIcon },
      ],
    },
    {
      heading: 'Materials',
      items: [
        { to: '/dashboard/materials', label: 'Material details', icon: MaterialIcon },
        { to: '/dashboard/cost-comparison', label: 'Cost comparison', icon: CompareIcon },
      ],
    },
    {
      heading: 'People',
      items: [
        { to: '/dashboard/professionals', label: 'Professionals', icon: ContractorsIcon },
        { to: '/dashboard/contractors', label: 'Contractor directory', icon: HammerIcon },
        { to: '/dashboard/cart', label: 'Cart', icon: CartIcon },
        { to: '/dashboard/messages', label: t('nav.messages'), icon: MessagesIcon },
      ],
    },
    {
      heading: 'Planner',
      items: [
        { to: '/dashboard/calendar', label: t('nav.calendar'), icon: CalendarIcon },
        { to: '/dashboard/notes', label: t('nav.notes'), icon: NotesIcon },
      ],
    },
  ]
}

// Shared pages (Settings, Progress) render the shell without a menu of
// their own; partners and admins still get their role's menu there.
const ROLE_NAV = {
  supervisor: supervisorNavItems,
  contractor: contractorNavItems,
  supplier: supplierNavItems,
  admin: [{ to: '/admin', label: 'Admin console', icon: DashboardIcon, end: true }],
}

export function useNavGroups(navItemsProp) {
  const { user } = useAuth()
  const customerNav = useCustomerNav()
  const items = navItemsProp || ROLE_NAV[user?.role]
  // Settings always sits in the sidebar footer, so drop it from role menus.
  return items ? [{ items: items.filter((i) => i.to !== '/dashboard/settings') }] : customerNav
}

// Where the current-page highlight was last drawn, so on the next page it
// glides from the old menu item to the new one. The menu is drawn afresh
// on every page, so this lives outside the component.
let lastMarkTop = null
// The menu items slide in once per visit, not on every page.
let introPlayed = false

function ActiveMark({ linkRef }) {
  const y = useMotionValue(0)
  const reduce = useReducedMotion()
  useLayoutEffect(() => {
    const el = linkRef.current
    if (!el || el.offsetParent === null) return undefined
    const top = el.offsetTop
    let controls
    if (lastMarkTop != null && lastMarkTop !== top && !reduce) {
      y.set(lastMarkTop - top)
      controls = animate(y, 0, { type: 'spring', stiffness: 360, damping: 30 })
    }
    lastMarkTop = top
    return () => controls?.stop()
  }, [linkRef, reduce, y])
  return <motion.span aria-hidden="true" style={{ y }} className="nav-mark absolute inset-0 rounded-lg" />
}

const navItemMotion = {
  hidden: { opacity: 0, x: -14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
}

function NavItem({ to, label, icon: Icon, end, onClick }) {
  const ref = useRef(null)
  return (
    <motion.div variants={navItemMotion}>
      <NavLink
        ref={ref}
        to={to}
        end={end}
        onClick={onClick}
        className={({ isActive }) =>
          cx(
            'nav-link ai-host group relative isolate flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] transition-colors duration-150',
            isActive ? 'ai-play font-medium text-ink' : 'text-ink/65 hover:text-ink',
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && <ActiveMark linkRef={ref} />}
            <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
              <AnimatedIcon icon={Icon} className={cx('h-[18px] w-[18px]', isActive ? 'text-gold-400' : 'text-ink/45 group-hover:text-ink/80')} />
            </span>
            <span className="relative truncate transition-transform duration-300 group-hover:translate-x-0.5">{label}</span>
          </>
        )}
      </NavLink>
    </motion.div>
  )
}

function Sidebar({ onClose, navItems: navItemsProp }) {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const groups = useNavGroups(navItemsProp)
  const playIntro = !introPlayed
  useEffect(() => {
    introPlayed = true
  }, [])

  const handleLogout = async () => {
    const role = user?.role
    await logout()
    navigate(PARTNER_LABEL[role] ? `/login?as=${role}` : '/login')
  }

  const roleLabel = user?.partnerId
    ? `${PARTNER_LABEL[user.role]} · ${user.partnerId}`
    : user?.role === 'admin'
      ? 'Administrator'
      : 'Homeowner'

  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col border-r border-[var(--app-line)] bg-navy-900">
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--app-line)] px-3">
        {/* The official logo has a white wordmark, so it sits on a dark plate in light mode. */}
        <Link
          to={roleHome(user?.role)}
          onClick={onClose}
          aria-label="Sankalp home"
          className="flex items-center rounded-lg bg-[#17150f] px-2.5 py-1 dark:bg-transparent dark:px-1"
        >
          <Logo className="h-8 w-auto" />
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-md text-ink/55 hover:bg-ink/[0.06] hover:text-ink lg:hidden"
          >
            <CloseIcon className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      <motion.nav
        aria-label="Main"
        className="flex-1 overflow-y-auto px-3 py-3"
        initial={playIntro ? 'hidden' : false}
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035, delayChildren: 0.1 } } }}
      >
        {groups.map((group, gi) => (
          <div key={group.heading || gi} className={gi ? 'mt-5' : ''}>
            {group.heading && (
              <motion.p variants={navItemMotion} className="mb-1 flex items-center gap-2 px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink/40">
                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-gold-500/70" />
                {group.heading}
              </motion.p>
            )}
            <div className="flex flex-col gap-px">
              {group.items.map((item) => (
                <NavItem key={item.to} {...item} onClick={onClose} />
              ))}
            </div>
          </div>
        ))}
      </motion.nav>

      <div className="shrink-0 border-t border-[var(--app-line)] p-3">
        <NavItem to="/dashboard/settings" label={t('nav.settings')} icon={SettingsIcon} onClick={onClose} />
        <div className="mt-2 flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <Avatar name={user?.fullName || ''} src={user?.avatarUrl} size={30} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium leading-tight text-ink">{user?.fullName || t('common.loading')}</p>
            <p className="truncate text-[11.5px] leading-tight text-ink/50">{roleLabel}</p>
          </div>
          <button
            onClick={handleLogout}
            aria-label={t('nav.logout')}
            title={t('nav.logout')}
            className="ai-host flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink/50 transition-colors hover:bg-red-400/10 hover:text-red-400"
          >
            <AnimatedIcon icon={LogoutIcon} className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
