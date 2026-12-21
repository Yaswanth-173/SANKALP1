import { Link, NavLink, useNavigate } from 'react-router'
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

function NavItem({ to, label, icon: Icon, end, onClick }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cx(
          'group relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors duration-150',
          isActive ? 'bg-ink/[0.07] font-medium text-ink' : 'text-ink/65 hover:bg-ink/[0.04] hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span aria-hidden="true" className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-gold-500" />}
          <Icon className={cx('h-[17px] w-[17px] shrink-0', isActive ? 'text-gold-400' : 'text-ink/45 group-hover:text-ink/70')} />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  )
}

function Sidebar({ onClose, navItems: navItemsProp }) {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const groups = useNavGroups(navItemsProp)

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

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-3">
        {groups.map((group, gi) => (
          <div key={group.heading || gi} className={gi ? 'mt-5' : ''}>
            {group.heading && (
              <p className="mb-1 px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink/40">{group.heading}</p>
            )}
            <div className="flex flex-col gap-px">
              {group.items.map((item) => (
                <NavItem key={item.to} {...item} onClick={onClose} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-[var(--app-line)] p-3">
        <NavItem to="/dashboard/settings" label={t('nav.settings')} icon={SettingsIcon} onClick={onClose} />
        <div className="mt-2 flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <Avatar name={user?.fullName || ''} size={30} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium leading-tight text-ink">{user?.fullName || t('common.loading')}</p>
            <p className="truncate text-[11.5px] leading-tight text-ink/50">{roleLabel}</p>
          </div>
          <button
            onClick={handleLogout}
            aria-label={t('nav.logout')}
            title={t('nav.logout')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink/50 transition-colors hover:bg-red-400/10 hover:text-red-400"
          >
            <LogoutIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
