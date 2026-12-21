import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { apiFetch } from '../utils/api.js'
import { normalizePartnerId, PARTNER_ID_RE } from '../utils/partners.js'

const TABS = [
  { key: 'supervisor', label: 'Supervisors' },
  { key: 'contractor', label: 'Contractors' },
  { key: 'supplier', label: 'Material suppliers' },
]
const card = 'rounded-2xl border border-ink/10 bg-navy-900/50 p-5'
const inputClass =
  'w-full rounded-lg border border-ink/15 bg-navy-900/60 px-3 py-2 text-sm text-ink outline-none placeholder:text-ink/30 focus:border-gold-500/60'

/** Pick one of the homeowner's projects and add the partner to it. */
function AddToProject({ partner, projects, onClose }) {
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
      <div className="mt-3 rounded-xl border border-gold-500/25 bg-gold-500/5 p-3">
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
              <button type="button" onClick={add} disabled={busy || Boolean(msg.ok)} className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-50">
                {busy && <Spinner className="h-3 w-3" />}
                {msg.ok ? 'Added' : 'Add to project'}
              </button>
              <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-xs text-ink/60 hover:text-ink">Close</button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}

function PartnerCard({ partner, projects, open, onToggle }) {
  const supplier = partner.type === 'supplier'
  const facts = supplier
    ? [partner.city, partner.deliveryAvailable ? 'Delivers' : null]
    : [
        partner.trade,
        partner.experienceYears != null ? `${partner.experienceYears} yr${partner.experienceYears === 1 ? '' : 's'} experience` : null,
        partner.qualification,
        partner.city,
      ]
  return (
    <div className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-base font-semibold text-ink">{supplier ? partner.businessName : partner.fullName}</p>
          {(supplier || partner.companyName) && (
            <p className="truncate text-xs text-ink/50">{supplier ? `Owner: ${partner.fullName}` : partner.companyName}</p>
          )}
        </div>
        <span className="shrink-0 rounded-md bg-gold-500/10 px-2 py-1 font-mono text-[11px] font-semibold text-gold-400">{partner.partnerId}</span>
      </div>
      <p className="mt-2 text-xs text-ink/55">{facts.filter(Boolean).join(' · ') || '—'}</p>
      {partner.about && <p className="mt-2 line-clamp-3 text-sm text-ink/70">{partner.about}</p>}
      <p className="mt-2 text-[11px] text-emerald-300/80">Approved by the Sankalp admin</p>
      <div className="mt-3">
        {supplier ? (
          <Link to={`/dashboard/materials/suppliers/${partner.supplierId}`} className="inline-flex rounded-lg border border-gold-500/40 px-3 py-1.5 text-xs font-semibold text-gold-400 hover:bg-gold-500/10">
            View materials & prices
          </Link>
        ) : (
          <button type="button" onClick={onToggle} className="rounded-lg border border-gold-500/40 px-3 py-1.5 text-xs font-semibold text-gold-400 hover:bg-gold-500/10">
            {open ? 'Hide' : 'Add to a project'}
          </button>
        )}
      </div>
      <AnimatePresence>{open && <AddToProject partner={partner} projects={projects} onClose={onToggle} />}</AnimatePresence>
    </div>
  )
}

function ProfessionalsPage() {
  const [params, setParams] = useSearchParams()
  const type = TABS.some((t) => t.key === params.get('type')) ? params.get('type') : 'supervisor'
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [projects, setProjects] = useState([])
  const [openId, setOpenId] = useState(null)
  const [lookup, setLookup] = useState({ value: '', busy: false, partner: null, err: '' })

  useEffect(() => {
    apiFetch('/api/projects').then((d) => setProjects(d.projects ?? [])).catch(() => {})
  }, [])

  const load = useCallback(() => {
    setData(null)
    setError('')
    const search = new URLSearchParams({ type, ...(query && { q: query }) })
    apiFetch(`/api/partners?${search}`)
      .then((d) => setData(d.partners ?? []))
      .catch((err) => {
        setData([])
        setError(err.message)
      })
  }, [type, query])
  useEffect(() => {
    load()
  }, [load])

  const findById = async (e) => {
    e.preventDefault()
    const id = normalizePartnerId(lookup.value)
    if (!PARTNER_ID_RE.test(id)) {
      setLookup((l) => ({ ...l, partner: null, err: 'Enter a Sankalp ID such as SV-0001 or CT-0001' }))
      return
    }
    setLookup((l) => ({ ...l, value: id, busy: true, err: '', partner: null }))
    try {
      const d = await apiFetch(`/api/partners/by-id/${id}`)
      setLookup((l) => ({ ...l, busy: false, partner: d.partner }))
      setOpenId(`lookup:${d.partner.id}`)
    } catch (err) {
      setLookup((l) => ({ ...l, busy: false, err: err.message }))
    }
  }

  return (
    <DashboardShell>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader
            onMenuClick={onMenuClick}
            title="Professionals"
            subtitle="Supervisors, contractors and material suppliers approved by the Sankalp admin."
          />

          <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]">
            <div className="flex flex-wrap gap-2">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setParams({ type: t.key }, { replace: true })
                    setOpenId(null)
                  }}
                  className={`rounded-full border px-4 py-2 text-sm font-medium ${type === t.key ? 'border-gold-500/50 bg-gold-500/15 text-gold-300' : 'border-ink/15 text-ink/60 hover:text-ink'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setQuery(q.trim())
              }}
              className="flex gap-2"
            >
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, city, work…" className={`${inputClass} lg:w-64`} aria-label="Search professionals" />
              <button type="submit" className="rounded-lg border border-ink/20 px-3 text-sm text-ink/80 hover:bg-ink/5">Search</button>
            </form>
          </div>

          <form onSubmit={findById} className={`${card} mt-4 flex flex-col gap-2 p-4 sm:flex-row sm:items-end`}>
            <label className="flex-1 text-xs text-ink/60">
              Already have someone's Sankalp ID?
              <input
                value={lookup.value}
                onChange={(e) => setLookup((l) => ({ ...l, value: e.target.value, err: '' }))}
                placeholder="SV-0001 or CT-0001"
                autoCapitalize="characters"
                spellCheck={false}
                className={`${inputClass} mt-1 font-mono`}
              />
            </label>
            <button type="submit" disabled={lookup.busy} className="flex items-center justify-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-60">
              {lookup.busy && <Spinner className="h-3.5 w-3.5" />}
              Find
            </button>
          </form>
          {lookup.err && <p className="mt-2 text-sm text-red-300">{lookup.err}</p>}
          {lookup.partner && (
            <div className="mt-3 max-w-xl">
              <PartnerCard
                partner={lookup.partner}
                projects={projects}
                open={openId === `lookup:${lookup.partner.id}`}
                onToggle={() => setOpenId((o) => (o === `lookup:${lookup.partner.id}` ? null : `lookup:${lookup.partner.id}`))}
              />
            </div>
          )}

          {error && <p className="mt-5 text-sm text-red-300">{error}</p>}
          {data === null ? (
            <div className="mt-16 flex justify-center"><Spinner className="h-6 w-6 text-ink/40" /></div>
          ) : data.length === 0 ? (
            <div className="mt-12 text-center text-sm text-ink/45">
              <p>{query ? 'Nobody matches that search.' : `No approved ${TABS.find((t) => t.key === type).label.toLowerCase()} yet.`}</p>
              <p className="mt-1 text-xs">Professionals appear here once they apply and the admin approves them.</p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.map((p) => (
                <PartnerCard key={p.id} partner={p} projects={projects} open={openId === p.id} onToggle={() => setOpenId((o) => (o === p.id ? null : p.id))} />
              ))}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  )
}

export default ProfessionalsPage
