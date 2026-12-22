import { lazy, Suspense, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import LandingPage from './pages/LandingPage.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { contractorNavItems } from './utils/supervisorNav.js'
import LiveTranslator from './i18n/live/LiveTranslator.jsx'
import { usePreferences } from './context/PreferencesContext.jsx'
import { useAuth } from './context/AuthContext.jsx'

// Every page except the landing page is code-split and loaded on demand.
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'))
const SignUpPage = lazy(() => import('./pages/SignUpPage.jsx'))
const ApplyPage = lazy(() => import('./pages/ApplyPage.jsx'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'))
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard.jsx'))
const CalendarPage = lazy(() => import('./pages/CalendarPage.jsx'))
const NotesPage = lazy(() => import('./pages/NotesPage.jsx'))
const MessagesPage = lazy(() => import('./pages/MessagesPage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))
const ContractorsPage = lazy(() => import('./pages/ContractorsPage.jsx'))
const ContractorDetailPage = lazy(() => import('./pages/ContractorDetailPage.jsx'))
const CartPage = lazy(() => import('./pages/CartPage.jsx'))
const TaskTrackerPage = lazy(() => import('./pages/TaskTrackerPage.jsx'))
const MaterialsPage = lazy(() => import('./pages/MaterialsPage.jsx'))
const SupplierDetailPage = lazy(() => import('./pages/SupplierDetailPage.jsx'))
const CostComparisonPage = lazy(() => import('./pages/CostComparisonPage.jsx'))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.jsx'))
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage.jsx'))
const ProgressUpdatesPage = lazy(() => import('./pages/ProgressUpdatesPage.jsx'))
const BudgetExpensesPage = lazy(() => import('./pages/BudgetExpensesPage.jsx'))
const SupervisorDashboardPage = lazy(() => import('./pages/SupervisorDashboardPage.jsx'))
const SupervisorProjectDetailPage = lazy(() => import('./pages/SupervisorProjectDetailPage.jsx'))
const SupplierPortalPage = lazy(() => import('./pages/SupplierPortalPage.jsx'))
const ProfessionalsPage = lazy(() => import('./pages/ProfessionalsPage.jsx'))
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const SystemStatus = lazy(() => import('./pages/SystemStatus.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

const CUSTOMER = ['customer']
const ADMIN = ['admin']

// `roles` omitted = any signed-in user; otherwise only those roles
// (others are redirected to their own home by ProtectedRoute).
const guard = (element, roles) => <ProtectedRoute allowRoles={roles}>{element}</ProtectedRoute>

function PageLoader() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-navy-950" role="status" aria-label="Loading">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-ink/20 border-t-gold-400" />
    </div>
  )
}

// Signed-in portals use the app palette (see :root[data-surface="app"] in
// index.css); public pages keep the marketing navy and gold. Set from the
// route, before paint, so lazy-loaded pages never flash the wrong colours.
const APP_ROUTES = /^\/(dashboard|supervisor|contractor|supplier|admin)(\/|$)/

function useAppSurface() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const isApp = APP_ROUTES.test(pathname)
  // Homeowners' pages wear the landing page's night blue and gold
  // (:root[data-palette="dusk"] in index.css); partners keep the app palette.
  const dusk = isApp && user?.role === 'customer'
  useLayoutEffect(() => {
    const root = document.documentElement
    if (isApp) root.setAttribute('data-surface', 'app')
    else root.removeAttribute('data-surface')
    if (dusk) root.setAttribute('data-palette', 'dusk')
    else root.removeAttribute('data-palette')
  }, [isApp, dusk])
}

function App() {
  useAppSurface()
  // Changing language redraws every page from scratch so dates, months and
  // all text come out in the new language at once.
  const { language } = usePreferences()
  return (
    <>
      <LiveTranslator />
      <Suspense key={language} fallback={<PageLoader />}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          {/* Supervisors, contractors and material suppliers apply; an admin approves them. */}
          <Route path="/apply" element={<ApplyPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/status" element={<SystemStatus />} />
          <Route path="/privacy" element={<PrivacyPage />} />

          {/* Customer (homeowner) portal */}
          <Route path="/dashboard" element={guard(<CustomerDashboard />, CUSTOMER)} />
          <Route path="/dashboard/projects" element={guard(<ProjectsPage />, CUSTOMER)} />
          <Route path="/dashboard/projects/:id" element={guard(<ProjectDetailPage />, CUSTOMER)} />
          <Route path="/dashboard/calendar" element={guard(<CalendarPage />, CUSTOMER)} />
          <Route path="/dashboard/notes" element={guard(<NotesPage />, CUSTOMER)} />
          <Route path="/dashboard/messages" element={guard(<MessagesPage />, CUSTOMER)} />
          <Route path="/dashboard/contractors" element={guard(<ContractorsPage />, CUSTOMER)} />
          <Route path="/dashboard/contractors/:slug" element={guard(<ContractorDetailPage />, CUSTOMER)} />
          <Route path="/dashboard/cart" element={guard(<CartPage />, CUSTOMER)} />
          <Route path="/dashboard/tasks" element={guard(<TaskTrackerPage />, CUSTOMER)} />
          <Route path="/dashboard/materials" element={guard(<MaterialsPage />, CUSTOMER)} />
          <Route path="/dashboard/materials/suppliers/:id" element={guard(<SupplierDetailPage />, CUSTOMER)} />
          <Route path="/dashboard/cost-comparison" element={guard(<CostComparisonPage />, CUSTOMER)} />

          {/* Shared across roles */}
          <Route path="/dashboard/settings" element={guard(<SettingsPage />)} />
          <Route path="/dashboard/professionals" element={guard(<ProfessionalsPage />, CUSTOMER)} />
          {/* Suppliers now apply through /apply and get an MS- ID once approved. */}
          <Route path="/dashboard/materials/become-a-supplier" element={<Navigate to="/apply?type=supplier" replace />} />
          <Route path="/dashboard/progress" element={guard(<ProgressUpdatesPage />, ['customer', 'supervisor', 'contractor'])} />
          <Route path="/dashboard/budget" element={guard(<BudgetExpensesPage />, ['customer', 'supervisor'])} />

          {/* Supervisor portal */}
          <Route path="/supervisor" element={guard(<SupervisorDashboardPage />, ['supervisor'])} />
          <Route path="/supervisor/projects/:id" element={guard(<SupervisorProjectDetailPage />, ['supervisor'])} />

          {/* Contractor portal (same screens, contractor navigation) */}
          <Route
            path="/contractor"
            element={guard(
              <SupervisorDashboardPage basePath="/contractor" navItems={contractorNavItems} subtitle="Projects you've been assigned to." />,
              ['contractor'],
            )}
          />
          <Route
            path="/contractor/projects/:id"
            element={guard(<SupervisorProjectDetailPage basePath="/contractor" navItems={contractorNavItems} />, ['contractor'])}
          />

          {/* Material supplier portal (approved suppliers, MS- IDs) */}
          <Route path="/supplier" element={guard(<SupplierPortalPage section="overview" />, ['supplier'])} />
          <Route path="/supplier/materials" element={guard(<SupplierPortalPage section="materials" />, ['supplier'])} />
          <Route path="/supplier/orders" element={guard(<SupplierPortalPage section="orders" />, ['supplier'])} />

          {/* Admin console */}
          <Route path="/admin" element={guard(<AdminPage section="dashboard" />, ADMIN)} />
          <Route path="/admin/users" element={guard(<AdminPage section="users" />, ADMIN)} />
          <Route path="/admin/applications" element={guard(<AdminPage section="applications" />, ADMIN)} />
          <Route path="/admin/platform" element={guard(<AdminPage section="platform" />, ADMIN)} />
          <Route path="/admin/suppliers" element={guard(<AdminPage section="suppliers" />, ADMIN)} />
          <Route path="/admin/categories" element={guard(<AdminPage section="categories" />, ADMIN)} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default App
