import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import AnimatedIcon from '../components/dashboard/AnimatedIcon.jsx'
import HomeHero from '../components/home/HomeHero.jsx'
import BuildJourney from '../components/home/BuildJourney.jsx'
import { stageStates } from '../components/home/HouseProgress.jsx'
import { CountUp, Reveal, RevealItem, RevealList, Shimmer } from '../components/home/homeFx.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { apiFetch } from '../utils/api.js'
import { toDateKey } from '../utils/date.js'
import { getSelectedProjectId, setSelectedProjectId } from '../utils/selectedProject.js'
import { Badge, Card, EmptyState, cx, formatDay, formatINR, formatINRShort, relativeTime } from '../components/app/ui.jsx'
import { ArrowRightIcon } from '../components/dashboard/icons.jsx'
import { appLocale } from '../i18n/locale.js'
import GettingStarted from '../components/home/GettingStarted.jsx'

const STATUS = {
  planning: ['Planning', 'steel'],
  not_started: ['Not started', 'neutral'],
  active: ['Active', 'moss'],
  in_progress: ['In progress', 'brass'],
  on_hold: ['On hold', 'ochre'],
  completed: ['Completed', 'moss'],
}
const EVENT = {
  site_visit: { label: 'Site visit', icon: 'hardhat', tone: 'tone-sky' },
  delivery: { label: 'Delivery', icon: 'truck', tone: 'tone-ember' },
  milestone: { label: 'Milestone', icon: 'flag', tone: 'tone-gold' },
  other: { label: 'Reminder', icon: 'bell', tone: 'tone-violet' },
}
const PRIORITY = { high: ['High', 'brick'], medium: ['Medium', 'ochre'], low: ['Low', 'neutral'] }
const TASK_STATUS = { pending: ['Pending', 'neutral'], in_progress: ['In progress', 'steel'], completed: ['Done', 'moss'] }

const EXPLORE = [
  { to: '/dashboard/materials', label: 'Material details', hint: 'Suppliers, stock and orders', icon: 'materials', tone: 'tone-gold' },
  { to: '/dashboard/cost-comparison', label: 'Cost comparison', hint: 'Compare prices across shops', icon: 'compare', tone: 'tone-ember' },
  { to: '/dashboard/contractors', label: 'Contractor directory', hint: 'Trades and specialists', icon: 'hammer', tone: 'tone-violet' },
  { to: '/dashboard/professionals', label: 'Professionals', hint: 'Admin-approved partners', icon: 'people', tone: 'tone-sky' },
]

const dayMs = 86400000
const parseDay = (k) => (k ? new Date(`${k}T00:00:00`).getTime() : NaN)
const EASE = [0.16, 1, 0.3, 1]

/** Lets a card's glow follow the pointer (read by .home-tile::before). */
function useGlow() {
  const ref = useRef(null)
  const onPointerMove = (e) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--gx', `${e.clientX - r.left}px`)
    el.style.setProperty('--gy', `${e.clientY - r.top}px`)
  }
  return { ref, onPointerMove }
}

/** A bar that fills from the left the first time it is seen. */
function GrowBar({ pct, tone = 'tone-gold', className = '', delay = 0.3, label }) {
  const value = Math.max(0, Math.min(100, Number(pct) || 0))
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cx('h-2 w-full overflow-hidden rounded-full bg-ink/[0.08]', className)}
    >
      <motion.div
        className={cx('home-bar home-bar-shine h-full rounded-full', tone)}
        initial={{ width: '0%' }}
        whileInView={{ width: `${value}%` }}
        viewport={{ once: true }}
        transition={{ duration: 1.3, delay, ease: EASE }}
      />
    </div>
  )
}

