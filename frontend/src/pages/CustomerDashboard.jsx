import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { apiFetch } from '../utils/api.js'
import { toDateKey } from '../utils/date.js'
import { getSelectedProjectId, setSelectedProjectId } from '../utils/selectedProject.js'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Meter,
  cx,
  formatDay,
  formatINR,
  formatINRShort,
  relativeTime,
} from '../components/app/ui.jsx'
import {
  ArrowRightIcon,
  BudgetIcon,
  CalendarIcon,
  CompareIcon,
  ContractorsIcon,
  MaterialIcon,
  ProgressIcon,
  ProjectsIcon,
  TaskTrackerIcon,
} from '../components/dashboard/icons.jsx'
import { HammerIcon } from '../components/contractors/contractorIcons.jsx'
import { appLocale } from '../i18n/locale.js'

const STATUS = {
  planning: ['Planning', 'steel'],
  not_started: ['Not started', 'neutral'],
  active: ['Active', 'moss'],
  in_progress: ['In progress', 'brass'],
  on_hold: ['On hold', 'ochre'],
  completed: ['Completed', 'moss'],
}
const EVENT_TONE = { site_visit: 'steel', delivery: 'ochre', milestone: 'brass', other: 'neutral' }
const EVENT_LABEL = { site_visit: 'Site visit', delivery: 'Delivery', milestone: 'Milestone', other: 'Reminder' }
const PRIORITY = { high: ['High', 'brick'], medium: ['Medium', 'ochre'], low: ['Low', 'neutral'] }
const TASK_STATUS = { pending: ['Pending', 'neutral'], in_progress: ['In progress', 'steel'], completed: ['Done', 'moss'] }

