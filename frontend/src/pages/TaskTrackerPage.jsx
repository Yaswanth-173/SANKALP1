import { useEffect, useMemo, useState } from 'react'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import AddTaskModal from '../components/tasks/AddTaskModal.jsx'
import TaskDetailModal from '../components/tasks/TaskDetailModal.jsx'
import { TYPE_CONFIG, PlusIcon } from '../components/tasks/taskIcons.jsx'
import { Avatar, Badge, Button, EmptyState, cx, formatDay } from '../components/app/ui.jsx'
import { TaskTrackerIcon } from '../components/dashboard/icons.jsx'
import { apiFetch } from '../utils/api.js'
import { appLocale } from '../i18n/locale.js'

// One column per status, left to right in the order work moves.
const COLUMNS = [
  { status: 'pending', label: 'To do', hint: 'Waiting to start', dateKey: 'createdAt', datePrefix: 'Added', tone: 'neutral', bar: 'bg-ink/25' },
  { status: 'in_progress', label: 'In progress', hint: 'Being worked on', dateKey: 'startedAt', datePrefix: 'Started', tone: 'steel', bar: 'bg-blue-500' },
  { status: 'completed', label: 'Done', hint: 'Finished', dateKey: 'completedAt', datePrefix: 'Done', tone: 'moss', bar: 'bg-emerald-500' },
]
const PRIORITY = { high: ['High', 'brick'], medium: ['Medium', 'ochre'], low: ['Low', 'neutral'] }
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

const fieldClass =
  'h-9 rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-3 text-[13px] text-ink outline-none transition-colors focus:border-gold-500 dark:[color-scheme:dark]'