/** One of the four "at a glance" cards: the whole card opens its page. */
function GlanceTile({ to, tone, icon, label, offset = 0, delay = 0, children }) {
  const glow = useGlow()
  return (
    <Reveal delay={delay} className="h-full">
      <Link
        to={to}
        {...glow}
        className={cx('app-card home-tile ai-host group flex h-full flex-col p-4 sm:p-5', tone)}
        style={{ '--ai-offset': `${offset}s` }}
      >
        <div className="flex items-center justify-between">
          <span className="home-bubble flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
            <AnimatedIcon name={icon} loop className="h-5 w-5" />
          </span>
          <ArrowRightIcon className="h-4 w-4 text-ink/30 transition-all duration-300 group-hover:translate-x-1 group-hover:text-[var(--tone)]" />
        </div>
        <p className="mt-4 text-[12.5px] font-medium text-ink/55">{label}</p>
        <div className="mt-1 flex-1">{children}</div>
      </Link>
    </Reveal>
  )
}

/** Card heading with its own moving icon and a link to the full page. */
function SectionHead({ icon, tone, title, hint, to, action }) {
  return (
    <div className={cx('flex items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-3.5 sm:px-5', tone)}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="home-bubble flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
          <AnimatedIcon name={icon} className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-[14px] font-semibold text-ink">{title}</h2>
          {hint && <p className="mt-0.5 truncate text-xs text-ink/50">{hint}</p>}
        </div>
      </div>
      {to && (
        <Link to={to} className="group/link flex shrink-0 items-center gap-1 text-[13px] font-medium text-gold-400 hover:text-gold-300">
          {action}
          <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover/link:translate-x-0.5" />
        </Link>
      )}
    </div>
  )
}

/** A dashboard card that plays its heading icon while the pointer is over it. */
function Panel({ className = '', delay = 0, children }) {
  return (
    <Reveal delay={delay} className={cx('min-w-0', className)}>
      <Card className="ai-host h-full overflow-hidden">{children}</Card>
    </Reveal>
  )
}

function Loading() {
  return (
    <div className="space-y-5 pt-6" aria-busy="true">
      <Shimmer className="h-[340px] rounded-[22px]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Shimmer key={i} className="h-[150px]" />
        ))}
      </div>
      <Shimmer className="h-[220px]" />
    </div>
  )
}

function Explore({ delay = 0 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {EXPLORE.map(({ to, label, hint, icon, tone }, i) => (
        <ExploreTile key={to} to={to} label={label} hint={hint} icon={icon} tone={tone} delay={delay + i * 0.07} />
      ))}
    </div>
  )
}

