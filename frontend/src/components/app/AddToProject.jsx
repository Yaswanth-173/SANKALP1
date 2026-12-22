import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import Spinner from '../Spinner.jsx'
import { apiFetch } from '../../utils/api.js'
import { buttonClass } from './ui.jsx'

const inputClass =
  'h-9 w-full rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-3 text-[13.5px] text-ink outline-none placeholder:text-ink/40 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20'

/**
 * Pick one of the homeowner's projects and add an approved supervisor or
 * contractor to it (POST /api/projects/:id/members). The server tells the
 * partner in the app and by email.
 *
 * partner: { partnerId, fullName, type: 'supervisor' | 'contractor' }
 */
export default function AddToProject({ partner, projects, onClose }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ ok: '', err: '' })

  const add = async () => {
    if (!projectId) return
    setBusy(true)
    setMsg({ ok: '', err: '' })
    try {
      const data = await apiFetch(`/api/projects/${projectId}/members`, { method: 'POST', body: JSON.stringify({ partnerId: partner.partnerId }) })
      setMsg({ ok: data.message, err: '' })
    } catch (err) {
      setMsg({ ok: '', err: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <div className="mt-4 rounded-lg border border-[var(--app-line-strong)] bg-navy-950/50 p-3">
        {projects.length === 0 ? (
          <p className="text-xs text-ink/60">
            You don't have a project yet. <Link to="/dashboard/projects" className="font-semibold text-gold-400">Create one first</Link>.
          </p>
        ) : (
          <>
            <label className="text-xs text-ink/60">
              Add {partner.fullName.split(' ')[0]} as the {partner.type} on
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={`${inputClass} mt-1`}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            {msg.ok && <p className="mt-2 text-xs text-emerald-300">{msg.ok}</p>}
            {msg.err && <p className="mt-2 text-xs text-red-300">{msg.err}</p>}
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={add} disabled={busy || Boolean(msg.ok)} className={buttonClass('primary', 'sm')}>
                {busy && <Spinner className="h-3 w-3" />}
                {msg.ok ? 'Added' : 'Add to project'}
              </button>
              <button type="button" onClick={onClose} className={buttonClass('ghost', 'sm')}>Close</button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}
