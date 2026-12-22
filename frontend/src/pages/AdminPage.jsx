import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle2, CircleSlash, ClipboardCheck, Clock, HelpCircle, Loader2, MapPin, Monitor, RefreshCw, Search, ShieldCheck, Smartphone, Tablet, XCircle } from 'lucide-react'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { DashboardIcon, SettingsIcon, UserIcon, MaterialIcon, BudgetIcon, ProjectsIcon } from '../components/dashboard/icons.jsx'
import { apiFetch } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { appLocale } from '../i18n/locale.js'
import { Avatar } from '../components/app/ui.jsx'
import { PhotoViewer } from '../components/app/WorkPhotos.jsx'
import { imageThumb } from '../utils/upload.js'
import { AnimatePresence } from 'framer-motion'

export const adminNavItems = [
  { to: '/admin', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/admin/users', label: 'Users', icon: UserIcon },
  { to: '/admin/applications', label: 'Applications', icon: ClipboardCheck },
  { to: '/admin/platform', label: 'Platform activity', icon: ProjectsIcon },
  { to: '/admin/suppliers', label: 'Supplier listings', icon: MaterialIcon },
  { to: '/admin/categories', label: 'Budget categories', icon: BudgetIcon },
  { to: '/dashboard/settings', label: 'Settings', icon: SettingsIcon },
]

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })
const ROLE_LABEL = { customer: 'Homeowners', supervisor: 'Supervisors', contractor: 'Contractors', supplier: 'Suppliers', admin: 'Admins' }
// Supervisors, contractors and suppliers only get a Sankalp ID once approved; until then show where their application stands.
const APPLICATION_TAG = { pending: 'application waiting', rejected: 'application rejected' }
const roleText = (u) => [ROLE_LABEL[u.role]?.replace(/s$/, '') ?? u.role, u.partnerId ?? APPLICATION_TAG[u.approvalStatus]].filter(Boolean).join(' · ')
const STATUS = {
  pending: { label: 'Pending review', icon: Clock, cls: 'text-amber-300' },
  verified: { label: 'Verified', icon: CheckCircle2, cls: 'text-emerald-300' },
  rejected: { label: 'Rejected', icon: XCircle, cls: 'text-red-300' },
  disabled: { label: 'Disabled', icon: CircleSlash, cls: 'text-ink/50' },
}

