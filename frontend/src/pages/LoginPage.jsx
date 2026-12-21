import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { motion } from 'framer-motion'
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

/** Homeowner / Supervisor / Contractor / Supplier. Partners sign in with their Sankalp ID. */
function PortalTabs({ value, onChange }) {
  return (
    <div role="tablist" aria-label="Sign in as" className="grid grid-cols-2 gap-1 rounded-xl border border-ink/10 bg-navy-900/60 p-1 sm:grid-cols-4">
      {PORTALS.map((p) => {
        const active = p.key === value
        return (
          <button
            key={p.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(p.key)}
            className={`relative rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${
              active ? 'text-charcoal' : 'text-ink/60 hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId="portal-tab"
                className="absolute inset-0 rounded-lg bg-gold-500"
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            )}
            <span className="relative">{p.label}</span>
          </button>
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
        <PortalTabs value={portal} onChange={switchPortal} />

        {formError && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300"
            role="alert"
          >
            <p>{formError}</p>
            {suggestPortal && (
              <button
                type="button"
                onClick={() => switchPortal(suggestPortal)}
                className="mt-1.5 font-semibold text-gold-300 underline underline-offset-2 hover:text-gold-200"
              >
                Switch to the {portalOf(suggestPortal).label} tab
              </button>
            )}
          </motion.div>
        )}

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
          className="group relative mt-2 flex items-center justify-center gap-2 overflow-hidden rounded-lg bg-gold-500 py-2.5 text-sm font-semibold text-charcoal transition-all duration-300 hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {status === 'submitting' && <Spinner className="h-4 w-4" />}
          {status === 'submitting' ? t('auth.login.submitting') : byId ? `Sign in as ${current.label.toLowerCase()}` : t('auth.login.submit')}
        </button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
