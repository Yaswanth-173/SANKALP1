import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { BackArrowIcon } from '../components/dashboard/icons.jsx'
import { apiFetch } from '../utils/api.js'
import { normalizePartnerId, PARTNER_ID_RE } from '../utils/partners.js'

const selectClass =
  'w-full rounded-lg border border-ink/15 bg-navy-900/60 px-3 py-2 text-sm text-ink outline-none focus:border-gold-500/60'

function ProjectDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Adding an admin-approved supervisor or contractor (by picking one, or typing their Sankalp ID).
  const [showAdd, setShowAdd] = useState(false)
  const [addType, setAddType] = useState('supervisor')
  const [choices, setChoices] = useState(null)
  const [pick, setPick] = useState('')
  const [addStatus, setAddStatus] = useState('idle') // idle | submitting
  const [addMessage, setAddMessage] = useState({ ok: '', err: '' })
  const [removing, setRemoving] = useState(null)

  const loadProject = async () => {
    try {
      const data = await apiFetch(`/api/projects/${id}`)
      setProject(data.project)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProject()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (!showAdd) return
    setChoices(null)
    setPick('')
    apiFetch(`/api/partners?type=${addType}&limit=60`)
      .then((d) => setChoices(d.partners ?? []))
      .catch(() => setChoices([]))
  }, [showAdd, addType])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (addStatus === 'submitting') return
    const partnerId = normalizePartnerId(pick)
    if (!PARTNER_ID_RE.test(partnerId)) {
      setAddMessage({ ok: '', err: 'Choose someone from the list or type their Sankalp ID (e.g. SV-0001)' })
      return
    }
    setAddStatus('submitting')
    setAddMessage({ ok: '', err: '' })
    try {
      const data = await apiFetch(`/api/projects/${id}/members`, { method: 'POST', body: JSON.stringify({ partnerId }) })
      setAddMessage({ ok: data.message, err: '' })
      setPick('')
      await loadProject()
    } catch (err) {
      setAddMessage({ ok: '', err: err.message })
    } finally {
      setAddStatus('idle')
    }
  }

  const removeMember = async (m) => {
    if (!window.confirm(`Remove ${m.fullName} from this project?`)) return
    setRemoving(m.id)
    try {
      await apiFetch(`/api/projects/${id}/members/${m.id}`, { method: 'DELETE' })
      await loadProject()
    } catch (err) {
      setAddMessage({ ok: '', err: err.message })
    } finally {
      setRemoving(null)
    }
  }

  if (loading) {
    return (
      <DashboardShell>
        {({ onMenuClick }) => (
          <>
            <DashboardHeader onMenuClick={onMenuClick} title="Project" subtitle="Loading…" />
            <div className="mt-16 flex justify-center">
              <Spinner className="h-6 w-6 text-ink/40" />
            </div>
          </>
        )}
      </DashboardShell>
    )
  }

  if (error || !project) {
    return (
      <DashboardShell>
        {({ onMenuClick }) => (
          <>
            <DashboardHeader onMenuClick={onMenuClick} title="Project" subtitle="" />
            <p className="mt-5 text-sm text-red-400">{error || 'Project not found'}</p>
          </>
        )}
      </DashboardShell>
    )
  }

  return (
    <DashboardShell>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader onMenuClick={onMenuClick} title={project.name} subtitle={project.location || 'No location set'} />

          <button
            onClick={() => navigate('/dashboard/projects')}
            className="mt-4 flex items-center gap-1.5 text-xs font-medium text-ink/50 hover:text-ink"
          >
            <BackArrowIcon className="h-3.5 w-3.5" /> All projects
          </button>

          <div className="mt-6 rounded-2xl border border-ink/10 bg-navy-900/50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-sm font-semibold text-ink">Project team</p>
                <p className="text-xs text-ink/45">Supervisors and contractors approved by the Sankalp admin.</p>
              </div>
              <button
                onClick={() => {
                  setShowAdd((v) => !v)
                  setAddMessage({ ok: '', err: '' })
                }}
                className="rounded-full border border-gold-500/40 px-3.5 py-1.5 text-xs font-semibold text-gold-300 hover:bg-gold-500/10"
              >
                {showAdd ? 'Close' : '+ Add supervisor or contractor'}
              </button>
            </div>

            <AnimatePresence>
              {showAdd && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAdd}
                  className="mt-4 overflow-hidden border-t border-ink/10 pt-4"
                >
                  {(addMessage.ok || addMessage.err) && (
                    <p className={`mb-3 text-sm ${addMessage.err ? 'text-red-400' : 'text-emerald-300'}`}>{addMessage.err || addMessage.ok}</p>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr_auto] sm:items-end">
                    <label className="text-xs text-ink/55">
                      Role
                      <select value={addType} onChange={(e) => setAddType(e.target.value)} className={`${selectClass} mt-1`}>
                        <option value="supervisor">Supervisor</option>
                        <option value="contractor">Contractor</option>
                      </select>
                    </label>
                    <label className="text-xs text-ink/55">
                      Who
                      <input
                        list="partner-choices"
                        value={pick}
                        onChange={(e) => setPick(e.target.value)}
                        placeholder={choices === null ? 'Loading…' : addType === 'supervisor' ? 'Pick from the list or type SV-0001' : 'Pick from the list or type CT-0001'}
                        autoCapitalize="characters"
                        spellCheck={false}
                        className={`${selectClass} mt-1 font-mono`}
                      />
                      <datalist id="partner-choices">
                        {(choices ?? []).map((c) => (
                          <option key={c.id} value={c.partnerId}>
                            {[c.fullName, c.trade, c.city].filter(Boolean).join(' · ')}
                          </option>
                        ))}
                      </datalist>
                    </label>
                    <button
                      type="submit"
                      disabled={addStatus === 'submitting'}
                      className="flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-60"
                    >
                      {addStatus === 'submitting' && <Spinner className="h-4 w-4" />}
                      Add to project
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-ink/45">
                    {choices && choices.length === 0
                      ? `No approved ${addType}s yet. `
                      : `${choices?.length ?? '…'} approved ${addType}${choices?.length === 1 ? '' : 's'} available. `}
                    <Link to={`/dashboard/professionals?type=${addType}`} className="text-gold-400 hover:text-gold-300">Browse their profiles</Link>
                  </p>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="mt-4 space-y-2">
              {project.members?.length === 0 || !project.members ? (
                <p className="text-sm text-ink/40">Nobody added yet.</p>
              ) : (
                project.members.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/10 bg-navy-950/40 px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm text-ink/90">
                        {m.fullName}
                        {m.partnerId && <span className="ml-2 font-mono text-xs text-gold-400">{m.partnerId}</span>}
                      </p>
                      <p className="truncate text-xs text-ink/40">{m.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-gold-500/10 px-2.5 py-1 text-[10px] font-medium capitalize text-gold-300">
                        {m.roleOnProject}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMember(m)}
                        disabled={removing === m.id}
                        className="rounded-full px-2 py-1 text-[11px] text-ink/45 hover:text-red-300 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </DashboardShell>
  )
}

export default ProjectDetailPage