function Card({ title, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-ink/10 bg-navy-900/50 p-5 sm:p-6 ${className}`}>
      {title && <h2 className="font-display text-base font-semibold text-ink">{title}</h2>}
      {children}
    </section>
  )
}

function StatTile({ label, value, hint }) {
  return (
    <div className="min-w-0 rounded-2xl border border-ink/10 bg-navy-900/50 p-4 sm:p-5">
      <p className="text-xs text-ink/55">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl" title={value.toLocaleString('en-IN')}>
        {compact.format(value)}
      </p>
      {hint && <p className="mt-1 truncate text-xs text-ink/45" title={hint}>{hint}</p>}
    </div>
  )
}

function ErrorNote({ children }) {
  return <p role="alert" className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300">{children}</p>
}

function Loading() {
  return (
    <div className="flex justify-center py-16">
      <Spinner className="h-6 w-6 text-ink/40" />
    </div>
  )
}

/* ---------------- Dashboard: sign-ups and sign-ins ---------------- */
const FAIL_REASON = {
  invalid_password: 'Wrong password',
  unknown_account: 'No such account',
  unverified: 'Email not verified',
  deactivated: 'Deactivated account',
  wrong_portal: 'Used the wrong sign-in tab',
}
const DEVICE_ICON = { desktop: Monitor, mobile: Smartphone, tablet: Tablet, unknown: HelpCircle }
const fullTime = (d) => new Date(d).toLocaleString(appLocale(), { dateStyle: 'medium', timeStyle: 'short' })
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
function ago(d) {
  const s = Math.round((new Date(d).getTime() - Date.now()) / 1000)
  const a = Math.abs(s)
  if (a < 60) return 'just now'
  if (a < 3600) return rtf.format(Math.round(s / 60), 'minute')
  if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour')
  if (a < 7 * 86400) return rtf.format(Math.round(s / 86400), 'day')
  return new Date(d).toLocaleDateString(appLocale(), { day: 'numeric', month: 'short', year: 'numeric' })
}

function Time({ value }) {
  return <time dateTime={new Date(value).toISOString()} title={fullTime(value)}>{ago(value)}</time>
}

// Browser and system names (Chrome, Edge, Windows...) are names, not words to
// translate ("Windows" is also a building material); only our own labels are.
const OWN_LABELS = new Set(['Unknown', 'Script / API client'])
const deviceName = (v) => (OWN_LABELS.has(v) ? v : <span data-no-translate>{v}</span>)

function Device({ device }) {
  const Icon = DEVICE_ICON[device.type] ?? HelpCircle
  const unknown = device.browser === 'Unknown' && device.os === 'Unknown'
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-ink/70">
      <Icon className="h-3.5 w-3.5 shrink-0 text-ink/45" aria-hidden="true" />
      <span className="truncate">{unknown ? 'Unknown device' : <>{deviceName(device.browser)} · {deviceName(device.os)}</>}</span>
      <span className="sr-only">({device.type})</span>
    </span>
  )
}

function VerifiedBadge({ verified }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 text-xs text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /><span className="text-ink/70">Verified</span></span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs text-amber-300"><Clock className="h-3.5 w-3.5" aria-hidden="true" /><span className="text-ink/70">Not verified</span></span>
  )
}

const TH = 'py-2.5 pr-4 text-xs font-medium uppercase tracking-wide text-ink/45'

function RecentLogins({ rows }) {
  if (rows.length === 0) return <p className="mt-4 text-sm text-ink/50">No sign-ins recorded yet. They appear here from the next login.</p>
  return (
    <>
      <div className="mt-3 hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink/10">
              <th scope="col" className={TH}>User</th>
              <th scope="col" className={TH}>When</th>
              <th scope="col" className={TH}>Device</th>
              <th scope="col" className={`${TH} pr-0`}>IP address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="max-w-[16rem] py-3 pr-4">
                  <p className="truncate font-medium text-ink">{r.fullName ?? r.email}</p>
                  <p className="truncate text-xs text-ink/50">
                    {r.email}
                    {r.method === 'email_verification' && ' · after verifying email'}
                  </p>
                </td>
                <td className="whitespace-nowrap py-3 pr-4 text-ink/70"><Time value={r.at} /></td>
                <td className="max-w-[14rem] py-3 pr-4"><Device device={r.device} /></td>
                <td className="whitespace-nowrap py-3 font-mono text-xs text-ink/55">{r.ip ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 divide-y divide-ink/10 md:hidden">
        {rows.map((r) => (
          <li key={r.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-medium text-ink">{r.email}</p>
              <span className="shrink-0 text-xs text-ink/55"><Time value={r.at} /></span>
            </div>
            <p className="mt-1 flex min-w-0 items-center gap-2 text-xs">
              <Device device={r.device} />
              {r.ip && <span className="shrink-0 font-mono text-ink/45">{r.ip}</span>}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}

function FailedLogins({ rows }) {
  if (rows.length === 0) return <p className="mt-4 text-sm text-ink/50">No failed sign-in attempts.</p>
  return (
    <ul className="mt-3 divide-y divide-ink/10">
      {rows.map((r) => (
        <li key={r.id} className="py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate text-sm text-ink">{r.identifier}</p>
            <span className="shrink-0 text-xs text-ink/55"><Time value={r.at} /></span>
          </div>
          <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1 text-red-300">
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-ink/70">{FAIL_REASON[r.reason] ?? r.reason}</span>
            </span>
            <Device device={r.device} />
          </p>
        </li>
      ))}
    </ul>
  )
}

function RoleBars({ byRole, total }) {
  const max = Math.max(1, ...Object.values(byRole))
  return (
    <dl className="mt-4 space-y-3.5 text-sm">
      {Object.entries(byRole).map(([role, n]) => (
        <div key={role}>
          <div className="flex items-baseline justify-between">
            <dt className="text-ink/70">{ROLE_LABEL[role] ?? role}</dt>
            <dd className="font-semibold text-ink">
              {n.toLocaleString('en-IN')}
              {total > 0 && <span className="ml-1.5 text-xs font-normal text-ink/45">{Math.round((n / total) * 100)}%</span>}
            </dd>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-ink/10" aria-hidden="true">
            <div className="h-1.5 rounded-full bg-gold-500" style={{ width: `${(n / max) * 100}%`, minWidth: n > 0 ? '6px' : 0 }} />
          </div>
        </div>
      ))}
    </dl>
  )
}

function AllUsers() {
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    apiFetch(`/api/admin/users?page=${page}&limit=20`)
      .then((r) => live && (setResult(r), setError('')))
      .catch((e) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [page])

  const meta = result?.meta
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-ink">All users{meta ? ` (${meta.total.toLocaleString('en-IN')})` : ''}</h2>
        <Link to="/admin/users" className="text-sm font-medium text-gold-400 hover:text-gold-300">Search &amp; manage access</Link>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!result ? (
        !error && <Loading />
      ) : result.users.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink/50">No users yet.</p>
      ) : (
        <>
          <div className="mt-3 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10">
                  <th scope="col" className={TH}>User</th>
                  <th scope="col" className={TH}>Role</th>
                  <th scope="col" className={TH}>Email</th>
                  <th scope="col" className={TH}>Last login</th>
                  <th scope="col" className={`${TH} pr-0 text-right`} title="Counted since login tracking was added">Logins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {result.users.map((u) => (
                  <tr key={u.id}>
                    <td className="max-w-[18rem] py-3 pr-4">
                      <p className="truncate font-medium text-ink">
                        {u.fullName}
                        {!u.isActive && <span className="ml-2 rounded-full bg-red-400/10 px-2 py-0.5 text-[10px] font-medium text-red-300">Deactivated</span>}
                      </p>
                      <p className="truncate text-xs text-ink/50">{u.email}</p>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-ink/70">
                      {ROLE_LABEL[u.role]?.replace(/s$/, '') ?? u.role}
                      {u.partnerId && <span className="ml-1.5 font-mono text-xs text-gold-400">{u.partnerId}</span>}
                      {!u.partnerId && APPLICATION_TAG[u.approvalStatus] && <span className="ml-1.5 text-xs text-amber-300/80">{APPLICATION_TAG[u.approvalStatus]}</span>}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4"><VerifiedBadge verified={u.emailVerified} /></td>
                    <td className="whitespace-nowrap py-3 pr-4 text-ink/70">{u.lastLoginAt ? <Time value={u.lastLoginAt} /> : <span className="text-ink/40">Never</span>}</td>
                    <td className="py-3 text-right font-semibold tabular-nums text-ink">{u.loginCount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-3 divide-y divide-ink/10 md:hidden">
            {result.users.map((u) => (
              <li key={u.id} className="py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 truncate text-sm font-medium text-ink">{u.fullName}</p>
                  <span className="shrink-0 text-xs text-ink/55">{u.loginCount.toLocaleString('en-IN')} {u.loginCount === 1 ? 'login' : 'logins'}</span>
                </div>
                <p className="truncate text-xs text-ink/50">{u.email}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/55">
                  <span>{roleText(u)}</span>
                  <VerifiedBadge verified={u.emailVerified} />
                  <span>Last login: {u.lastLoginAt ? <Time value={u.lastLoginAt} /> : 'never'}</span>
                  {!u.isActive && <span className="text-red-300">Deactivated</span>}
                </p>
              </li>
            ))}
          </ul>
          {meta && meta.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between gap-3 text-sm text-ink/60">
              <span>Page {meta.page} of {meta.totalPages}</span>
              <div className="flex gap-2">
                <button type="button" disabled={!meta.hasPrevPage} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-ink/15 px-3 py-1.5 disabled:opacity-40">Previous</button>
                <button type="button" disabled={!meta.hasNextPage} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-ink/15 px-3 py-1.5 disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  )
}

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setStats(await apiFetch('/api/admin/stats'))
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (!stats) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />
  const { users: u, logins: l } = stats
  const pct = (n) => (u.total ? `${Math.round((n / u.total) * 100)}% of users` : undefined)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink/50">
          Updated {new Date(stats.generatedAt).toLocaleTimeString(appLocale(), { timeStyle: 'short' })} · "Today" starts at midnight India time
        </p>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-ink/15 px-3 py-1.5 text-sm text-ink/80 transition hover:border-gold-500/50 hover:text-ink disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}

      {stats.applications?.pending > 0 && (
        <Link
          to="/admin/applications"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100 transition hover:border-amber-300/60"
        >
          <span className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            <strong>{stats.applications.pending}</strong> application{stats.applications.pending === 1 ? '' : 's'} waiting for your decision
            <span className="text-amber-200/70">
              ({Object.entries(stats.applications.pendingByType).filter(([, n]) => n).map(([t, n]) => `${n} ${APP_TYPE[t].toLowerCase()}`).join(', ')})
            </span>
          </span>
          <span className="font-semibold">Review →</span>
        </Link>
      )}

      <section aria-labelledby="signups-h">
        <h2 id="signups-h" className="mb-3 text-sm font-semibold text-ink/70">Sign-ups</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatTile label="Total users" value={u.total} hint={`${u.byRole.customer.toLocaleString('en-IN')} homeowners`} />
          <StatTile label="Verified" value={u.verified} hint={pct(u.verified)} />
          <StatTile label="Not verified" value={u.unverified} hint="Code never entered" />
          <StatTile label="Deactivated" value={u.deactivated} hint="Blocked by an admin" />
        </div>
      </section>

      <section aria-labelledby="logins-h">
        <h2 id="logins-h" className="mb-3 text-sm font-semibold text-ink/70">Sign-ins</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatTile label="Total logins" value={l.total} hint="Since tracking began" />
          <StatTile label="Logins today" value={l.today} hint={`${l.failedToday.toLocaleString('en-IN')} failed today`} />
          <StatTile label="Last 7 days" value={l.last7Days} hint="Rolling 7 days" />
          <StatTile label="Failed, last 7 days" value={l.failedLast7Days} hint="Wrong password, unknown account..." />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Recent logins" className="min-w-0 self-start lg:col-span-2">
          <p className="mt-1 text-xs text-ink/45">Last 20 successful sign-ins</p>
          <RecentLogins rows={stats.recentLogins} />
        </Card>
        <div className="min-w-0 space-y-5">
          <Card title="Users by role">
            <RoleBars byRole={u.byRole} total={u.total} />
          </Card>
          <Card title="Failed sign-in attempts">
            <p className="mt-1 text-xs text-ink/45">Last 10</p>
            <FailedLogins rows={stats.recentFailedLogins} />
          </Card>
        </div>
      </div>

      <AllUsers />
    </div>
  )
}

/* ---------------- Platform activity ---------------- */
function Overview() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/api/admin/overview').then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <ErrorNote>{error}</ErrorNote>
  if (!data) return <Loading />
  const t = data.totals

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile label="Total users" value={t.users} />
        <StatTile label="New users, last 30 days" value={t.newUsers30d} />
        <StatTile label="Projects" value={t.projects} />
        <StatTile label="Tasks" value={t.tasks} />
        <StatTile label="Material orders" value={t.orders} />
        <StatTile label="Expenses recorded" value={t.expenses} />
        <StatTile label="Pending supplier approvals" value={data.suppliersByStatus.pending} />
        <StatTile label="Deactivated accounts" value={t.deactivated} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Users by role">
          <dl className="mt-4 divide-y divide-ink/10 text-sm">
            {Object.entries(data.usersByRole).map(([role, n]) => (
              <div key={role} className="flex items-center justify-between py-2.5">
                <dt className="text-ink/70">{ROLE_LABEL[role] ?? role}</dt>
                <dd className="font-semibold text-ink">{n.toLocaleString('en-IN')}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Registered suppliers">
          <dl className="mt-4 divide-y divide-ink/10 text-sm">
            {Object.entries(STATUS).map(([key, s]) => (
              <div key={key} className="flex items-center justify-between py-2.5">
                <dt className={`flex items-center gap-2 ${s.cls}`}>
                  <s.icon className="h-4 w-4" aria-hidden="true" />
                  <span className="text-ink/70">{s.label}</span>
                </dt>
                <dd className="font-semibold text-ink">{(data.suppliersByStatus[key] ?? 0).toLocaleString('en-IN')}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-ink/45">Sample listings from the seed data are excluded.</p>
        </Card>

        <Card title="Recent activity">
          {data.activity.length === 0 ? (
            <p className="mt-4 text-sm text-ink/50">No activity yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm">
              {data.activity.map((a, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-ink/80">{a.text}</span>
                    <span className="text-xs text-ink/45">{new Date(a.at).toLocaleString(appLocale(), { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

/* ---------------- Users ---------------- */
function Users() {
  const { user: me } = useAuth()
  const [query, setQuery] = useState({ q: '', role: '', page: 1 })
  const [draft, setDraft] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const params = new URLSearchParams({ page: String(query.page), limit: '20' })
      if (query.q) params.set('q', query.q)
      if (query.role) params.set('role', query.role)
      setResult(await apiFetch(`/api/admin/users?${params}`))
    } catch (e) {
      setError(e.message)
    }
  }, [query])

  useEffect(() => {
    load()
  }, [load])

  const toggle = async (u) => {
    const action = u.isActive ? 'deactivate' : 'reactivate'
    if (u.isActive && !window.confirm(`Deactivate ${u.fullName}? They will be signed out and unable to sign in.`)) return
    setBusyId(u.id)
    setNotice('')
    try {
      const res = await apiFetch(`/api/admin/users/${u.id}/active`, { method: 'PATCH', body: JSON.stringify({ isActive: !u.isActive }) })
      setNotice(res.message)
      await load()
    } catch (e) {
      setError(`Could not ${action}: ${e.message}`)
    } finally {
      setBusyId(null)
    }
  }

  const meta = result?.meta
  return (
    <Card>
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault()
          setQuery((q) => ({ ...q, q: draft.trim(), page: 1 }))
        }}
      >
        <label className="relative flex-1">
          <span className="sr-only">Search users</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search name, email, username or Sankalp ID"
            className="w-full rounded-lg border border-ink/15 bg-navy-950/60 py-2 pl-9 pr-3 text-sm text-ink outline-none placeholder:text-ink/35 focus:border-gold-500/60"
          />
        </label>
        <select
          value={query.role}
          onChange={(e) => setQuery((q) => ({ ...q, role: e.target.value, page: 1 }))}
          aria-label="Filter by role"
          className="rounded-lg border border-ink/15 bg-navy-950/60 px-3 py-2 text-sm text-ink outline-none focus:border-gold-500/60"
        >
          <option value="">All roles</option>
          {Object.entries(ROLE_LABEL).map(([r, l]) => (
            <option key={r} value={r}>{l}</option>
          ))}
        </select>
        <button type="submit" className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400">
          Search
        </button>
      </form>

      {error && <ErrorNote>{error}</ErrorNote>}
      {notice && <p role="status" className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200">{notice}</p>}

      {!result ? (
        <Loading />
      ) : result.users.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink/50">No users match.</p>
      ) : (
        <ul className="mt-5 divide-y divide-ink/10">
          {result.users.map((u) => (
            <li key={u.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">
                  {u.fullName}
                  {!u.isActive && <span className="ml-2 rounded-full bg-red-400/10 px-2 py-0.5 text-[10px] font-medium text-red-300">Deactivated</span>}
                </p>
                <p className="truncate text-xs text-ink/50">
                  {u.email} · {roleText(u)} · joined {new Date(u.createdAt).toLocaleDateString(appLocale())}
                  {u.lastLoginAt ? ` · last sign-in ${new Date(u.lastLoginAt).toLocaleDateString(appLocale())}` : ''}
                </p>
              </div>
              {u.id !== me?.id && (
                <button
                  type="button"
                  onClick={() => toggle(u)}
                  disabled={busyId === u.id}
                  className={`inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border px-3 py-1.5 text-xs font-medium transition sm:self-auto ${
                    u.isActive ? 'border-red-400/30 text-red-300 hover:bg-red-400/10' : 'border-emerald-400/30 text-emerald-300 hover:bg-emerald-400/10'
                  } disabled:opacity-60`}
                >
                  {busyId === u.id && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {u.isActive ? 'Deactivate' : 'Reactivate'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-ink/60">
          <span>Page {meta.page} of {meta.totalPages} · {meta.total} users</span>
          <div className="flex gap-2">
            <button type="button" disabled={!meta.hasPrevPage} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))} className="rounded-lg border border-ink/15 px-3 py-1.5 disabled:opacity-40">Previous</button>
            <button type="button" disabled={!meta.hasNextPage} onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))} className="rounded-lg border border-ink/15 px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </Card>
  )
}

/* ---------------- Partner applications ---------------- */
const APP_TYPE = { supervisor: 'Supervisor', contractor: 'Contractor', supplier: 'Material supplier' }
const APP_STATUS = [
  { key: 'pending', label: 'Waiting' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
]

function Fact({ label, children }) {
  if (children == null || children === '') return null
  return (
    <div className="min-w-0">
      <dt className="text-[11px] uppercase tracking-wide text-ink/40">{label}</dt>
      <dd className="break-words text-sm text-ink/85">{children}</dd>
    </div>
  )
}

/**
 * Photos an approved partner shows to homeowners. The admin can take down
 * one that shouldn't be there; the partner gets a notification.
 */
function ModeratePhotos({ app }) {
  const [avatarUrl, setAvatarUrl] = useState(app.avatarUrl)
  const [photos, setPhotos] = useState(app.photos ?? [])
  const [asking, setAsking] = useState(null) // { key, path } waiting for "Yes"
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState(null)
  if (!avatarUrl && !photos.length) return null

  const take = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await apiFetch(asking.path, { method: 'DELETE' })
      setAvatarUrl(res.application.avatarUrl)
      setPhotos(res.application.photos ?? [])
      setAsking(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const removeBtn = (key, path, label) => (
    <button
      type="button"
      disabled={busy}
      onClick={() => setAsking({ key, path })}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-red-300 hover:bg-red-400/10 disabled:opacity-50 ${asking?.key === key ? 'bg-red-400/15' : ''}`}
      aria-label={label}
    >
      <XCircle className="h-3 w-3" aria-hidden="true" />
      Remove
    </button>
  )

  return (
    <div className="mt-4 rounded-lg border border-ink/10 bg-navy-900/40 p-3">
      <p className="text-[11px] uppercase tracking-wide text-ink/40">Photos homeowners see</p>
      <div className="mt-2 flex flex-wrap items-start gap-3">
        {avatarUrl && (
          <div className="flex flex-col items-center gap-1">
            <Avatar name={app.fullName} src={avatarUrl} size={56} />
            <span className="text-[10.5px] text-ink/45">Profile</span>
            {removeBtn('avatar', `/api/admin/users/${app.id}/avatar`, 'Remove profile photo')}
          </div>
        )}
        {photos.map((p, i) => (
          <div key={p.id} className="flex w-16 flex-col items-center gap-1">
            <button type="button" onClick={() => setViewing(i)} className="h-14 w-16 overflow-hidden rounded-md ring-1 ring-ink/10" aria-label={`Open work photo ${i + 1}`}>
              <img src={imageThumb(p.url, 128, 112)} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
            {removeBtn(p.id, `/api/admin/users/${app.id}/photos/${p.id}`, `Remove work photo ${i + 1}`)}
          </div>
        ))}
      </div>
      {asking && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-red-400/30 bg-red-400/10 px-3 py-2 text-[12.5px] text-red-200">
          <span className="min-w-0 flex-1">
            <span>{asking.key === 'avatar' ? 'Remove the profile photo?' : 'Remove this work photo?'}</span>{' '}
            <span className="text-red-200/75">The partner gets a notification that the Sankalp team took it down.</span>
          </span>
          <button
            type="button"
            onClick={take}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-500/80 px-2.5 py-1 text-[12px] font-medium text-white hover:bg-red-500 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
            Yes, remove
          </button>
          <button type="button" onClick={() => setAsking(null)} disabled={busy} className="rounded-md px-2.5 py-1 text-[12px] text-ink/70 hover:bg-ink/[0.06]">
            Keep it
          </button>
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      <AnimatePresence>
        {viewing != null && photos[viewing] && (
          <PhotoViewer photos={photos} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} owner={app.fullName} />
        )}
      </AnimatePresence>
    </div>
  )
}

