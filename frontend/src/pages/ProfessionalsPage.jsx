import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { apiFetch } from '../utils/api.js'
import { normalizePartnerId, PARTNER_ID_RE } from '../utils/partners.js'
import { Avatar, buttonClass, cx } from '../components/app/ui.jsx'
import { CheckCircleIcon } from '../components/contractors/contractorIcons.jsx'

const TABS = [
  { key: 'supervisor', label: 'Supervisors' },
  { key: 'contractor', label: 'Contractors' },
  { key: 'supplier', label: 'Material suppliers' },
]
const card = 'app-card p-5'
const inputClass =
  'h-9 w-full rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-3 text-[13.5px] text-ink outline-none placeholder:text-ink/40 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20'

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
  const details = supplier
    ? [['City', partner.city], ['Delivery', partner.deliveryAvailable ? 'Delivers to site' : 'Pick-up only']]
    : [
        ['Trade', partner.trade],
        ['Experience', partner.experienceYears != null ? `${partner.experienceYears} yr${partner.experienceYears === 1 ? '' : 's'}` : null],
        ['Qualification', partner.qualification],
        ['City', partner.city],
      ].filter(([, v]) => v)
  const roleWord = { supervisor: 'Supervisor', contractor: 'Contractor', supplier: 'Supplier' }[partner.type] || 'Professional'
  return (
    <div className={cx(card, 'flex flex-col')}>
      <div className="flex items-start gap-3">
        <Avatar name={supplier ? partner.businessName : partner.fullName} size={42} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-ink">{supplier ? partner.businessName : partner.fullName}</p>
          <p className="truncate text-[12.5px] text-ink/55">
            {supplier ? `Owner: ${partner.fullName}` : partner.companyName || roleWord}
          </p>
        </div>
        <span className="shrink-0 rounded-md border border-[var(--app-line-strong)] bg-navy-950/60 px-2 py-1 text-right leading-none">
          <span className="block text-[9.5px] font-medium uppercase tracking-wider text-ink/45">{roleWord} ID</span>
          <span className="mt-0.5 block font-mono text-[12.5px] font-semibold text-ink">{partner.partnerId}</span>
        </span>
      </div>
      {details.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[var(--app-line)] pt-3.5">
          {details.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[11.5px] text-ink/45">{k}</dt>
              <dd className="truncate text-[13px] font-medium text-ink/85">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {partner.about && <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-ink/65">{partner.about}</p>}
      <div className="mt-4 flex flex-1 items-end justify-between gap-3">
        <span className="flex items-center gap-1.5 text-[12px] font-medium text-emerald-400">
          <CheckCircleIcon className="h-3.5 w-3.5" />
          Approved by Sankalp admin
        </span>
        {supplier ? (
          <Link to={`/dashboard/materials/suppliers/${partner.supplierId}`} className={buttonClass('secondary', 'sm')}>
            Materials & prices
          </Link>
        ) : (
          <button type="button" onClick={onToggle} aria-expanded={open} className={buttonClass(open ? 'ghost' : 'secondary', 'sm')}>
            {open ? 'Cancel' : 'Add to a project'}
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
            title="Professionals"
            subtitle="Supervisors, contractors and material suppliers who applied to Sankalp and were approved by the admin."
          />

          <div className="flex flex-col gap-3 border-b border-[var(--app-line)] lg:flex-row lg:items-end lg:justify-between">
            <div role="tablist" aria-label="Professional type" className="-mb-px flex gap-1 overflow-x-auto">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setParams({ type: t.key }, { replace: true })
                    setOpenId(null)
                  }}
                  role="tab"
                  aria-selected={type === t.key}
                  className={`shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[13.5px] font-medium transition-colors ${type === t.key ? 'border-gold-500 text-ink' : 'border-transparent text-ink/55 hover:text-ink'}`}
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
              className="flex gap-2 pb-3"
            >
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, city, work…" className={`${inputClass} lg:w-64`} aria-label="Search professionals" />
              <button type="submit" className={buttonClass('secondary')}>Search</button>
            </form>
          </div>

          <form onSubmit={findById} className="app-hatch mt-4 rounded-xl border border-dashed border-[var(--app-line-strong)] p-4">
            <label htmlFor="partner-id-lookup" className="block text-[13px] font-medium text-ink/80">
              Have someone's Sankalp ID? Look them up directly
            </label>
            <div className="mt-2 flex max-w-md gap-2">
              <input
                id="partner-id-lookup"
                value={lookup.value}
                onChange={(e) => setLookup((l) => ({ ...l, value: e.target.value, err: '' }))}
                placeholder="SV-0001 or CT-0001"
                autoCapitalize="characters"
                spellCheck={false}
                className={`${inputClass} font-mono uppercase placeholder:font-sans placeholder:normal-case`}
              />
              <button type="submit" disabled={lookup.busy} className={buttonClass('primary')}>
                {lookup.busy && <Spinner className="h-3.5 w-3.5" />}
                Find
              </button>
            </div>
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
            <div className="app-card mt-5 px-6 py-12 text-center text-sm text-ink/55">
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