function ExploreTile({ to, label, hint, icon, tone, delay }) {
  const glow = useGlow()
  return (
    <Reveal delay={delay}>
      <Link to={to} {...glow} className={cx('app-card home-tile ai-host group flex items-center gap-3.5 px-4 py-4', tone)}>
        <span className="home-bubble flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110">
          <AnimatedIcon name={icon} className="h-[22px] w-[22px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold leading-snug text-ink">{label}</span>
          <span className="mt-0.5 block text-xs leading-snug text-ink/55">{hint}</span>
        </span>
        <ArrowRightIcon className="h-4 w-4 shrink-0 text-ink/30 transition-all duration-300 group-hover:translate-x-1 group-hover:text-[var(--tone)]" />
      </Link>
    </Reveal>
  )
}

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
        const [budget, progress, tasks, evNow, evNext, detail] = await Promise.allSettled([
          apiFetch(`/api/projects/${project.id}/budget`),
          apiFetch(`/api/projects/${project.id}/progress`),
          apiFetch('/api/tasks'),
          apiFetch(`/api/calendar/events?year=${now.getFullYear()}&month=${now.getMonth() + 1}`),
          apiFetch(`/api/calendar/events?year=${next.getFullYear()}&month=${next.getMonth() + 1}`),
          apiFetch(`/api/projects/${project.id}`),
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
          members: val(detail)?.project?.members || [],
        })
      } catch (err) {
        if (!cancelled) setState({ loading: false, error: err.message })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const { loading, error, project, budget, progress, tasks = [], events = [], projects = [], members = [] } = state
  const firstName = user?.fullName?.split(' ')[0]
  const today = toDateKey(new Date())

  const week = useMemo(() => {
    const to = toDateKey(new Date(Date.now() + 7 * dayMs))
    return events.filter((e) => e.date >= today && e.date <= to).sort((a, b) => a.date.localeCompare(b.date))
  }, [events, today])

  const stages = useMemo(() => stageStates(project ? project.progressPercent ?? 0 : null, progress?.milestones), [project, progress])

  const openTasks = tasks.filter((t) => t.status !== 'completed')
  const attention = [...openTasks]
    .sort((a, b) => ['high', 'medium', 'low'].indexOf(a.priority) - ['high', 'medium', 'low'].indexOf(b.priority))
    .slice(0, 5)
  const updates = progress?.updates || []
  const latest = updates[0]
  const daysLeft = project?.expectedCompletion ? Math.ceil((parseDay(project.expectedCompletion) - Date.now()) / dayMs) : null
  const spentPct = budget?.totalBudget ? (budget.totalSpent / budget.totalBudget) * 100 : 0
  const status = STATUS[project?.status] || ['Active', 'moss']
  const dateLine = new Date().toLocaleDateString(appLocale(), { weekday: 'long', day: 'numeric', month: 'long' })

  // "Getting started": each step is ticked from what the homeowner has really done.
  const startSteps = [
    { key: 'project', icon: 'projects', title: 'Create your project', hint: 'Give your house a name and a handover date.', to: '/dashboard/projects', cta: 'Create project', done: Boolean(project) },
    { key: 'team', icon: 'hardhat', title: 'Add your supervisor', hint: 'Pick one in Professionals and add them to your project.', to: '/dashboard/professionals', cta: 'Find a supervisor', done: members.some((m) => m.roleOnProject === 'supervisor') },
    { key: 'budget', icon: 'budget', title: 'Plan your budget', hint: 'Set what each stage should cost.', to: '/dashboard/budget', cta: 'Plan budget', done: Boolean(budget?.totalBudget) },
    { key: 'update', icon: 'camera', title: 'Post a site update', hint: 'Add photos and how far the work has got.', to: '/dashboard/progress', cta: 'Post update', done: (progress?.updates || []).length > 0 },
    { key: 'plan', icon: 'calendar', title: 'Plan the work', hint: 'Add a task or a site visit.', to: '/dashboard/tasks', cta: 'Add a task', done: tasks.length > 0 || events.length > 0 },
  ]

  return (
    <DashboardShell>
      {loading ? (
        <Loading />
      ) : error ? (
        <Card className="mt-6">
          <EmptyState title="Couldn't load your dashboard">{error}</EmptyState>
        </Card>
      ) : !project ? (
        <div className="space-y-6 pt-6">
          <HomeHero firstName={firstName} dateLine={dateLine} stages={stages} />
          <GettingStarted steps={startSteps} />
          <Explore delay={0.2} />
        </div>
      ) : (
        <div className="space-y-6 pt-6">
          <HomeHero
            firstName={firstName}
            dateLine={dateLine}
            project={project}
            projectCount={projects.length}
            stages={stages}
            status={status}
            daysLeft={daysLeft}
          />

          <GettingStarted steps={startSteps} />

          {/* At a glance */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <GlanceTile to="/dashboard/budget" tone="tone-gold" icon="budget" label="Budget used" offset={0} delay={0.05}>
              {budget?.totalBudget ? (
                <>
                  <p className="text-[22px] font-semibold tracking-tight text-ink">
                    <CountUp value={budget.totalSpent} format={formatINRShort} />
                    <span className="text-sm font-normal text-ink/45"> of {formatINRShort(budget.totalBudget)}</span>
                  </p>
                  <GrowBar pct={spentPct} tone={spentPct > 90 ? 'tone-rose' : 'tone-gold'} className="mt-3" label="Budget used" />
                  <p className="mt-2 text-xs text-ink/55">
                    {Math.round(spentPct)}% spent
                    {budget.totalPending > 0 && ` · ${formatINRShort(budget.totalPending)} payments pending`}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[13.5px] text-ink/60">No budget set yet.</p>
                  <p className="home-tone-text mt-2 text-[13px] font-semibold">Plan the budget</p>
                </>
              )}
            </GlanceTile>

            <GlanceTile to="/dashboard/tasks" tone="tone-ember" icon="tasks" label="Open tasks" offset={0.7} delay={0.12}>
              <p className="text-[22px] font-semibold tracking-tight text-ink">
                <CountUp value={openTasks.length} />
              </p>
              <p className="mt-1 text-xs text-ink/55">
                {tasks.filter((t) => t.status === 'in_progress').length} in progress ·{' '}
                {openTasks.filter((t) => t.priority === 'high').length} high priority
              </p>
              <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full bg-ink/[0.08]">
                {['completed', 'in_progress'].map((s, i) => (
                  <motion.div
                    key={s}
                    className={cx('h-full rounded-full', s === 'completed' ? 'bg-emerald-500' : 'bg-blue-500')}
                    initial={{ width: '0%' }}
                    whileInView={{ width: `${tasks.length ? (tasks.filter((t) => t.status === s).length / tasks.length) * 100 : 0}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, delay: 0.4 + i * 0.25, ease: EASE }}
                  />
                ))}
              </div>
            </GlanceTile>

            <GlanceTile to="/dashboard/progress" tone="tone-violet" icon="camera" label="Last site update" offset={1.4} delay={0.19}>
              {latest ? (
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink">{latest.title}</p>
                    <p className="mt-1.5 text-xs text-ink/55">
                      {latest.progressPercent != null && `${latest.progressPercent}% · `}
                      {latest.authorName?.split(' ')[0]} · {relativeTime(latest.createdAt)}
                    </p>
                  </div>
                  {latest.photoUrls?.[0] && (
                    <img
                      src={latest.photoUrls[0]}
                      alt=""
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-[var(--app-line-strong)] transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </div>
              ) : (
                <p className="text-[13.5px] text-ink/60">No updates posted yet.</p>
              )}
            </GlanceTile>

            <GlanceTile to="/dashboard/calendar" tone="tone-sky" icon="calendar" label="Next on site" offset={2.1} delay={0.26}>
              {week[0] ? (
                <>
                  <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink">{week[0].title}</p>
                  <p className="mt-1.5 text-xs text-ink/55">
                    {week[0].date === today ? 'Today' : formatDay(week[0].date, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
                    {EVENT[week[0].type]?.label || 'Reminder'}
                  </p>
                </>
              ) : (
                <p className="text-[13.5px] text-ink/60">Nothing planned this week.</p>
              )}
            </GlanceTile>
          </div>

          {/* Build journey */}
          <Panel>
            <SectionHead
              icon="projects"
              tone="tone-gold"
              title="Your build journey"
              hint="Six stages, from the foundation to handover"
              to={`/dashboard/projects/${project.id}`}
              action="Project details"
            />
            <div className="px-4 pb-5 pt-2 sm:px-6">
              <BuildJourney stages={stages} />
              {!progress?.milestones?.[0]?.startDate && (
                <p className="pt-3 text-center text-[12.5px] text-ink/50">Add a start date and handover date to the project to see its build schedule.</p>
              )}
            </div>
          </Panel>

          <div className="grid gap-5 xl:grid-cols-3">
            {/* Budget by stage */}
            <Panel className="xl:col-span-2">
              <SectionHead
                icon="budget"
                tone="tone-gold"
                title="Budget by stage"
                hint={budget ? `${budget.totalExpenseCount} expenses recorded` : undefined}
                to="/dashboard/budget"
                action="Open ledger"
              />
              {budget?.categories?.length ? (
                <RevealList as="ul" className="divide-y divide-[var(--app-line)]">
                  {budget.categories.map((c, i) => {
                    const pct = c.budgetedAmount ? (c.spentAmount / c.budgetedAmount) * 100 : 0
                    const tone = pct > 100 ? 'tone-rose' : pct > 85 ? 'tone-ember' : 'tone-gold'
                    return (
                      <RevealItem
                        key={c.category}
                        x={-12}
                        y={0}
                        className="group/row grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 transition-colors hover:bg-ink/[0.025] sm:grid-cols-[150px_1fr_190px] sm:px-5"
                      >
                        <p className="text-[13.5px] font-medium text-ink transition-transform group-hover/row:translate-x-0.5">{c.category}</p>
                        <p className="tnum text-right text-[13px] text-ink/60 sm:order-last">
                          <span className="font-semibold text-ink">{formatINR(c.spentAmount)}</span> / {formatINRShort(c.budgetedAmount)}
                        </p>
                        <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
                          <GrowBar pct={pct} tone={tone} delay={0.3 + i * 0.08} label={`${c.category} budget used`} />
                          <span className="tnum w-9 shrink-0 text-right text-xs text-ink/55">{Math.round(pct)}%</span>
                        </div>
                      </RevealItem>
                    )
                  })}
                </RevealList>
              ) : (
                <EmptyState icon={() => <AnimatedIcon name="budget" loop className="h-5 w-5 text-gold-400" />} title="No budget yet" action={<Link to="/dashboard/budget" className="home-cta inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-semibold">Plan the budget</Link>}>
                  Split your total budget across stages to track spending against it.
                </EmptyState>
              )}
            </Panel>

            {/* This week */}
            <Panel delay={0.08}>
              <SectionHead icon="calendar" tone="tone-sky" title="This week" to="/dashboard/calendar" action="Calendar" />
              {week.length ? (
                <RevealList as="ul" className="divide-y divide-[var(--app-line)]">
                  {week.slice(0, 6).map((e) => {
                    const ev = EVENT[e.type] || EVENT.other
                    const isToday = e.date === today
                    return (
                      <RevealItem key={e.id} x={14} y={0} className={cx('ai-host flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-ink/[0.025] sm:px-5', ev.tone)}>
                        <span className={cx('flex w-11 shrink-0 flex-col items-center rounded-lg py-1', isToday && 'bg-gold-500/12 ring-1 ring-gold-500/40')}>
                          <span className={cx('text-[10px] font-semibold', isToday ? 'text-gold-400' : 'text-ink/45')}>
                            {isToday ? 'Today' : formatDay(e.date, { weekday: 'short' })}
                          </span>
                          <span className="tnum text-[17px] font-semibold leading-tight text-ink">{Number(e.date.slice(8))}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-ink">{e.title}</span>
                          <span className="home-tone-text mt-1 inline-flex items-center gap-1.5 text-[11.5px] font-medium">
                            <AnimatedIcon name={ev.icon} className="h-3.5 w-3.5" />
                            {ev.label}
                          </span>
                        </span>
                      </RevealItem>
                    )
                  })}
                </RevealList>
              ) : (
                <EmptyState icon={() => <AnimatedIcon name="calendar" loop className="h-5 w-5 text-[var(--tone-sky)]" />} title="A quiet week">
                  Site visits, deliveries and milestones you add to the calendar show up here.
                </EmptyState>
              )}
            </Panel>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            {/* Site diary */}
            <Panel className="xl:col-span-2">
              <SectionHead icon="camera" tone="tone-violet" title="Site diary" hint="Latest updates from the site" to="/dashboard/progress" action="All updates" />
              {updates.length ? (
                <div className="relative px-4 py-2 sm:px-5">
                  <motion.span
                    aria-hidden="true"
                    className="absolute bottom-8 left-[21px] top-8 w-px origin-top bg-[linear-gradient(var(--home-a),var(--app-line-strong))] sm:left-[25px]"
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.4, delay: 0.3, ease: EASE }}
                  />
                  <RevealList as="ol" stagger={0.12}>
                    {updates.slice(0, 4).map((u, i) => (
                      <RevealItem key={u.id} x={16} y={0} className="relative flex gap-4 py-3">
                        <span
                          aria-hidden="true"
                          className={cx(
                            'relative z-10 mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2',
                            i === 0 ? 'home-pulse tone-gold border-gold-500 bg-gold-500' : 'border-ink/30 bg-navy-900',
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <p className="text-[13.5px] font-semibold text-ink">{u.title}</p>
                            <p className="text-xs text-ink/45">{relativeTime(u.createdAt)}</p>
                          </div>
                          {u.description && <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-ink/60">{u.description}</p>}
                          <p className="mt-1 text-xs text-ink/45">
                            {u.authorName}
                            {u.progressPercent != null && (
                              <>
                                {' '}
                                · <span className="tnum">{u.progressPercent}% complete</span>
                              </>
                            )}
                            {u.location && <> · {u.location}</>}
                          </p>
                          {u.photoUrls?.length > 0 && (
                            <div className="mt-2 flex gap-2">
                              {u.photoUrls.slice(0, 3).map((src) => (
                                <img
                                  key={src}
                                  src={src}
                                  alt=""
                                  loading="lazy"
                                  className="h-16 w-20 rounded-lg object-cover ring-1 ring-[var(--app-line-strong)] transition-transform duration-500 hover:scale-105"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </RevealItem>
                    ))}
                  </RevealList>
                </div>
              ) : (
                <EmptyState
                  icon={() => <AnimatedIcon name="camera" loop className="h-5 w-5 text-[var(--tone-violet)]" />}
                  title="No site updates yet"
                  action={<Link to="/dashboard/progress" className="home-cta inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-semibold">Post the first update</Link>}
                >
                  Post what happened on site with photos and a progress figure.
                </EmptyState>
              )}
            </Panel>

            {/* Needs attention */}
            <Panel delay={0.08}>
              <SectionHead icon="tasks" tone="tone-ember" title="Needs attention" to="/dashboard/tasks" action="Tasks" />
              {attention.length ? (
                <RevealList as="ul" className="divide-y divide-[var(--app-line)]">
                  {attention.map((t) => {
                    const [pl, pt] = PRIORITY[t.priority] || PRIORITY.medium
                    const [sl, st] = TASK_STATUS[t.status] || TASK_STATUS.pending
                    return (
                      <RevealItem key={t.id} x={14} y={0}>
                        <Link to="/dashboard/tasks" className="group/task flex items-start gap-3 px-4 py-3 transition-colors hover:bg-ink/[0.03] sm:px-5">
                          <span
                            aria-hidden="true"
                            className={cx(
                              'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                              t.priority === 'high' ? 'home-pulse tone-rose bg-red-500' : t.priority === 'medium' ? 'bg-amber-500' : 'bg-ink/30',
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-ink transition-transform group-hover/task:translate-x-0.5">{t.title}</span>
                            <span className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[11px] text-ink/40">{t.displayId}</span>
                              <Badge tone={st}>{sl}</Badge>
                              <Badge tone={pt} dot={false}>
                                {pl}
                              </Badge>
                            </span>
                          </span>
                        </Link>
                      </RevealItem>
                    )
                  })}
                </RevealList>
              ) : (
                <EmptyState icon={() => <AnimatedIcon name="check" loop className="h-5 w-5 text-emerald-400" />} title="Nothing open">
                  New tasks for your team will appear here.
                </EmptyState>
              )}
            </Panel>
          </div>

          <Explore />
        </div>
      )}
    </DashboardShell>
  )
}

export default CustomerDashboard
