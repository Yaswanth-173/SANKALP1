// Supervisors, contractors and material suppliers ("partners") apply, an admin
// approves them, and approval gives them a Sankalp ID they sign in with.

/** Tabs on the sign-in page. `homeowner` also covers admins (they sign in by email). */
export const PORTALS = [
  { key: 'homeowner', label: 'Homeowner', blurb: 'Sign in with your email or username.' },
  { key: 'supervisor', label: 'Supervisor', prefix: 'SV', blurb: 'Sign in with your supervisor ID (SV-…).' },
  { key: 'contractor', label: 'Contractor', prefix: 'CT', blurb: 'Sign in with your contractor ID (CT-…).' },
  { key: 'supplier', label: 'Supplier', prefix: 'MS', blurb: 'Sign in with your material supplier ID (MS-…).' },
]

export const PARTNER_TYPES = [
  {
    key: 'supervisor',
    label: 'Supervisor',
    prefix: 'SV',
    pitch: 'Oversee construction sites: post progress, track budgets and guide contractors for homeowners.',
  },
  {
    key: 'contractor',
    label: 'Contractor',
    prefix: 'CT',
    pitch: 'Get assigned to home projects and update your tasks and progress from the site.',
  },
  {
    key: 'supplier',
    label: 'Material supplier',
    prefix: 'MS',
    pitch: 'List your materials, prices and stock, and receive order requests from homeowners.',
  },
]

export const PARTNER_LABEL = { supervisor: 'Supervisor', contractor: 'Contractor', supplier: 'Material supplier' }

export const portalOf = (key) => PORTALS.find((p) => p.key === key) ?? PORTALS[0]
export const isPartnerPortal = (key) => key === 'supervisor' || key === 'contractor' || key === 'supplier'

/** "ct 0001" / "ct0001" -> "CT-0001". Leaves anything else for the server to reject clearly. */
export function normalizePartnerId(value) {
  const v = String(value ?? '').replace(/\s+/g, '').toUpperCase()
  const m = v.match(/^(SV|CT|MS)-?(\d{4,})$/)
  return m ? `${m[1]}-${m[2]}` : v
}

export const PARTNER_ID_RE = /^(SV|CT|MS)-\d{4,}$/

/** Mirrors CONTRACTOR_TRADES in backend/src/validators/auth.validators.js. */
export const CONTRACTOR_TRADES = [
  'Full house construction',
  'Civil & masonry',
  'Electrical',
  'Plumbing',
  'Carpentry & woodwork',
  'Painting',
  'Tiling & flooring',
  'Interior design',
  'Fabrication & welding',
  'Waterproofing',
  'Other',
]
