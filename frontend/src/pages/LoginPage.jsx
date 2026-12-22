import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, CircleCheck, Hammer, HardHat, House, Store } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import FormField from '../components/FormField.jsx'
import PasswordToggle from '../components/PasswordToggle.jsx'
import Spinner from '../components/Spinner.jsx'
import { Magnetic } from '../components/fx/interactive.jsx'
import { validateLogin } from '../utils/validators.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useTranslation } from '../i18n/index.js'
import { apiFetch } from '../lib/api.js'
import { roleHome } from '../utils/roleHome.js'
import { isPartnerPortal, normalizePartnerId, PARTNER_ID_RE, PORTALS, portalOf } from '../utils/partners.js'

// What each kind of account is, in plain words, with a picture-like icon.
const PORTAL_LOOK = {
  homeowner: { icon: House, hint: 'Building or renovating my home' },
  supervisor: { icon: HardHat, hint: 'I run construction sites' },
  contractor: { icon: Hammer, hint: 'I do the work on site' },
  supplier: { icon: Store, hint: 'I sell building materials' },
}

const RAYS = Array.from({ length: 8 }, (_, i) => (Math.PI * 2 * i) / 8)

/**
 * Homeowner / Supervisor / Contractor / Supplier, each in its own colour.
 * Picking one slides the highlight across, ripples from where you clicked
 * and throws sparks from its icon. Partners sign in with their Sankalp ID.
 */
function PortalOptions({ value, onChange }) {
  const refs = useRef([])
  const [ripple, setRipple] = useState(null)

  const choose = (key, el, e) => {
    const r = el.getBoundingClientRect()
    // Keyboard picks have no pointer position: use the middle of the card.
    const x = e && e.clientX ? e.clientX : r.left + r.width / 2
    const y = e && e.clientY ? e.clientY : r.top + r.height / 2
    setRipple({ key, x: x - r.left, y: y - r.top, id: Date.now() })
    onChange(key, { x, y, id: Date.now() })
  }
  const move = (e, i) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = (i + step + PORTALS.length) % PORTALS.length
    choose(PORTALS[next].key, refs.current[next])
    refs.current[next]?.focus()
  }
  const glow = (e) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty('--gx', `${e.clientX - r.left}px`)
    el.style.setProperty('--gy', `${e.clientY - r.top}px`)
  }

  return (
    <div role="radiogroup" aria-label="Sign in as" className="grid grid-cols-2 gap-2.5">
      {PORTALS.map((p, i) => {
        const active = p.key === value
        const { icon: Icon, hint } = PORTAL_LOOK[p.key]
        return (
          <motion.button
            key={p.key}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            data-role={p.key}
            onClick={(e) => !active && choose(p.key, e.currentTarget, e)}
            onKeyDown={(e) => move(e, i)}
            onPointerMove={glow}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24, delay: 0.25 + i * 0.07 }}
            className={`role-theme spot-card relative flex min-h-[4.9rem] items-start gap-3 overflow-hidden rounded-2xl border p-3 text-left outline-none transition-[border-color,background-color] duration-300 focus-visible:ring-2 focus-visible:ring-[color:var(--role-a)] ${
              active ? 'border-[color:var(--role-a)]' : 'border-ink/10 bg-ink/[0.025] hover:border-[color:color-mix(in_oklab,var(--role-a)_45%,transparent)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId="portal-option"
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl"
                style={{
                  background: 'linear-gradient(135deg, color-mix(in oklab, var(--role-a) 22%, transparent), color-mix(in oklab, var(--role-b) 10%, transparent))',
                  boxShadow: '0 14px 34px -14px var(--role-a), inset 0 1px 0 color-mix(in oklab, var(--role-a) 40%, transparent)',
                }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              />
            )}
            <AnimatePresence>
              {ripple?.key === p.key && (
                <motion.span
                  key={ripple.id}
                  aria-hidden="true"
                  className="pointer-events-none absolute h-10 w-10 rounded-full"
                  style={{ left: ripple.x - 20, top: ripple.y - 20, background: 'radial-gradient(circle, var(--role-a), transparent 70%)' }}
                  initial={{ scale: 0, opacity: 0.75 }}
                  animate={{ scale: 9, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                />
              )}
            </AnimatePresence>
            <span className="relative shrink-0">
              <motion.span
                key={active ? 'on' : 'off'}
                initial={active ? { scale: 0.5, rotate: -40 } : false}
                animate={active ? { scale: [0.5, 1.28, 0.94, 1], rotate: [-40, 14, -6, 0] } : { scale: 1, rotate: 0 }}
                transition={{ duration: 0.75, ease: 'easeOut' }}
                className="flex h-10 w-10 items-center justify-center rounded-xl transition-[background,color] duration-300"
                style={
                  active
                    ? { background: 'linear-gradient(135deg, var(--role-a), var(--role-b))', color: 'var(--role-on)', boxShadow: '0 8px 22px -8px var(--role-a)' }
                    : { background: 'color-mix(in oklab, var(--role-a) 13%, transparent)', color: 'var(--role-ink)' }
                }
              >
                <Icon className="h-5 w-5" strokeWidth={1.9} />
              </motion.span>
              {/* sparks from the icon when it is picked */}
              {active &&
                RAYS.map((angle, k) => (
                  <motion.span
                    key={`${ripple?.id ?? 0}-${k}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full"
                    style={{ background: k % 2 ? 'var(--role-b)' : 'var(--role-a)' }}
                    initial={{ x: -3, y: -3, opacity: 0, scale: 1 }}
                    animate={{ x: Math.cos(angle) * 34 - 3, y: Math.sin(angle) * 34 - 3, opacity: [0, 1, 0], scale: [1, 1.2, 0.3] }}
                    transition={{ duration: 0.7, ease: 'easeOut', delay: 0.05 }}
                  />
                ))}
            </span>
            <span className="relative min-w-0 pr-4">
              <span className="block text-[14px] font-semibold text-ink">{p.label}</span>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-ink/55">{hint}</span>
            </span>
            <AnimatePresence>
              {active && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0, opacity: 0, rotate: -90 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22, delay: 0.1 }}
                  className="absolute right-2.5 top-2.5"
                  style={{ color: 'var(--role-ink)' }}
                >
                  <CircleCheck className="h-4 w-4" strokeWidth={2.2} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        )
      })}
    </div>
  )
}