function ApplicationCard({ app, onDecided }) {
  const [mode, setMode] = useState(null) // null | 'reject'
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const p = app.profile
  const b = p.business

  const decide = async (action) => {
    setBusy(true)
    setError('')
    try {
      const res = await apiFetch(`/api/admin/applications/${app.id}/${action}`, {
        method: 'POST',
        ...(action === 'reject' && { body: JSON.stringify({ reason: reason.trim() }) }),
      })
      onDecided(res.message)
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <li className="rounded-xl border border-ink/10 bg-navy-950/40 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-400">{APP_TYPE[app.type]}</p>
          <p className="mt-0.5 font-display text-lg font-semibold text-ink">{b?.name ?? app.fullName}</p>
          {b && <p className="text-sm text-ink/60">Owner: {app.fullName}</p>}
        </div>
        <div className="text-right text-xs text-ink/50">
          {app.partnerId && <p className="font-mono text-base font-semibold text-gold-400">{app.partnerId}</p>}
          <p>Applied {fullTime(app.submittedAt)}</p>
          {app.reviewedAt && <p>Decided {fullTime(app.reviewedAt)}</p>}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        <Fact label="Email">
          {app.email} {app.emailVerified && <span className="ml-1 text-xs text-emerald-300">verified</span>}
        </Fact>
        <Fact label="Phone">{app.phone}</Fact>
        <Fact label="City">{[p.city, p.state].filter(Boolean).join(', ')}</Fact>
        <Fact label="Kind of work">{p.trade}</Fact>
        <Fact label="Experience">{p.experienceYears != null ? `${p.experienceYears} years` : null}</Fact>
        <Fact label="Qualification">{p.qualification}</Fact>
        <Fact label="Company">{p.companyName}</Fact>
        {b && (
          <>
            <Fact label="Sells">{b.supplierType}</Fact>
            <Fact label="GSTIN">{b.gstNumber ?? 'Not given'}</Fact>
            <Fact label="Delivery">{b.deliveryAvailable ? `Yes${b.deliveryRadiusKm ? `, up to ${b.deliveryRadiusKm} km` : ''}` : 'No'}</Fact>
            <Fact label="Shop address">
              {[b.address, b.district, b.pincode].filter(Boolean).join(', ')}
              {b.latitude != null && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${b.latitude}&mlon=${b.longitude}#map=17/${b.latitude}/${b.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-2 inline-flex items-center gap-1 text-xs text-gold-400 hover:text-gold-300"
                >
                  <MapPin className="h-3 w-3" aria-hidden="true" /> Map
                </a>
              )}
            </Fact>
          </>
        )}
      </dl>
      {p.about && <p className="mt-3 whitespace-pre-line rounded-lg bg-navy-900/60 p-3 text-sm text-ink/75">{p.about}</p>}
      {app.status === 'approved' && <ModeratePhotos app={app} />}
      {app.status === 'rejected' && app.note && (
        <p className="mt-3 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200">Reason given: {app.note}</p>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}

      {app.status === 'pending' && (
        <div className="mt-4 border-t border-ink/10 pt-4">
          {mode === 'reject' ? (
            <div className="space-y-2">
              <label htmlFor={`reason-${app.id}`} className="text-xs text-ink/60">Reason (emailed to the applicant)</label>
              <textarea
                id={`reason-${app.id}`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="e.g. We couldn't confirm your GSTIN. Please re-apply with the correct one."
                className="w-full rounded-lg border border-ink/15 bg-navy-950/60 px-3 py-2 text-sm text-ink outline-none focus:border-gold-500/60"
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy || reason.trim().length < 5} onClick={() => decide('reject')} className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50">
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  Reject and email reason
                </button>
                <button type="button" disabled={busy} onClick={() => setMode(null)} className="rounded-lg px-3 py-1.5 text-xs text-ink/60 hover:text-ink">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={busy} onClick={() => decide('approve')} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-4 py-2 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                Approve and issue ID
              </button>
              <button type="button" disabled={busy} onClick={() => setMode('reject')} className="rounded-lg border border-red-400/30 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-400/10 disabled:opacity-60">
                Reject…
              </button>
              <span className="text-xs text-ink/45">Approving emails them a {APP_TYPE[app.type].toLowerCase()} ID to sign in with.</span>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function Applications() {
  const [status, setStatus] = useState('pending')
  const [type, setType] = useState('')
  const [apps, setApps] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setApps(null)
    setError('')
    try {
      const q = new URLSearchParams({ status, ...(type && { type }) })
      const data = await apiFetch(`/api/admin/applications?${q}`)
      setApps(data.applications)
    } catch (e) {
      setError(e.message)
      setApps([])
    }
  }, [status, type])

  useEffect(() => {
    load()
  }, [load])

  const pill = (active) =>
    `rounded-full border px-3 py-1.5 text-xs font-medium transition ${active ? 'border-gold-500/60 bg-gold-500/15 text-gold-300' : 'border-ink/15 text-ink/60 hover:text-ink'}`

  return (
    <Card>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Application status">
          {APP_STATUS.map((s) => (
            <button key={s.key} role="tab" aria-selected={status === s.key} onClick={() => setStatus(s.key)} className={pill(status === s.key)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Type">
          {[['', 'All types'], ...Object.entries(APP_TYPE)].map(([k, l]) => (
            <button key={k || 'all'} onClick={() => setType(k)} className={pill(type === k)}>{l}</button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-ink/45">
        Applications show up here after the applicant verifies their email. Approving issues their ID (SV-, CT- or MS-) and emails it; rejecting emails your reason.
      </p>

      {error && <ErrorNote>{error}</ErrorNote>}
      {notice && <p role="status" className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200">{notice}</p>}

      {!apps ? (
        <Loading />
      ) : apps.length === 0 ? (
        <div className="py-12 text-center">
          <ClipboardCheck className="mx-auto h-8 w-8 text-ink/25" aria-hidden="true" />
          <p className="mt-2 text-sm text-ink/50">{status === 'pending' ? 'No applications waiting.' : `No ${status} applications.`}</p>
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {apps.map((a) => (
            <ApplicationCard
              key={a.id}
              app={a}
              onDecided={(message) => {
                setNotice(message)
                load()
              }}
            />
          ))}
        </ul>
      )}
    </Card>
  )
}

/* ---------------- Supplier approvals ---------------- */
function Suppliers() {
  const [status, setStatus] = useState('verified')
  const [suppliers, setSuppliers] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setError('')
    setSuppliers(null)
    try {
      const data = await apiFetch(`/api/suppliers/admin/pending?status=${status}`)
      setSuppliers(data.suppliers)
    } catch (e) {
      setError(e.message)
      setSuppliers([])
    }
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  const act = async (s, action) => {
    let notes
    if (action === 'rejected' || action === 'disable') {
      notes = window.prompt(action === 'disable' ? 'Reason for disabling (optional)' : 'Reason for rejecting (optional)')
      if (notes === null) return
    }
    setBusyId(s.id)
    setNotice('')
    try {
      const res =
        action === 'disable'
          ? await apiFetch(`/api/suppliers/${s.id}/disable`, { method: 'PATCH', body: JSON.stringify({ notes }) })
          : await apiFetch(`/api/suppliers/${s.id}/verify`, { method: 'PATCH', body: JSON.stringify({ status: action, notes }) })
      setNotice(res.message)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Supplier status">
        {Object.entries(STATUS).map(([key, s]) => (
          <button
            key={key}
            role="tab"
            aria-selected={status === key}
            onClick={() => setStatus(key)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              status === key ? 'border-gold-500/60 bg-gold-500/15 text-gold-300' : 'border-ink/15 text-ink/60 hover:text-ink'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      {notice && <p role="status" className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200">{notice}</p>}

      {!suppliers ? (
        <Loading />
      ) : suppliers.length === 0 ? (
        <div className="py-12 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-ink/25" aria-hidden="true" />
          <p className="mt-2 text-sm text-ink/50">No {STATUS[status].label.toLowerCase()} suppliers.</p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {suppliers.map((s) => (
            <li key={s.id} className="rounded-xl border border-ink/10 bg-navy-950/40 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{s.businessName}</p>
                  <p className="mt-0.5 text-xs text-ink/55">
                    {[s.supplierType, [s.city, s.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ') || 'No category or location given'}
                  </p>
                  <p className="mt-1 text-xs text-ink/55">
                    {[s.ownerName, s.phone, s.email, s.gstNumber && `GSTIN ${s.gstNumber}`].filter(Boolean).join(' · ')}
                  </p>
                  <p className="mt-1 text-[11px] text-ink/40">Registered {new Date(s.createdAt).toLocaleDateString(appLocale())}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {status !== 'verified' && (
                    <button type="button" disabled={busyId === s.id} onClick={() => act(s, 'verified')} className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-60">
                      Verify
                    </button>
                  )}
                  {status === 'pending' && (
                    <button type="button" disabled={busyId === s.id} onClick={() => act(s, 'rejected')} className="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-400/10 disabled:opacity-60">
                      Reject
                    </button>
                  )}
                  {status !== 'disabled' && (
                    <button type="button" disabled={busyId === s.id} onClick={() => act(s, 'disable')} className="rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink/60 hover:text-ink disabled:opacity-60">
                      Disable
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/* ---------------- Budget categories ---------------- */
function Categories() {
  const [categories, setCategories] = useState(null)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/budget-categories?all=true')
      setCategories(data.categories)
    } catch (e) {
      setError(e.message)
      setCategories([])
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const run = async (fn) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const move = (index, dir) =>
    run(async () => {
      const ids = categories.map((c) => c.id)
      const [moved] = ids.splice(index, 1)
      ids.splice(index + dir, 0, moved)
      await apiFetch('/api/budget-categories/reorder', { method: 'PATCH', body: JSON.stringify({ orderedIds: ids }) })
    })

  return (
    <Card>
      <p className="text-sm text-ink/60">
        These categories appear in every project's budget planner and expense form. Disabling one hides it from new entries but keeps any money already recorded against it.
      </p>
      <form
        className="mt-4 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          run(async () => {
            await apiFetch('/api/budget-categories', { method: 'POST', body: JSON.stringify({ name: name.trim() }) })
            setName('')
          })
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="New category name, e.g. Interiors"
          aria-label="New category name"
          className="flex-1 rounded-lg border border-ink/15 bg-navy-950/60 px-3 py-2 text-sm text-ink outline-none placeholder:text-ink/35 focus:border-gold-500/60"
        />
        <button type="submit" disabled={busy || !name.trim()} className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-60">
          Add category
        </button>
      </form>
      {error && <ErrorNote>{error}</ErrorNote>}

      {!categories ? (
        <Loading />
      ) : (
        <ul className="mt-5 divide-y divide-ink/10">
          {categories.map((c, i) => (
            <li key={c.id} className="flex items-center gap-3 py-2.5">
              <span className={`flex-1 text-sm ${c.isActive ? 'text-ink' : 'text-ink/40 line-through'}`}>{c.name}</span>
              <button type="button" aria-label={`Move ${c.name} up`} disabled={busy || i === 0} onClick={() => move(i, -1)} className="rounded border border-ink/15 px-2 py-1 text-xs text-ink/60 disabled:opacity-30">↑</button>
              <button type="button" aria-label={`Move ${c.name} down`} disabled={busy || i === categories.length - 1} onClick={() => move(i, 1)} className="rounded border border-ink/15 px-2 py-1 text-xs text-ink/60 disabled:opacity-30">↓</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => apiFetch(`/api/budget-categories/${c.id}/active`, { method: 'PATCH', body: JSON.stringify({ isActive: !c.isActive }) }))}
                className="w-20 rounded-lg border border-ink/15 px-2 py-1 text-xs text-ink/70 hover:text-ink disabled:opacity-60"
              >
                {c.isActive ? 'Disable' : 'Enable'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

const SECTIONS = {
  dashboard: { title: 'Admin Dashboard', subtitle: 'Sign-ups and sign-ins across Sankalp.', Component: Dashboard },
  platform: { title: 'Platform Activity', subtitle: 'Projects, orders, suppliers and recent activity.', Component: Overview },
  users: { title: 'Users', subtitle: 'Search accounts and control access.', Component: Users },
  applications: { title: 'Applications', subtitle: 'Supervisors, contractors and material suppliers waiting for approval.', Component: Applications },
  suppliers: { title: 'Supplier Listings', subtitle: 'Approved suppliers appear in customer search. Disable a listing to hide it.', Component: Suppliers },
  categories: { title: 'Budget Categories', subtitle: 'The shared list used by budgets and expenses.', Component: Categories },
}

export default function AdminPage({ section = 'dashboard' }) {
  const { title, subtitle, Component } = SECTIONS[section] ?? SECTIONS.dashboard
  return (
    <DashboardShell sidebarProps={{ navItems: adminNavItems }}>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader onMenuClick={onMenuClick} title={title} subtitle={subtitle} />
          <div className="mt-7">
            <Component />
          </div>
        </>
      )}
    </DashboardShell>
  )
}