function TaskCard({ task, onOpen, column }) {
  const type = TYPE_CONFIG[task.type] || TYPE_CONFIG.work
  const TypeIcon = type.icon
  const [pLabel, pTone] = PRIORITY[task.priority] || PRIORITY.medium
  const when = task[column.dateKey] || task.createdAt
  return (
    <button
      type="button"
      onClick={() => onOpen(task)}
      className="group w-full rounded-lg border border-[var(--app-line)] bg-navy-900 p-3 text-left shadow-[var(--app-shadow)] transition-[border-color,transform] duration-150 hover:-translate-y-px hover:border-[var(--app-line-strong)] focus-visible:outline-2 focus-visible:outline-gold-500"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink/55">
          <TypeIcon className={cx('h-3.5 w-3.5', type.color)} />
          {type.label}
        </span>
        <span className="font-mono text-[11px] text-ink/40">{task.displayId}</span>
      </div>
      <p className={cx('mt-2 text-[13.5px] font-medium leading-snug', task.status === 'completed' ? 'text-ink/60 line-through decoration-ink/25' : 'text-ink')}>
        {task.title}
      </p>
      {task.description && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink/50">{task.description}</p>}
      {task.status === 'in_progress' && task.progressPercent > 0 && (
        <div className="mt-2.5 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink/[0.08]">
            <div className="h-full rounded-full bg-blue-500" style={{ width: `${task.progressPercent}%` }} />
          </div>
          <span className="tnum text-[11px] text-ink/50">{task.progressPercent}%</span>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--app-line)] pt-2.5">
        <span className="flex min-w-0 items-center gap-1.5">
          {task.personName ? (
            <>
              <Avatar name={task.personName} size={20} />
              <span className="truncate text-xs text-ink/60">{task.personName}</span>
            </>
          ) : (
            <span className="text-xs text-ink/40">Unassigned</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {task.status !== 'completed' && <Badge tone={pTone} dot={false}>{pLabel}</Badge>}
          <span className="tnum text-[11px] text-ink/45" title={`${column.datePrefix} ${new Date(when).toLocaleString(appLocale(), { dateStyle: 'medium', timeStyle: 'short' })}`}>
            {formatDay(when)}
          </span>
        </span>
      </div>
    </button>
  )
}

function TaskTrackerPage() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [activeTask, setActiveTask] = useState(null)
  const [projectFilter, setProjectFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const data = await apiFetch('/api/tasks')
        setTasks(data.tasks)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const projectNames = useMemo(
    () => [...new Set(tasks.map((t) => t.projectName).filter(Boolean))],
    [tasks]
  )

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (projectFilter !== 'all' && t.projectName !== projectFilter) return false
      if (dateFrom && new Date(t.createdAt) < new Date(dateFrom)) return false
      if (dateTo && new Date(t.createdAt) > new Date(`${dateTo}T23:59:59`)) return false
      return true
    })
  }, [tasks, projectFilter, dateFrom, dateTo])

  const currentProject = projectFilter !== 'all' ? projectFilter : projectNames[0] || null

  const handleCreate = async (payload) => {
    const data = await apiFetch('/api/tasks', { method: 'POST', body: JSON.stringify(payload) })
    setTasks((prev) => [data.task, ...prev])
  }

  const handleAdvance = async (task, nextStatus) => {
    const data = await apiFetch(`/api/tasks/${task.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    })
    setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)))
    setActiveTask(data.task)
  }

  const handleDelete = async (id) => {
    await apiFetch(`/api/tasks/${id}`, { method: 'DELETE' })
    setTasks((prev) => prev.filter((t) => t.id !== id))
    setActiveTask(null)
  }

  const counts = Object.fromEntries(COLUMNS.map((c) => [c.status, filteredTasks.filter((t) => t.status === c.status).length]))
  const doneShare = filteredTasks.length ? Math.round((counts.completed / filteredTasks.length) * 100) : 0
  const filtersOn = projectFilter !== 'all' || dateFrom || dateTo

  return (
    <DashboardShell>
      <DashboardHeader
        title="Task tracker"
        subtitle={currentProject ? `Work, material orders and site visits for ${currentProject}.` : 'Work, material orders and site visits, from request to done.'}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <PlusIcon className="h-4 w-4" /> New task
          </Button>
        }
      />

      {tasks.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2.5">
          <select aria-label="Project" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className={fieldClass}>
            <option value="all">All projects</option>
            {projectNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <div className="flex items-center gap-1.5">
            <input type="date" aria-label="Added from" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={fieldClass} />
            <span className="text-xs text-ink/40">to</span>
            <input type="date" aria-label="Added until" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={fieldClass} />
          </div>
          {filtersOn && (
            <button
              onClick={() => {
                setProjectFilter('all')
                setDateFrom('')
                setDateTo('')
              }}
              className="h-9 rounded-lg px-2.5 text-[13px] font-medium text-ink/55 hover:bg-ink/[0.05] hover:text-ink"
            >
              Clear
            </button>
          )}
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden h-1.5 w-40 overflow-hidden rounded-full bg-ink/[0.08] sm:flex" aria-hidden="true">
              {COLUMNS.slice(1)
                .reverse()
                .map((c) => (
                  <div key={c.status} className={c.bar} style={{ width: `${filteredTasks.length ? (counts[c.status] / filteredTasks.length) * 100 : 0}%` }} />
                ))}
            </div>
            <p className="tnum text-[13px] text-ink/60">
              <span className="font-semibold text-ink">{counts.completed}</span> of {filteredTasks.length} done · {doneShare}%
            </p>
          </div>
        </div>
      )}

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner className="h-6 w-6 text-ink/40" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="app-card">
          <EmptyState
            icon={TaskTrackerIcon}
            title="No tasks yet"
            action={
              <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                <PlusIcon className="h-4 w-4" /> New task
              </Button>
            }
          >
            Add work to be done, materials to order or a site visit, and move it along as it happens.
          </EmptyState>
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const items = filteredTasks
              .filter((t) => t.status === col.status)
              .sort((a, b) =>
                col.status === 'completed'
                  ? new Date(b.completedAt || 0) - new Date(a.completedAt || 0)
                  : PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || new Date(b.createdAt) - new Date(a.createdAt),
              )
            return (
              <section key={col.status} aria-label={col.label} className="rounded-xl border border-[var(--app-line)] bg-ink/[0.025] p-2">
                <header className="flex items-center justify-between px-2 pb-2.5 pt-1.5">
                  <div className="flex items-center gap-2">
                    <span className={cx('h-2 w-2 rounded-full', col.bar)} />
                    <h2 className="text-[13px] font-semibold text-ink">{col.label}</h2>
                    <span className="tnum rounded-md bg-ink/[0.07] px-1.5 text-[11.5px] font-medium text-ink/60">{items.length}</span>
                  </div>
                  <span className="text-[11.5px] text-ink/40">{col.hint}</span>
                </header>
                <div className="flex flex-col gap-2">
                  {items.length === 0 ? (
                    <p className="app-hatch rounded-lg border border-dashed border-[var(--app-line-strong)] px-3 py-6 text-center text-xs text-ink/45">
                      Nothing here
                    </p>
                  ) : (
                    items.map((task) => <TaskCard key={task.id} task={task} column={col} onOpen={setActiveTask} />)
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <AddTaskModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={handleCreate} />
      <TaskDetailModal task={activeTask} onClose={() => setActiveTask(null)} onAdvance={handleAdvance} onDelete={handleDelete} />
    </DashboardShell>
  )
}

export default TaskTrackerPage
