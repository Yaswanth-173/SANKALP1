import { BudgetIcon, DashboardIcon, MaterialIcon, ProgressIcon, ProjectsIcon, SettingsIcon } from '../components/dashboard/icons.jsx'
import { CartIcon } from '../components/contractors/contractorIcons.jsx'

export const supervisorNavItems = [
  { to: '/supervisor', label: 'Projects', icon: ProjectsIcon, end: true },
  { to: '/dashboard/progress', label: 'Progress updates', icon: ProgressIcon },
  { to: '/dashboard/budget', label: 'Budget & expenses', icon: BudgetIcon },
  { to: '/dashboard/settings', label: 'Settings', icon: SettingsIcon },
]

// Contractors don't get the Budget & Expenses link — the backend never
// grants that role budget/expense routes (a contractor's job is the work,
// not the customer's finances), so there's nothing behind it for them.
export const contractorNavItems = [
  { to: '/contractor', label: 'Projects', icon: ProjectsIcon, end: true },
  { to: '/dashboard/progress', label: 'Progress updates', icon: ProgressIcon },
  { to: '/dashboard/settings', label: 'Settings', icon: SettingsIcon },
]

// Approved material suppliers (MS- IDs): their listing, catalog and incoming orders.
export const supplierNavItems = [
  { to: '/supplier', label: 'Overview', icon: DashboardIcon, end: true },
  { to: '/supplier/materials', label: 'Materials & Prices', icon: MaterialIcon },
  { to: '/supplier/orders', label: 'Orders', icon: CartIcon },
  { to: '/dashboard/settings', label: 'Settings', icon: SettingsIcon },
]
