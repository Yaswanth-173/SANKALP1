import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, CircleSlash, Clock, Loader2, Search, ShieldCheck, XCircle } from 'lucide-react'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { DashboardIcon, SettingsIcon, UserIcon, MaterialIcon, BudgetIcon } from '../components/dashboard/icons.jsx'
import { apiFetch } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'

export const adminNavItems = [
  { to: '/admin', label: 'Overview', icon: DashboardIcon, end: true },
  { to: '/admin/users', label: 'Users', icon: UserIcon },
  { to: '/admin/suppliers', label: 'Supplier approvals', icon: MaterialIcon },
  { to: '/admin/categories', label: 'Budget categories', icon: BudgetIcon },
  { to: '/dashboard/settings', label: 'Settings', icon: SettingsIcon },
]

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })
const ROLE_LABEL = { customer: 'Homeowners', supervisor: 'Supervisors', contractor: 'Contractors', admin: 'Admins' }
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

function StatTile({ label, value }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-navy-900/50 p-4 sm:p-5">
      <p className="text-xs text-ink/55">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl" title={value.toLocaleString('en-IN')}>
        {compact.format(value)}
      </p>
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

/* ---------------- Overview ---------------- */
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
                    <span className="text-xs text-ink/45">{new Date(a.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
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
            placeholder="Search name, email or username"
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
                  {u.email} · {ROLE_LABEL[u.role]?.replace(/s$/, '') ?? u.role} · joined {new Date(u.createdAt).toLocaleDateString('en-IN')}
                  {u.lastLoginAt ? ` · last sign-in ${new Date(u.lastLoginAt).toLocaleDateString('en-IN')}` : ''}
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

/* ---------------- Supplier approvals ---------------- */
function Suppliers() {
  const [status, setStatus] = useState('pending')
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
                  <p className="mt-1 text-[11px] text-ink/40">Registered {new Date(s.createdAt).toLocaleDateString('en-IN')}</p>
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
  overview: { title: 'Admin Console', subtitle: 'Live platform totals and recent activity.', Component: Overview },
  users: { title: 'Users', subtitle: 'Search accounts and control access.', Component: Users },
  suppliers: { title: 'Supplier Approvals', subtitle: 'Only verified suppliers appear in customer search.', Component: Suppliers },
  categories: { title: 'Budget Categories', subtitle: 'The shared list used by budgets and expenses.', Component: Categories },
}

export default function AdminPage({ section = 'overview' }) {
  const { title, subtitle, Component } = SECTIONS[section] ?? SECTIONS.overview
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
