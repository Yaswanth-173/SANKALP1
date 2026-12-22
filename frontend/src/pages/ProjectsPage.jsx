import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import { Badge, Button, EmptyState } from '../components/app/ui.jsx'
import AnimatedIcon from '../components/dashboard/AnimatedIcon.jsx'
import HouseProgress, { stageStates } from '../components/home/HouseProgress.jsx'
import { CountUp, Shimmer, usePointerDepth } from '../components/home/homeFx.jsx'
import { appLocale } from '../i18n/locale.js'
import Spinner from '../components/Spinner.jsx'
import FormField from '../components/FormField.jsx'
import { ProjectsIcon } from '../components/dashboard/icons.jsx'
import { apiFetch } from '../utils/api.js'
import { uploadImages, resolveFileUrl } from '../utils/upload.js'
import { setSelectedProjectId } from '../utils/selectedProject.js'

const formInitial = { name: '', projectType: 'Residential', description: '', location: '', address: '', startDate: '', expectedCompletion: '', totalBudget: '' }
const PROJECT_TYPES = ['Residential', 'Commercial', 'Renovation', 'Other']

const EASE = [0.16, 1, 0.3, 1]
const BLUEPRINT = stageStates(null)
const STATUS_TONE = { completed: 'moss', on_hold: 'ochre', planning: 'steel', not_started: 'neutral' }

