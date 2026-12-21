import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import AuthLayout from '../components/AuthLayout.jsx'
import FormField from '../components/FormField.jsx'
import PasswordToggle from '../components/PasswordToggle.jsx'
import Spinner from '../components/Spinner.jsx'
import { validateSignUp } from '../utils/validators.js'
import { useTranslation } from '../i18n/index.js'
import { useAuth } from '../context/AuthContext.jsx'
import { apiFetch } from '../lib/api.js'
import { roleHome } from '../utils/roleHome.js'

const RESEND_COOLDOWN = 60

const initialForm = {
  fullName: '',
  username: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
}

// Seconds-remaining countdown used for the OTP resend button.
function useCountdown() {
  const [seconds, setSeconds] = useState(0)
  const timer = useRef(null)
  const start = (s) => {
    clearInterval(timer.current)
    setSeconds(s)
    timer.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer.current)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }
  useEffect(() => () => clearInterval(timer.current), [])
  return [seconds, start]
}

function SignUpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const { setSession } = useAuth()
  // Arriving from login with an unverified account jumps straight to the code step.
  const pendingEmail = location.state?.verifyEmail || ''
  const [form, setForm] = useState({ ...initialForm, email: pendingEmail })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [step, setStep] = useState(pendingEmail ? 'verify' : 'details') // details | verify | success
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState(pendingEmail ? 'Your email isn\'t verified yet. Request a code below, then enter it to activate your account.' : '')
  const [otp, setOtp] = useState('')
  const [cooldown, startCooldown] = useCountdown()

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev))
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (busy) return

    const validationErrors = validateSignUp(form)
    setErrors(validationErrors)
    setTouched({ fullName: true, username: true, phone: true, email: true, password: true, confirmPassword: true })
    setFormError('')

    if (Object.keys(validationErrors).length > 0) return

    setBusy(true)
    try {
      const data = await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(form) })
      setNotice(data.message)
      startCooldown(data.resendAfterSeconds ?? RESEND_COOLDOWN)
      setStep('verify')
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length) setErrors(err.errors)
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!/^\d{6}$/.test(otp)) {
      setFormError('Enter the 6-digit verification code sent to your email.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const data = await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, otp }),
      })
      setSession(data.user)
      setStep('success')
      setTimeout(() => navigate(roleHome(data.user.role)), 900)
    } catch (err) {
      setFormError(err.message || 'Invalid or expired verification code.')
    } finally {
      setBusy(false)
    }
  }

  const handleResend = async () => {
    if (cooldown > 0 || busy) return
    setFormError('')
    try {
      const data = await apiFetch('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: form.email }),
      })
      setNotice(data.message)
      setOtp('')
      startCooldown(data.resendAfterSeconds ?? RESEND_COOLDOWN)
    } catch (err) {
      const wait = Number(err.errors?.retryAfter)
      if (wait > 0) startCooldown(wait)
      setFormError(err.message || 'Unable to resend code.')
    }
  }

  return (
    <AuthLayout
      title={t('auth.signup.title')}
      subtitle={t('auth.signup.subtitle')}
      footer={
        <>
          {t('auth.signup.alreadyHaveAccount')}{' '}
          <Link to="/login" className="font-medium text-gold-400 hover:text-gold-300">
            {t('auth.signup.signIn')}
          </Link>
          <span className="mt-2 block text-xs">
            Supervisor, contractor or material supplier?{' '}
            <Link to="/apply" className="font-medium text-gold-400 hover:text-gold-300">
              Apply here
            </Link>
          </span>
        </>
      }
    >
      <AnimatePresence mode="wait">
        {step === 'success' ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-3 py-6 text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-500/15 text-gold-400"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </motion.div>
            <p className="font-display text-lg font-semibold text-ink">{t('auth.signup.successTitle')}</p>
            <p className="text-sm text-ink/60">{t('auth.signup.successSubtitle')}</p>
          </motion.div>
        ) : step === 'verify' ? (
          <motion.form
            key="verify"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onSubmit={handleVerify}
            noValidate
            className="flex flex-col gap-4"
          >
            {formError && <p className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300" role="alert">{formError}</p>}
            {!formError && notice && (
              <p className="rounded-lg border border-gold-400/30 bg-gold-400/10 px-3 py-2 text-sm text-ink/80" role="status">{notice}</p>
            )}
            <p className="text-sm text-ink/60">
              Enter the 6-digit code sent to <span className="font-medium text-ink">{form.email}</span>. It expires in 5 minutes.
            </p>
            <FormField
              id="otp"
              label="Email verification code"
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              autoComplete="one-time-code"
            />
            <button type="submit" disabled={busy} className="group relative mt-2 flex items-center justify-center gap-2 overflow-hidden rounded-lg bg-gold-500 py-2.5 text-sm font-semibold text-charcoal transition-all duration-300 hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-70">
              {busy && <Spinner className="h-4 w-4" />}
              Verify email
            </button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => { setStep('details'); setFormError(''); setNotice('') }}
                className="text-ink/60 hover:text-ink"
              >
                Change details
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0}
                className="text-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:text-ink/40"
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </motion.form>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-4"
          >
            {formError && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300"
                role="alert"
              >
                {formError}
              </motion.p>
            )}

            <FormField
              id="fullName"
              label={t('auth.signup.fullName')}
              value={form.fullName}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.fullName ? errors.fullName : ''}
              placeholder={t('auth.signup.fullName')}
              autoComplete="name"
            />
            <FormField
              id="phone"
              label={`${t('auth.signup.phone')} (optional)`}
              type="tel"
              value={form.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.phone ? errors.phone : ''}
              placeholder="+91 98765 43210"
              autoComplete="tel"
            />
            <FormField
              id="username"
              label="Username"
              value={form.username}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.username ? errors.username : ''}
              placeholder="your_username"
              autoComplete="username"
            />
            <FormField
              id="email"
              label={t('auth.signup.email')}
              type="email"
              value={form.email}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.email ? errors.email : ''}
              placeholder="you@example.com"
              autoComplete="email"
            />
            <FormField
              id="password"
              label={t('auth.signup.password')}
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.password ? errors.password : ''}
              placeholder={t('auth.signup.password')}
              autoComplete="new-password"
              hint={touched.password && errors.password ? undefined : t('auth.signup.passwordHint')}
              rightElement={
                <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} label="password" />
              }
            />
            <FormField
              id="confirmPassword"
              label={t('auth.signup.confirmPassword')}
              type={showConfirm ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.confirmPassword ? errors.confirmPassword : ''}
              placeholder={t('auth.signup.confirmPassword')}
              autoComplete="new-password"
              rightElement={
                <PasswordToggle visible={showConfirm} onToggle={() => setShowConfirm((v) => !v)} label="confirm password" />
              }
            />

            <button
              type="submit"
              disabled={busy}
              className="group relative mt-2 flex items-center justify-center gap-2 overflow-hidden rounded-lg bg-gold-500 py-2.5 text-sm font-semibold text-charcoal transition-all duration-300 hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {busy && <Spinner className="h-4 w-4" />}
              {busy ? t('auth.signup.submitting') : t('auth.signup.submit')}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthLayout>
  )
}

export default SignUpPage