/** Swaps words with a short blur-and-slide whenever `k` changes. */
function Swap({ k, children, className = '' }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={k}
        className={`inline-block ${className}`}
        initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  )
}

function LoginPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { setSession } = useAuth()
  const { t } = useTranslation()
  const portal = portalOf(params.get('as')).key
  const byId = isPartnerPortal(portal)
  const [form, setForm] = useState({ email: '', password: '' })
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState('idle') // idle | submitting | error
  const [formError, setFormError] = useState('')
  const [suggestPortal, setSuggestPortal] = useState(null)
  const [burst, setBurst] = useState(null)

  const switchPortal = (key, from) => {
    if (key === portal) return
    if (from) setBurst(from)
    setParams(key === 'homeowner' ? {} : { as: key }, { replace: true })
    setForm((prev) => ({ ...prev, email: '' }))
    setErrors({})
    setTouched({})
    setFormError('')
    setSuggestPortal(null)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev))
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
  }

  const current = portalOf(portal)

  const validate = () => {
    if (!byId) return validateLogin(form)
    const errs = {}
    const id = normalizePartnerId(form.email)
    if (!PARTNER_ID_RE.test(id)) errs.email = `Enter your Sankalp ID, for example ${portalOf(portal).prefix}-0001`
    if (!form.password) errs.password = 'Enter your password'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (status === 'submitting') return

    const validationErrors = validate()
    setErrors(validationErrors)
    setTouched({ email: true, password: true })
    setFormError('')
    setSuggestPortal(null)

    if (Object.keys(validationErrors).length > 0) return

    // The ID's prefix says which tab it belongs to (SV- supervisor, CT- contractor, MS- supplier).
    const idTab = byId ? PORTALS.find((p) => p.prefix && normalizePartnerId(form.email).startsWith(`${p.prefix}-`)) : null
    if (idTab && idTab.key !== portal) {
      setFormError(`${idTab.prefix}- is a ${idTab.label.toLowerCase()} ID. ${current.label} IDs start with ${current.prefix}-.`)
      setSuggestPortal(idTab.key)
      setStatus('error')
      return
    }

    setStatus('submitting')
    try {
      const identifier = byId ? normalizePartnerId(form.email) : form.email
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: identifier, password: form.password, remember, portal }),
      })
      setSession(data.user)
      navigate(roleHome(data.user.role))
    } catch (err) {
      // Unverified account: continue on the sign-up page's verification step.
      if (err.status === 403 && err.errors?.verificationRequired) {
        navigate('/signup', { state: { verifyEmail: err.errors.verificationRequired } })
        return
      }
      // Right password, wrong tab: offer the right one.
      if (err.errors?.portal && err.errors.portal !== portal) setSuggestPortal(err.errors.portal)
      const { portal: _ignored, ...fieldErrors } = err.errors ?? {}
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors)
      setFormError(err.message || (byId ? 'Invalid Sankalp ID or password' : 'Invalid email or password'))
      setStatus('error')
    }
  }

  return (
    <AuthLayout
      role={portal}
      onRoleChange={(key) => switchPortal(key)}
      burst={burst}
      title={t('auth.login.title')}
      subtitle={<Swap k={portal}>{byId ? current.blurb : t('auth.login.subtitle')}</Swap>}
      footer={
        <Swap k={byId ? portal : 'homeowner'}>
          {byId ? (
            <>
              Not approved yet?{' '}
              <Link to={`/apply?type=${portal}`} className="font-medium text-[color:var(--role-ink)] underline-offset-4 hover:underline">
                Apply as a {portal === 'supplier' ? 'material supplier' : current.label.toLowerCase()}
              </Link>
            </>
          ) : (
            <>
              {t('auth.login.newToSankalp')}{' '}
              <Link to="/signup" className="font-medium text-[color:var(--role-ink)] underline-offset-4 hover:underline">
                {t('auth.login.createAccount')}
              </Link>
            </>
          )}
        </Swap>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <PortalOptions value={portal} onChange={switchPortal} />

        {formError && (
          <motion.div
            key={formError}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, x: [0, -7, 7, -4, 4, 0] }}
            transition={{ duration: 0.3, x: { duration: 0.42, delay: 0.05 } }}
            className="rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2.5 text-sm text-red-300"
            role="alert"
          >
            <p>{formError}</p>
            {suggestPortal && (
              <button
                type="button"
                onClick={() => switchPortal(suggestPortal)}
                className="mt-1.5 font-semibold text-[color:var(--role-ink)] underline underline-offset-2"
              >
                Sign in as {portalOf(suggestPortal).label.toLowerCase()} instead
              </button>
            )}
          </motion.div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={byId ? `id-${portal}` : 'email'}
            style={{ transformPerspective: 700 }}
            initial={{ opacity: 0, rotateX: -80, y: -8 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: 80, y: 8 }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
          >
        {byId ? (
          <FormField
            key="partnerId"
            id="email"
            label="Sankalp ID"
            type="text"
            value={form.email}
            onChange={handleChange}
            onBlur={(e) => {
              handleBlur(e)
              setForm((prev) => ({ ...prev, email: normalizePartnerId(prev.email) }))
            }}
            error={touched.email ? errors.email : ''}
            placeholder={`${current.prefix}-0001`}
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
            hint={touched.email && errors.email ? undefined : 'The ID the admin emailed you when your application was approved.'}
          />
        ) : (
          <FormField
            key="email"
            id="email"
            label={t('auth.login.email')}
            type="email"
            value={form.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={touched.email ? errors.email : ''}
            placeholder="you@example.com"
            autoComplete="email"
          />
        )}
          </motion.div>
        </AnimatePresence>
        <FormField
          id="password"
          label={t('auth.login.password')}
          type={showPassword ? 'text' : 'password'}
          value={form.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.password ? errors.password : ''}
          placeholder={t('auth.login.password')}
          autoComplete="current-password"
          rightElement={
            <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} label="password" />
          }
        />

        <div className="flex items-center justify-between text-sm">
          <label htmlFor="remember" className="flex items-center gap-2 text-ink/60">
            <input
              id="remember"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-ink/20 bg-navy-900"
            />
            {t('auth.login.rememberMe')}
          </label>
          <Link to={byId ? `/forgot-password?as=${portal}` : '/forgot-password'} className="text-[color:var(--role-ink)] underline-offset-4 hover:underline">
            {t('auth.login.forgotPassword')}
          </Link>
        </div>

        <Magnetic strength={0.12} className="mt-2 block! w-full">
          <button
            type="submit"
            disabled={status === 'submitting'}
            className="role-button btn-shine group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-sm font-semibold transition-transform duration-200 hover:scale-[1.015] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {status === 'submitting' && <Spinner className="h-4 w-4" />}
            <Swap k={status === 'submitting' ? 'busy' : portal}>
              {status === 'submitting' ? t('auth.login.submitting') : byId ? `Sign in as ${current.label.toLowerCase()}` : t('auth.login.submit')}
            </Swap>
            {status !== 'submitting' && <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />}
          </button>
        </Magnetic>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