const dayMs = 86400000
const parseDay = (k) => (k ? new Date(`${k}T00:00:00`).getTime() : NaN)
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v))

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/* ------------------------------------------------------------------ */
/* Build schedule: the project's stages laid out on its real dates.    */
/* ------------------------------------------------------------------ */
function StageStrip({ milestones, start, end }) {
  const t0 = parseDay(start)
  const t1 = parseDay(end)
  const span = t1 - t0
  if (!milestones?.length || !(span > 0)) return null
  const now = Date.now()
  const todayPct = clamp(((now - t0) / span) * 100)
  const showToday = now >= t0 && now <= t1

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div className="relative min-w-[640px] pt-5">
        {showToday && (
          <div className="pointer-events-none absolute bottom-[42px] top-0 z-10" style={{ left: `${todayPct}%` }}>
            <span className="absolute -top-0.5 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-navy-950">
              Today
            </span>
            <span className="absolute bottom-0 top-3.5 w-px -translate-x-1/2 bg-ink/70" />
          </div>
        )}
        <div className="flex">
          {milestones.map((m, i) => {
            const s = parseDay(m.startDate)
            const e = parseDay(m.endDate)
            const width = clamp(((e - s) / span) * 100)
            const elapsed = m.status === 'in_progress' ? clamp(((now - s) / (e - s)) * 100) : 0
            return (
              <div key={m.key} style={{ width: `${width}%` }} className={cx('min-w-0', i && 'pl-1')}>
                <div
                  className={cx(
                    'relative h-3 overflow-hidden rounded-[3px]',
                    m.status === 'completed' && 'bg-emerald-500',
                    m.status === 'in_progress' && 'bg-gold-500/25',
                    m.status === 'pending' && 'app-hatch bg-ink/[0.05]',
                  )}
                >
                  {m.status === 'in_progress' && <div className="h-full bg-gold-500" style={{ width: `${elapsed}%` }} />}
                </div>
                <p className={cx('mt-2.5 truncate text-[12.5px] font-medium', m.status === 'pending' ? 'text-ink/55' : 'text-ink')}>
                  {m.label}
                </p>
                <p className="tnum truncate text-[11px] text-ink/45">
                  {formatDay(m.startDate)} – {formatDay(m.endDate)}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, to, children }) {
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[12.5px] font-medium text-ink/55">
          <Icon className="h-4 w-4 text-ink/40" />
          {label}
        </p>
        {to && (
          <Link to={to} aria-label={`Open ${label}`} className="rounded p-0.5 text-ink/35 transition-colors hover:text-ink">
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        )}
      </div>
      <div className="mt-3 flex-1">{children}</div>
    </Card>
  )
}

const SHORTCUTS = [
  { to: '/dashboard/materials', label: 'Material details', hint: 'Suppliers, stock and orders', icon: MaterialIcon },
  { to: '/dashboard/cost-comparison', label: 'Cost comparison', hint: 'Compare prices across shops', icon: CompareIcon },
  { to: '/dashboard/contractors', label: 'Contractor directory', hint: 'Trades and specialists', icon: HammerIcon },
  { to: '/dashboard/professionals', label: 'Professionals', hint: 'Admin-approved partners', icon: ContractorsIcon },
]

function CustomerDashboard() {
  const { user } = useAuth()
  const [state, setState] = useState({ loading: true })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { projects = [] } = await apiFetch('/api/projects')
        const saved = getSelectedProjectId()
        const project = projects.find((p) => p.id === saved) || projects[0] || null
        if (!project) {
          if (!cancelled) setState({ loading: false, projects })
          return
        }
        setSelectedProjectId(project.id)
        const now = new Date()
        const next = new Date(now.getFullYear(), now.getMonth() + 1, 1)
        const [budget, progress, tasks, evNow, evNext] = await Promise.allSettled([
          apiFetch(`/api/projects/${project.id}/budget`),
          apiFetch(`/api/projects/${project.id}/progress`),
          apiFetch('/api/tasks'),
          apiFetch(`/api/calendar/events?year=${now.getFullYear()}&month=${now.getMonth() + 1}`),
          apiFetch(`/api/calendar/events?year=${next.getFullYear()}&month=${next.getMonth() + 1}`),
        ])
        const val = (r) => (r.status === 'fulfilled' ? r.value : null)
        if (cancelled) return
        setState({
          loading: false,
          projects,
          project,
          budget: val(budget),
          progress: val(progress),
          tasks: (val(tasks)?.tasks || []).filter((t) => !t.projectId || t.projectId === project.id),
          events: [...(val(evNow)?.events || []), ...(val(evNext)?.events || [])],
        })
      } catch (err) {
        if (!cancelled) setState({ loading: false, error: err.message })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const { loading, error, project, budget, progress, tasks = [], events = [], projects = [] } = state
  const firstName = user?.fullName?.split(' ')[0]
  const today = toDateKey(new Date())

  const week = useMemo(() => {
    const to = toDateKey(new Date(Date.now() + 7 * dayMs))
    return events.filter((e) => e.date >= today && e.date <= to).sort((a, b) => a.date.localeCompare(b.date))
  }, [events, today])

  const openTasks = tasks.filter((t) => t.status !== 'completed')
  const attention = [...openTasks]
    .sort((a, b) => ['high', 'medium', 'low'].indexOf(a.priority) - ['high', 'medium', 'low'].indexOf(b.priority))
    .slice(0, 5)
  const updates = progress?.updates || []
  const latest = updates[0]
  const daysLeft = project?.expectedCompletion ? Math.ceil((parseDay(project.expectedCompletion) - Date.now()) / dayMs) : null
  const spentPct = budget?.totalBudget ? (budget.totalSpent / budget.totalBudget) * 100 : 0
  const [statusLabel, statusTone] = STATUS[project?.status] || ['Active', 'moss']

  const subtitle = new Date().toLocaleDateString(appLocale(), { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <DashboardShell>
      <DashboardHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        subtitle={project ? `${subtitle} · ${project.name}` : subtitle}
        actions={
          project && (
            <>
              <Button to="/dashboard/budget" variant="secondary">
                <BudgetIcon className="h-4 w-4 text-ink/55" />
                Add expense
              </Button>
              <Button to="/dashboard/progress" variant="primary">
                <ProgressIcon className="h-4 w-4" />
                Post site update
              </Button>
            </>
          )
        }
      />

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner className="h-6 w-6 text-ink/40" />
        </div>
      ) : error ? (
        <Card>
          <EmptyState title="Couldn't load your dashboard">{error}</EmptyState>
        </Card>
      ) : !project ? (
        <Card className="overflow-hidden">
          <div className="app-hatch border-b border-[var(--app-line)] px-6 py-10 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-400">Step 1 of your build</p>
            <h2 className="mt-2 max-w-lg text-xl font-semibold tracking-tight text-ink">Create a project for your home</h2>
            <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-ink/60">
              Add the plot location, budget and dates. Your tasks, expenses, site updates and team all hang off the project.
            </p>
            <Button to="/dashboard/projects" variant="primary" className="mt-5">
              <ProjectsIcon className="h-4 w-4" />
              Create project
            </Button>
          </div>
          <div className="grid gap-px bg-[var(--app-line)] sm:grid-cols-2 lg:grid-cols-4">
            {SHORTCUTS.map(({ to, label, hint, icon: Icon }) => (
              <Link key={to} to={to} className="group flex items-start gap-3 bg-navy-900 p-4 transition-colors hover:bg-navy-800">
                <Icon className="mt-0.5 h-[18px] w-[18px] text-ink/45 group-hover:text-gold-400" />
                <span>
                  <span className="block text-[13.5px] font-medium text-ink">{label}</span>
                  <span className="block text-xs text-ink/50">{hint}</span>
                </span>
              </Link>
            ))}
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Project + schedule */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/dashboard/projects/${project.id}`} className="truncate text-lg font-semibold tracking-tight text-ink hover:underline">
                    {project.name}
                  </Link>
                  <Badge tone={statusTone}>{statusLabel}</Badge>
                  {projects.length > 1 && (
                    <Link to="/dashboard/projects" className="text-xs font-medium text-ink/50 hover:text-ink">
                      {projects.length} projects
                    </Link>
                  )}
                </div>
                <p className="mt-1 text-[13px] text-ink/55">
                  {[project.projectType, project.address || project.location].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-end gap-8">
                <div>
                  <p className="text-xs font-medium text-ink/50">Built so far</p>
                  <p className="tnum text-[28px] font-semibold leading-none tracking-tight text-ink">
                    {project.progressPercent ?? 0}
                    <span className="text-lg text-ink/45">%</span>
                  </p>
                </div>
                {daysLeft != null && (
                  <div>
                    <p className="text-xs font-medium text-ink/50">Handover</p>
                    <p className="tnum text-[15px] font-semibold text-ink">{formatDay(project.expectedCompletion, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    <p className="text-xs text-ink/50">{daysLeft >= 0 ? `${daysLeft} days to go` : `${-daysLeft} days late`}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-5 border-t border-[var(--app-line)] pt-1">
              <StageStrip milestones={progress?.milestones} start={project.startDate} end={project.expectedCompletion} />
              {!progress?.milestones?.length && (
                <p className="pt-4 text-[13px] text-ink/50">Add a start date and handover date to the project to see its build schedule.</p>
              )}
            </div>
          </Card>

          {/* Key figures */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={BudgetIcon} label="Budget used" to="/dashboard/budget">
              {budget?.totalBudget ? (
                <>
                  <p className="tnum text-xl font-semibold tracking-tight text-ink">
                    {formatINRShort(budget.totalSpent)}
                    <span className="text-sm font-normal text-ink/45"> of {formatINRShort(budget.totalBudget)}</span>
                  </p>
                  <Meter value={spentPct} tone={spentPct > 90 ? 'brick' : 'brass'} className="mt-3" label="Budget used" />
                  <p className="mt-2 text-xs text-ink/50">
                    {Math.round(spentPct)}% spent
                    {budget.totalPending > 0 && ` · ${formatINRShort(budget.totalPending)} payments pending`}
                  </p>
                </>
              ) : (
                <p className="text-[13px] text-ink/55">No budget set yet.</p>
              )}
            </StatCard>

            <StatCard icon={TaskTrackerIcon} label="Open tasks" to="/dashboard/tasks">
              <p className="tnum text-xl font-semibold tracking-tight text-ink">{openTasks.length}</p>
              <p className="mt-1 text-xs text-ink/50">
                {tasks.filter((t) => t.status === 'in_progress').length} in progress ·{' '}
                {openTasks.filter((t) => t.priority === 'high').length} high priority
              </p>
              <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
                {['completed', 'in_progress'].map((s) => (
                  <div
                    key={s}
                    className={s === 'completed' ? 'bg-emerald-500' : 'bg-blue-500'}
                    style={{ width: `${tasks.length ? (tasks.filter((t) => t.status === s).length / tasks.length) * 100 : 0}%` }}
                  />
                ))}
              </div>
            </StatCard>

            <StatCard icon={ProgressIcon} label="Last site update" to="/dashboard/progress">
              {latest ? (
                <>
                  <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-ink">{latest.title}</p>
                  <p className="mt-1.5 text-xs text-ink/50">
                    {latest.progressPercent != null && `${latest.progressPercent}% · `}
                    {latest.authorName?.split(' ')[0]} · {relativeTime(latest.createdAt)}
                  </p>
                </>
              ) : (
                <p className="text-[13px] text-ink/55">No updates posted yet.</p>
              )}
            </StatCard>

            <StatCard icon={CalendarIcon} label="Next on site" to="/dashboard/calendar">
              {week[0] ? (
                <>
                  <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-ink">{week[0].title}</p>
                  <p className="mt-1.5 text-xs text-ink/50">
                    {week[0].date === today ? 'Today' : formatDay(week[0].date, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
                    {EVENT_LABEL[week[0].type]}
                  </p>
                </>
              ) : (
                <p className="text-[13px] text-ink/55">Nothing planned this week.</p>
              )}
            </StatCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            {/* Budget by stage */}
            <Card className="xl:col-span-2">
              <CardHeader
                title="Budget by stage"
                hint={budget ? `${budget.totalExpenseCount} expenses recorded` : undefined}
                action={
                  <Link to="/dashboard/budget" className="text-[13px] font-medium text-gold-400 hover:underline">
                    Open ledger
                  </Link>
                }
              />
              {budget?.categories?.length ? (
                <div className="divide-y divide-[var(--app-line)]">
                  {budget.categories.map((c) => {
                    const pct = c.budgetedAmount ? (c.spentAmount / c.budgetedAmount) * 100 : 0
                    return (
                      <div key={c.category} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 sm:grid-cols-[150px_1fr_190px] sm:px-5">
                        <p className="text-[13.5px] font-medium text-ink">{c.category}</p>
                        <p className="tnum text-right text-[13px] text-ink/60 sm:order-last">
                          <span className="font-medium text-ink">{formatINR(c.spentAmount)}</span> / {formatINRShort(c.budgetedAmount)}
                        </p>
                        <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
                          <Meter value={pct} tone={pct > 100 ? 'brick' : pct > 85 ? 'ochre' : 'brass'} label={`${c.category} budget used`} />
                          <span className="tnum w-9 shrink-0 text-right text-xs text-ink/50">{Math.round(pct)}%</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <EmptyState icon={BudgetIcon} title="No budget yet" action={<Button to="/dashboard/budget" size="sm">Plan the budget</Button>}>
                  Split your total budget across stages to track spending against it.
                </EmptyState>
              )}
            </Card>

            {/* This week */}
            <Card>
              <CardHeader
                title="This week"
                action={
                  <Link to="/dashboard/calendar" className="text-[13px] font-medium text-gold-400 hover:underline">
                    Calendar
                  </Link>
                }
              />
              {week.length ? (
                <ul className="divide-y divide-[var(--app-line)]">
                  {week.slice(0, 6).map((e) => (
                    <li key={e.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                      <span className="w-10 shrink-0 text-center">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink/45">
                          {e.date === today ? 'Today' : formatDay(e.date, { weekday: 'short' })}
                        </span>
                        <span className="tnum block text-[17px] font-semibold leading-tight text-ink">{Number(e.date.slice(8))}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">{e.title}</span>
                        <Badge tone={EVENT_TONE[e.type]} className="mt-1">{EVENT_LABEL[e.type]}</Badge>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={CalendarIcon} title="A quiet week">
                  Site visits, deliveries and milestones you add to the calendar show up here.
                </EmptyState>
              )}
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            {/* Site diary */}
            <Card className="xl:col-span-2">
              <CardHeader
                title="Site diary"
                hint="Latest updates from the site"
                action={
                  <Link to="/dashboard/progress" className="text-[13px] font-medium text-gold-400 hover:underline">
                    All updates
                  </Link>
                }
              />
              {updates.length ? (
                <ol className="px-4 py-2 sm:px-5">
                  {updates.slice(0, 4).map((u, i) => (
                    <li key={u.id} className="relative flex gap-4 py-3">
                      {i < Math.min(updates.length, 4) - 1 && (
                        <span aria-hidden="true" className="absolute left-[5px] top-6 -bottom-3 w-px bg-[var(--app-line-strong)]" />
                      )}
                      <span aria-hidden="true" className={cx('mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2', i === 0 ? 'border-gold-500 bg-gold-500/30' : 'border-ink/25 bg-navy-900')} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <p className="text-[13.5px] font-medium text-ink">{u.title}</p>
                          <p className="text-xs text-ink/45">{relativeTime(u.createdAt)}</p>
                        </div>
                        {u.description && <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-ink/60">{u.description}</p>}
                        <p className="mt-1 text-xs text-ink/45">
                          {u.authorName}
                          {u.progressPercent != null && <> · <span className="tnum">{u.progressPercent}% complete</span></>}
                          {u.location && <> · {u.location}</>}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState icon={ProgressIcon} title="No site updates yet" action={<Button to="/dashboard/progress" size="sm">Post the first update</Button>}>
                  Post what happened on site with photos and a progress figure.
                </EmptyState>
              )}
            </Card>

            {/* Needs attention */}
            <Card>
              <CardHeader
                title="Needs attention"
                action={
                  <Link to="/dashboard/tasks" className="text-[13px] font-medium text-gold-400 hover:underline">
                    Tasks
                  </Link>
                }
              />
              {attention.length ? (
                <ul className="divide-y divide-[var(--app-line)]">
                  {attention.map((t) => {
                    const [pl, pt] = PRIORITY[t.priority] || PRIORITY.medium
                    const [sl, st] = TASK_STATUS[t.status] || TASK_STATUS.pending
                    return (
                      <li key={t.id} className="px-4 py-2.5 sm:px-5">
                        <p className="truncate text-[13px] font-medium text-ink">{t.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] text-ink/40">{t.displayId}</span>
                          <Badge tone={st}>{sl}</Badge>
                          <Badge tone={pt} dot={false}>{pl}</Badge>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <EmptyState icon={TaskTrackerIcon} title="Nothing open">
                  New tasks for your team will appear here.
                </EmptyState>
              )}
            </Card>
          </div>

          {/* Shortcuts */}
          <div className="grid gap-px overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-line)] sm:grid-cols-2 xl:grid-cols-4">
            {SHORTCUTS.map(({ to, label, hint, icon: Icon }) => (
              <Link key={to} to={to} className="group flex items-center gap-3 bg-navy-900 px-4 py-3.5 transition-colors hover:bg-navy-800">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--app-line)] bg-navy-950 text-ink/55 group-hover:text-gold-400">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-ink">{label}</span>
                  <span className="block truncate text-xs text-ink/50">{hint}</span>
                </span>
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-ink/30 transition-transform group-hover:translate-x-0.5 group-hover:text-ink/60" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  )
}

export default CustomerDashboard
