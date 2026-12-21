import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleCheck, Hammer, HardHat, House, Store } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import FormField from '../components/FormField.jsx'
import PasswordToggle from '../components/PasswordToggle.jsx'
import Spinner from '../components/Spinner.jsx'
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

/** Homeowner / Supervisor / Contractor / Supplier. Partners sign in with their Sankalp ID. */
function PortalOptions({ value, onChange }) {
  const refs = useRef([])
  const move = (e, i) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = (i + step + PORTALS.length) % PORTALS.length
    onChange(PORTALS[next].key)
    refs.current[next]?.focus()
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
            onClick={() => onChange(p.key)}
            onKeyDown={(e) => move(e, i)}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className={`relative flex min-h-[4.75rem] items-start gap-3 rounded-2xl border p-3 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-gold-500/60 ${
              active ? 'border-gold-500/70' : 'border-ink/10 bg-ink/[0.02] hover:border-gold-500/35'
            }`}
          >
            {active && (
              <motion.span
                layoutId="portal-option"
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-gold-500/[0.11] shadow-[0_10px_30px_-12px_rgba(217,162,62,0.55)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <span
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
                active ? 'bg-gold-500 text-charcoal' : 'bg-ink/[0.07] text-ink/60'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.9} />
            </span>
            <span className="relative min-w-0 pr-4">
              <span className="block text-[14px] font-semibold text-ink">{p.label}</span>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-ink/55">{hint}</span>
            </span>
            <AnimatePresence>
              {active && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="absolute right-2.5 top-2.5 text-gold-400"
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

  const switchPortal = (key) => {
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
      title={t('auth.login.title')}
      subtitle={byId ? current.blurb : t('auth.login.subtitle')}
      footer={
        byId ? (
          <>
            Not approved yet?{' '}
            <Link to={`/apply?type=${portal}`} className="font-medium text-gold-400 hover:text-gold-300">
              Apply as a {portal === 'supplier' ? 'material supplier' : current.label.toLowerCase()}
            </Link>
          </>
        ) : (
          <>
            {t('auth.login.newToSankalp')}{' '}
            <Link to="/signup" className="font-medium text-gold-400 hover:text-gold-300">
              {t('auth.login.createAccount')}
            </Link>
          </>
        )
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
                className="mt-1.5 font-semibold text-gold-300 underline underline-offset-2 hover:text-gold-200"
              >
                Sign in as {portalOf(suggestPortal).label.toLowerCase()} instead
              </button>
            )}
          </motion.div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={byId ? 'id' : 'email'}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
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
              className="h-4 w-4 rounded border-ink/20 bg-navy-900 accent-gold-500"
            />
            {t('auth.login.rememberMe')}
          </label>
          <Link to={byId ? `/forgot-password?as=${portal}` : '/forgot-password'} className="text-gold-400 hover:text-gold-300">
            {t('auth.login.forgotPassword')}
          </Link>
        </div>

        <button
          type="submit"
          disabled={status === 'submitting'}
          className="btn-shine group relative mt-2 flex h-11 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gold-500 text-sm font-semibold text-charcoal shadow-[0_12px_28px_-12px_rgba(217,162,62,0.8)] transition-all duration-300 hover:bg-gold-400 hover:shadow-[0_16px_34px_-12px_rgba(217,162,62,0.95)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {status === 'submitting' && <Spinner className="h-4 w-4" />}
          {status === 'submitting' ? t('auth.login.submitting') : byId ? `Sign in as ${current.label.toLowerCase()}` : t('auth.login.submit')}
        </button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