/** One house: a drawing that is built as far as the project is, with quick links. */
function ProjectCard({ project, index }) {
  const cardRef = useRef(null)
  usePointerDepth(cardRef)
  const pct = Math.max(0, Math.min(100, Math.round(project.progressPercent ?? 0)))
  const stages = useMemo(() => stageStates(project.progressPercent ?? 0), [project.progressPercent])
  const current = stages.find((s) => s.status === 'in_progress')
  const done = stages.filter((s) => s.status === 'completed').length
  const finished = done === stages.length
  const stageNo = current ? stages.indexOf(current) + 1 : done
  const handover = project.expectedCompletion
    ? new Date(project.expectedCompletion).toLocaleDateString(appLocale(), { month: 'short', year: 'numeric' })
    : null
  const links = [
    { to: '/dashboard/progress', icon: 'progress', label: 'Updates' },
    { to: '/dashboard/budget', icon: 'budget', label: 'Budget' },
    { to: '/dashboard/tasks', icon: 'tasks', label: 'Tasks' },
  ]
  const delay = Math.min(index * 0.1, 0.5)

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotateX: 18, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      transition={{ duration: 0.85, delay, ease: EASE }}
      style={{ transformPerspective: 1100 }}
      className="h-full"
    >
      <article
        ref={cardRef}
        className="home-tile home-tilt tone-gold group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--app-line)] bg-navy-900"
      >
        <span aria-hidden="true" className="home-glare" />
        <Link to={`/dashboard/projects/${project.id}`} className="block focus-visible:outline-none">
          <div className="home-sky relative h-56 overflow-hidden">
            <HouseProgress
              stages={stages}
              viewBox="70 6 490 314"
              preserveAspectRatio="xMaxYMax slice"
              className="absolute inset-0 h-full w-full transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
            />
            <span className="home-glass absolute left-3 top-3 flex max-w-[70%] items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-medium text-ink/85">
              <span className="home-pulse tone-gold h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
              <span className="truncate">{pct >= 100 ? 'Ready to move in' : current ? `Now: ${current.label}` : 'Not started yet'}</span>
            </span>
            {project.imageUrl && (
              <img
                src={resolveFileUrl(project.imageUrl)}
                alt=""
                className="absolute right-3 top-3 h-11 w-11 rounded-xl object-cover ring-2 ring-white/20"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            )}
            <span className="home-glass absolute bottom-3 right-3 rounded-lg px-2.5 py-1 text-right leading-none">
              <span className="tnum block text-lg font-bold text-ink">
                <CountUp value={pct} delay={delay + 0.6} />%
              </span>
              <span className="text-[10.5px] text-ink/60">built</span>
            </span>
          </div>
          <div className="px-5 pb-3 pt-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 truncate text-[15px] font-semibold text-ink transition-colors group-hover:text-gold-300">{project.name}</h3>
              <Badge tone={STATUS_TONE[project.status] || 'brass'} className="shrink-0 capitalize">
                {project.status?.replace(/_/g, ' ') || 'active'}
              </Badge>
            </div>
            <p className="mt-1 truncate text-[12.5px] text-ink/50">
              {project.projectType ? `${project.projectType} · ` : ''}
              {project.location || 'No location set'}
            </p>
            {/* the six build stages, each filling as far as it has got */}
            <div className="mt-3.5 flex gap-1" aria-hidden="true">
              {stages.map((s, i) => (
                <span key={s.key} title={s.label} className="relative h-2 flex-1 overflow-hidden rounded-full bg-ink/[0.08]">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${s.fraction * 100}%` }}
                    transition={{ duration: 0.55, delay: delay + 0.5 + i * 0.14, ease: EASE }}
                    className={`home-bar absolute inset-y-0 left-0 rounded-full ${s.status === 'in_progress' ? 'home-bar-shine home-seg-now' : ''}`}
                  />
                </span>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-[12px] text-ink/50">
              <span className="truncate">{finished ? 'Ready to move in' : `Stage ${stageNo} of ${stages.length}`}</span>
              <span className="shrink-0">{handover ? `Handover ${handover}` : 'Handover date not set'}</span>
            </div>
          </div>
        </Link>
        <div className="mt-auto flex items-center gap-1.5 border-t border-[var(--app-line)] px-3 py-2.5">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setSelectedProjectId(project.id)}
              className="ai-host flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[12.5px] font-medium text-ink/65 transition-colors hover:bg-ink/[0.06] hover:text-ink"
            >
              <AnimatedIcon name={l.icon} className="h-4 w-4" />
              {l.label}
            </Link>
          ))}
        </div>
      </article>
    </motion.div>
  )
}

function ProjectsPage() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(formInitial)
  const [imageFile, setImageFile] = useState(null)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    ;(async () => {
      try {
        const data = await apiFetch('/api/projects')
        setProjects(data.projects || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (submitting) return
    if (!form.name.trim()) {
      setFormError('Give the project a name')
      return
    }
    setSubmitting(true)
    setFormError('')
    try {
      const data = await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          totalBudget: form.totalBudget ? Number(form.totalBudget) : undefined,
        }),
      })
      let project = data.project
      if (!project) throw new Error('The project could not be created. Please try again.')

      if (imageFile) {
        try {
          const [imageUrl] = await uploadImages(project.id, [imageFile])
          const updated = await apiFetch(`/api/projects/${project.id}`, { method: 'PUT', body: JSON.stringify({ imageUrl }) })
          project = updated.project || project
        } catch {
          // Non-fatal — the project itself was created fine; the cover image can be added later.
        }
      }

      setProjects((prev) => [project, ...prev])
      setForm(formInitial)
      setImageFile(null)
      setShowForm(false)
      setSelectedProjectId(project.id)
      setToast('Project created!')
      setTimeout(() => navigate(`/dashboard/projects/${project.id}`), 900)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DashboardShell>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader
            title="Projects"
            subtitle="Each house you are building, with its supervisor, budget and site updates."
            actions={
              <Button variant={showForm ? 'secondary' : 'primary'} onClick={() => setShowForm((v) => !v)} aria-expanded={showForm}>
                {showForm ? 'Cancel' : 'New project'}
              </Button>
            }
          />

          <AnimatePresence>
            {showForm && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleCreate}
                className="mt-4 overflow-hidden rounded-2xl border border-ink/10 bg-navy-900/50 p-5"
              >
                {formError && <p className="mb-3 text-sm text-red-400">{formError}</p>}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField
                    id="name"
                    label="Project name"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. New Home at Kondapur"
                  />
                  <div>
                    <label htmlFor="projectType" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink/60">Project type</label>
                    <select
                      id="projectType"
                      value={form.projectType}
                      onChange={(e) => setForm((p) => ({ ...p, projectType: e.target.value }))}
                      className="w-full rounded-lg border border-ink/15 bg-navy-900/60 px-4 py-2.5 text-sm text-ink outline-none focus:border-gold-500/70"
                    >
                      {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <FormField
                    id="location"
                    label="Location (optional)"
                    value={form.location}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Hyderabad"
                  />
                  <FormField
                    id="address"
                    label="Property address (optional)"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="e.g. Plot 12, Kondapur Main Road"
                  />
                  <FormField
                    id="startDate"
                    label="Start date (optional)"
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                  />
                  <FormField
                    id="expectedCompletion"
                    label="Expected completion (optional)"
                    type="date"
                    value={form.expectedCompletion}
                    onChange={(e) => setForm((p) => ({ ...p, expectedCompletion: e.target.value }))}
                  />
                  <FormField
                    id="totalBudget"
                    label="Estimated budget in ₹ (optional)"
                    type="number"
                    value={form.totalBudget}
                    onChange={(e) => setForm((p) => ({ ...p, totalBudget: e.target.value }))}
                    placeholder="e.g. 1500000"
                  />
                  <div>
                    <label htmlFor="projectImage" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink/60">Project image (optional)</label>
                    <input
                      id="projectImage"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="w-full rounded-lg border border-ink/15 bg-navy-900/60 px-3 py-2 text-xs text-ink/70 outline-none file:mr-3 file:rounded-md file:border-0 file:bg-gold-500/15 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-gold-300"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label htmlFor="description" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink/60">Description (optional)</label>
                    <textarea
                      id="description"
                      rows={3}
                      value={form.description}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="What's this project about?"
                      className="w-full rounded-lg border border-ink/15 bg-navy-900/60 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink/30 focus:border-gold-500/70"
                    />
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-ink/35">Adding dates and a budget unlocks the Timeline and Budget Planner views for this project.</p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-4 flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-60"
                >
                  {submitting && <Spinner className="h-4 w-4" />}
                  Create Project
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {error && <p className="mt-5 text-sm text-red-400">{error}</p>}

          {loading ? (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => <Shimmer key={i} className="h-[360px] rounded-2xl" />)}
            </div>
          ) : projects.length === 0 ? (
            <div className="home-hero relative mt-6 overflow-hidden">
              <HouseProgress stages={BLUEPRINT} viewBox="-120 0 800 320" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full opacity-70" />
              <div className="relative">
                <EmptyState
                  icon={ProjectsIcon}
                  title="Create a project for your home"
                  action={
                    <button type="button" onClick={() => setShowForm(true)} className="home-cta inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
                      <AnimatedIcon name="projects" className="h-4 w-4" /> Create project
                    </button>
                  }
                >
                  Your house appears here as a drawing that builds up, stage by stage, as work happens on site.
                </EmptyState>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {projects.map((project, i) => (
                <ProjectCard key={project.id} project={project} index={i} />
              ))}
              <motion.div
                initial={{ opacity: 0, y: 40, rotateX: 18, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                transition={{ duration: 0.85, delay: Math.min(projects.length * 0.1, 0.5), ease: EASE }}
                style={{ transformPerspective: 1100 }}
                className="h-full"
              >
              <button
                type="button"
                onClick={() => {
                  setShowForm(true)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="home-add-tile group relative flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl p-6 text-center"
              >
                <svg viewBox="0 0 120 90" className="home-add-house pointer-events-none absolute left-1/2 top-1/2 h-72 w-96 -translate-x-1/2 -translate-y-[54%]" fill="none" aria-hidden="true">
                  <path pathLength="1" d="M10 84 H110 M22 84 V44 M98 84 V44 M14 46 L60 12 L106 46" />
                </svg>
                <span className="home-add-plus home-pulse tone-gold relative flex h-14 w-14 items-center justify-center rounded-full">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
                <span className="relative text-sm font-semibold text-ink">Add another house</span>
                <span className="relative max-w-[220px] text-[12.5px] leading-relaxed text-ink/50">Each project keeps its own team, budget and site updates.</span>
              </button>
              </motion.div>
            </div>
          )}

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                className="fixed bottom-6 right-6 rounded-xl border border-emerald-400/30 bg-navy-900 px-4 py-3 text-sm text-emerald-300 shadow-xl"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </DashboardShell>
  )
}

export default ProjectsPage
