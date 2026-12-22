import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import AuthLayout from '../components/AuthLayout.jsx'
import FormField from '../components/FormField.jsx'
import PasswordToggle from '../components/PasswordToggle.jsx'
import Spinner from '../components/Spinner.jsx'
import { apiFetch } from '../lib/api.js'
import { STATE_CITIES } from '../data/indianCities.js'
import { forwardGeocode } from '../utils/geoSearch.js'
import { CONTRACTOR_TRADES, PARTNER_LABEL, PARTNER_TYPES } from '../utils/partners.js'

const RESEND_COOLDOWN = 60
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+91[\s-]?)?[6-9]\d{9}$/
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/

const inputClass =
  'w-full rounded-lg border border-ink/15 bg-navy-900/60 px-4 py-2.5 text-sm text-ink outline-none transition-all duration-200 focus:border-gold-500/70 focus:bg-navy-900 focus:ring-2 focus:ring-gold-500/20'
const labelClass = 'mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink/60'

const EMPTY = {
  fullName: '', email: '', phone: '', password: '', confirmPassword: '', state: '', city: '', about: '',
  experienceYears: '', qualification: '', trade: '', companyName: '',
  businessName: '', supplierType: '', gstNumber: '', address: '', district: '', pincode: '',
  deliveryAvailable: false, deliveryRadiusKm: '',
}

function SelectField({ id, label, value, onChange, error, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <select id={id} name={id} value={value} onChange={onChange} aria-invalid={Boolean(error)} className={`${inputClass} ${error ? 'border-red-400/60' : ''}`}>
        {children}
      </select>
      {error ? <p className="mt-1.5 text-xs text-red-300">{error}</p> : hint ? <p className="mt-1.5 text-xs text-ink/40">{hint}</p> : null}
    </div>
  )
}

function validate(type, f, coords) {
  const e = {}
  if (f.fullName.trim().length < 2) e.fullName = 'Enter your full name'
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address'
  if (!PHONE_RE.test(f.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a valid Indian mobile number'
  if (!f.state) e.state = 'Choose your state'
  if (!f.city) e.city = 'Choose your city'
  if (!PASSWORD_RE.test(f.password)) e.password = 'At least 8 characters, with a letter and a number'
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match'
  if (type !== 'supplier') {
    const years = Number(f.experienceYears)
    if (f.experienceYears === '' || !Number.isInteger(years) || years < 0 || years > 60) e.experienceYears = 'Enter your years of experience (0-60)'
  }
  if (type === 'contractor' && !f.trade) e.trade = 'Choose the kind of work you do'
  if (type === 'supplier') {
    if (f.businessName.trim().length < 2) e.businessName = 'Enter your business name'
    if (f.address.trim().length < 3) e.address = 'Enter your shop address'
    if (f.gstNumber && !GSTIN_RE.test(f.gstNumber.trim().toUpperCase())) e.gstNumber = 'Enter a valid 15-character GSTIN, or leave it empty'
    if (f.pincode && !/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Enter a 6-digit pincode, or leave it empty'
    if (f.deliveryAvailable && f.deliveryRadiusKm !== '' && !(Number(f.deliveryRadiusKm) >= 0)) e.deliveryRadiusKm = 'Enter a distance in km'
    if (coords === 'failed') e.location = 'We could not find that address on the map. Use "Use my current location" instead.'
  }
  return e
}

/** Only the fields the API expects for this type. */
function payloadFor(type, f, coords) {
  const base = {
    type,
    fullName: f.fullName.trim(),
    email: f.email.trim(),
    phone: f.phone,
    password: f.password,
    confirmPassword: f.confirmPassword,
    state: f.state,
    city: f.city,
    about: f.about,
  }
  if (type === 'supervisor') return { ...base, experienceYears: Number(f.experienceYears), qualification: f.qualification }
  if (type === 'contractor') return { ...base, experienceYears: Number(f.experienceYears), trade: f.trade, companyName: f.companyName }
  return {
    ...base,
    businessName: f.businessName,
    supplierType: f.supplierType,
    gstNumber: f.gstNumber.trim().toUpperCase(),
    address: f.address,
    district: f.district,
    pincode: f.pincode,
    latitude: coords.lat,
    longitude: coords.lng,
    deliveryAvailable: f.deliveryAvailable,
    deliveryRadiusKm: f.deliveryAvailable ? f.deliveryRadiusKm : '',
  }
}

function ApplyPage() {
  const [params, setParams] = useSearchParams()
  const initialType = PARTNER_TYPES.some((t) => t.key === params.get('type')) ? params.get('type') : null
  const [type, setType] = useState(initialType)
  const [step, setStep] = useState(initialType ? 'details' : 'type') // type | details | verify | done
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [gps, setGps] = useState(null) // { lat, lng } from the browser
  const [locating, setLocating] = useState(false)
  const [otp, setOtp] = useState('')
  const [notice, setNotice] = useState('')
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const set = (name) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [name]: value, ...(name === 'state' ? { city: '' } : {}) }))
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev))
  }

  const chooseType = (key) => {
    setType(key)
    setParams({ type: key }, { replace: true })
    setErrors({})
    setFormError('')
    setStep('details')
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setErrors((p) => ({ ...p, location: 'Location is not available in this browser.' }))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setErrors((p) => ({ ...p, location: undefined }))
        setLocating(false)
      },
      () => {
        setErrors((p) => ({ ...p, location: 'Location permission was denied. We will place your shop from the address instead.' }))
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const submitDetails = async (e) => {
    e.preventDefault()
    if (busy) return
    setFormError('')
    let coords = gps
    let errs = validate(type, form, coords)
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }

    setBusy(true)
    try {
      if (type === 'supplier' && !coords) {
        // No GPS: place the shop from its address, falling back to the city.
        coords =
          (await forwardGeocode([form.address, form.city, form.state, form.pincode].filter(Boolean).join(', '))) ??
          (await forwardGeocode(`${form.city}, ${form.state}`))
        if (!coords) {
          errs = validate(type, form, 'failed')
          setErrors(errs)
          return
        }
      }
      const data = await apiFetch('/api/auth/apply', { method: 'POST', body: JSON.stringify(payloadFor(type, form, coords)) })
      setNotice(data.message ?? '')
      setCooldown(data.resendAfterSeconds ?? RESEND_COOLDOWN)
      setStep('verify')
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length) setErrors(err.errors)
      setFormError(err.message || 'Could not submit your application. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const submitCode = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: 'Enter the 6-digit code from your email' })
      return
    }
    setBusy(true)
    setFormError('')
    try {
      await apiFetch('/api/auth/verify-email', { method: 'POST', body: JSON.stringify({ email: form.email.trim(), otp }) })
      setStep('done')
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length) setErrors(err.errors)
      setFormError(err.message || 'That code did not work. Check it and try again.')
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    if (cooldown > 0 || busy) return
    setFormError('')
    try {
      const data = await apiFetch('/api/auth/resend-verification', { method: 'POST', body: JSON.stringify({ email: form.email.trim() }) })
      setNotice(data.message)
      setOtp('')
      setCooldown(data.resendAfterSeconds ?? RESEND_COOLDOWN)
    } catch (err) {
      const wait = Number(err.errors?.retryAfter)
      if (wait > 0) setCooldown(wait)
      setFormError(err.message || 'Could not resend the code.')
    }
  }

  const label = type ? PARTNER_LABEL[type] : null
  const cities = form.state ? STATE_CITIES[form.state] ?? [] : []
  const title = {
    type: 'Join Sankalp as a professional',
    details: `Apply as a ${label?.toLowerCase()}`,
    verify: 'Confirm your email',
    done: 'Application sent',
  }[step]
  const subtitle = {
    type: 'Supervisors, contractors and material suppliers apply here. After an admin approves you, you get a Sankalp ID to sign in with.',
    details: 'Tell us about yourself. The admin reviews every application before it is approved.',
    verify: `We emailed a 6-digit code to ${form.email.trim()}.`,
    done: 'The Sankalp admin will review your application.',
  }[step]

  return (
    <AuthLayout
      wide
      stageRole={type ?? undefined}
      eyebrow="Partner application"
      title={title}
      subtitle={subtitle}
      footer={
        <>
          Already approved?{' '}
          <Link to={type ? `/login?as=${type}` : '/login'} className="font-medium text-gold-400 hover:text-gold-300">
            Sign in with your Sankalp ID
          </Link>
          <span className="mx-2 text-ink/25">·</span>
          Building a home?{' '}
          <Link to="/signup" className="font-medium text-gold-400 hover:text-gold-300">
            Homeowner sign-up
          </Link>
        </>
      }
    >
      <AnimatePresence mode="wait">
        {step === 'type' && (
          <motion.div key="type" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-3 sm:grid-cols-3">
            {PARTNER_TYPES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => chooseType(t.key)}
                className="group flex flex-col rounded-2xl border border-ink/10 bg-navy-900/50 p-4 text-left transition-colors hover:border-gold-500/50 hover:bg-navy-900"
              >
                <span className="font-mono text-xs font-semibold text-gold-400">{t.prefix}-0001</span>
                <span className="mt-1 font-display text-base font-semibold text-ink">{t.label}</span>
                <span className="mt-1.5 text-xs leading-relaxed text-ink/55">{t.pitch}</span>
                <span className="mt-3 text-xs font-semibold text-gold-400 group-hover:text-gold-300">Apply →</span>
              </button>
            ))}
          </motion.div>
        )}

        {step === 'details' && (
          <motion.form key="details" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={submitDetails} noValidate className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-500/25 bg-gold-500/10 px-4 py-2.5 text-sm">
              <span className="text-ink/80">
                Applying as a <strong className="text-ink">{label?.toLowerCase()}</strong>
              </span>
              <button type="button" onClick={() => setStep('type')} className="text-xs font-semibold text-gold-400 hover:text-gold-300">
                Change
              </button>
            </div>

            {formError && (
              <p className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300" role="alert">{formError}</p>
            )}

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 text-sm font-semibold text-ink">About you</legend>
              <FormField id="fullName" label="Full name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} autoComplete="name" />
              <FormField id="phone" label="Mobile number" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="98765 43210" autoComplete="tel" inputMode="tel" />
              <div className="sm:col-span-2">
                <FormField id="email" label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="you@example.com" autoComplete="email" hint="We send your verification code and, once approved, your Sankalp ID here." />
              </div>
              <SelectField id="state" label="State" value={form.state} onChange={set('state')} error={errors.state}>
                <option value="">Choose your state</option>
                {Object.keys(STATE_CITIES).map((s) => <option key={s} value={s}>{s}</option>)}
              </SelectField>
              <SelectField id="city" label="City" value={form.city} onChange={set('city')} error={errors.city}>
                <option value="">{form.state ? 'Choose your city' : 'Choose a state first'}</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </SelectField>
            </fieldset>

            {type !== 'supplier' && (
              <fieldset className="grid gap-4 sm:grid-cols-2">
                <legend className="mb-3 text-sm font-semibold text-ink">Your work</legend>
                {type === 'contractor' && (
                  <SelectField id="trade" label="Kind of work" value={form.trade} onChange={set('trade')} error={errors.trade}>
                    <option value="">Choose one</option>
                    {CONTRACTOR_TRADES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </SelectField>
                )}
                <FormField id="experienceYears" label="Years of experience" type="number" value={form.experienceYears} onChange={set('experienceYears')} error={errors.experienceYears} placeholder="5" inputMode="numeric" min="0" max="60" />
                {type === 'contractor' ? (
                  <div className="sm:col-span-2">
                    <FormField id="companyName" label="Company or firm name (optional)" value={form.companyName} onChange={set('companyName')} error={errors.companyName} placeholder="Leave empty if you work on your own" />
                  </div>
                ) : (
                  <FormField id="qualification" label="Qualification (optional)" value={form.qualification} onChange={set('qualification')} error={errors.qualification} placeholder="e.g. B.Tech Civil, Diploma" />
                )}
              </fieldset>
            )}

            {type === 'supplier' && (
              <fieldset className="grid gap-4 sm:grid-cols-2">
                <legend className="mb-1 text-sm font-semibold text-ink">Your business</legend>
                <p className="text-xs text-ink/50 sm:col-span-2">
                  Once approved, your business name, shop address, mobile number and email appear on your supplier listing so
                  customers can reach you. You can change the phone numbers later in your supplier portal.
                </p>
                <FormField id="businessName" label="Business name" value={form.businessName} onChange={set('businessName')} error={errors.businessName} autoComplete="organization" />
                <FormField id="supplierType" label="What you sell (optional)" value={form.supplierType} onChange={set('supplierType')} error={errors.supplierType} placeholder="e.g. Cement, Steel, Bricks" />
                <div className="sm:col-span-2">
                  <FormField id="address" label="Shop address" value={form.address} onChange={set('address')} error={errors.address} placeholder="Door no., street, area" autoComplete="street-address" />
                </div>
                <FormField id="district" label="District (optional)" value={form.district} onChange={set('district')} error={errors.district} />
                <FormField id="pincode" label="Pincode (optional)" value={form.pincode} onChange={set('pincode')} error={errors.pincode} inputMode="numeric" maxLength={6} />
                <div className="sm:col-span-2">
                  <FormField id="gstNumber" label="GSTIN (optional)" value={form.gstNumber} onChange={set('gstNumber')} error={errors.gstNumber} placeholder="22AAAAA0000A1Z5" autoCapitalize="characters" spellCheck={false} />
                </div>
                <div className="sm:col-span-2 rounded-xl border border-ink/10 bg-navy-900/40 p-4">
                  <p className="text-sm font-medium text-ink">Shop location on the map</p>
                  <p className="mt-1 text-xs text-ink/50">
                    Homeowners find suppliers near them. If you're at your shop, use your current location. Otherwise we'll place it from the address.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={useMyLocation} disabled={locating} className="flex items-center gap-2 rounded-lg border border-gold-500/40 px-3 py-1.5 text-xs font-semibold text-gold-400 hover:bg-gold-500/10 disabled:opacity-60">
                      {locating && <Spinner className="h-3 w-3" />}
                      Use my current location
                    </button>
                    {gps && <span className="text-xs text-emerald-300">Location set ({gps.lat.toFixed(4)}, {gps.lng.toFixed(4)})</span>}
                  </div>
                  {errors.location && <p className="mt-2 text-xs text-red-300">{errors.location}</p>}
                </div>
                <label className="flex items-center gap-2 text-sm text-ink/70 sm:col-span-2">
                  <input type="checkbox" checked={form.deliveryAvailable} onChange={set('deliveryAvailable')} className="h-4 w-4 rounded border-ink/20 bg-navy-900 accent-gold-500" />
                  We deliver to customers
                </label>
                {form.deliveryAvailable && (
                  <FormField id="deliveryRadiusKm" label="Delivery distance (km, optional)" type="number" value={form.deliveryRadiusKm} onChange={set('deliveryRadiusKm')} error={errors.deliveryRadiusKm} inputMode="numeric" min="0" />
                )}
              </fieldset>
            )}

            <div>
              <label htmlFor="about" className={labelClass}>About you or your business (optional)</label>
              <textarea id="about" value={form.about} onChange={set('about')} rows={3} maxLength={1000} className={inputClass} placeholder="Projects you've done, areas you cover, anything the admin should know." />
            </div>

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 text-sm font-semibold text-ink">Choose a password</legend>
              <FormField
                id="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                error={errors.password}
                autoComplete="new-password"
                hint={errors.password ? undefined : 'At least 8 characters, with a letter and a number.'}
                rightElement={<PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} label="password" />}
              />
              <FormField id="confirmPassword" label="Confirm password" type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} autoComplete="new-password" />
            </fieldset>
            <p className="-mt-2 text-xs text-ink/45">
              You'll sign in with this password and the Sankalp ID we email you after approval. By applying you agree to our{' '}
              <Link to="/privacy" className="text-gold-400 hover:text-gold-300">privacy policy</Link>.
            </p>

            <button type="submit" disabled={busy} className="flex items-center justify-center gap-2 rounded-lg bg-gold-500 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-70">
              {busy && <Spinner className="h-4 w-4" />}
              {busy ? 'Sending…' : 'Continue: verify my email'}
            </button>
          </motion.form>
        )}

        {step === 'verify' && (
          <motion.form key="verify" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={submitCode} noValidate className="mx-auto flex w-full max-w-sm flex-col gap-4">
            {notice && !formError && <p className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-3 py-2 text-sm text-gold-300">{notice}</p>}
            {formError && <p className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300" role="alert">{formError}</p>}
            <FormField
              id="otp"
              label="6-digit code"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                setErrors({})
              }}
              error={errors.otp}
              placeholder="123456"
              autoComplete="one-time-code"
              inputMode="numeric"
              hint="Check your Spam folder if it isn't in your inbox."
            />
            <button type="button" onClick={resend} disabled={cooldown > 0} className="-mt-2 self-start text-xs font-medium text-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:text-ink/30">
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
            <button type="submit" disabled={busy} className="flex items-center justify-center gap-2 rounded-lg bg-gold-500 py-2.5 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-70">
              {busy && <Spinner className="h-4 w-4" />}
              Verify and send my application
            </button>
            <button type="button" onClick={() => { setStep('details'); setFormError(''); setNotice('') }} className="text-xs text-ink/40 hover:text-ink/70">
              Wrong email? Go back and change it
            </button>
          </motion.form>
        )}

        {step === 'done' && (
          <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-md flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-500/15 text-gold-400">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="text-sm leading-relaxed text-ink/70">
              Thanks, {form.fullName.trim().split(' ')[0]}. Your {label?.toLowerCase()} application is with the Sankalp admin. When it's approved we'll email{' '}
              <strong className="text-ink">{form.email.trim()}</strong> your Sankalp ID (it starts with{' '}
              <span className="font-mono text-gold-400">{PARTNER_TYPES.find((t) => t.key === type)?.prefix}-</span>).
            </p>
            <p className="text-xs text-ink/45">Then sign in on the {label} tab with that ID and the password you just chose.</p>
            <Link to={`/login?as=${type}`} className="mt-2 rounded-lg border border-gold-500/40 px-4 py-2 text-sm font-semibold text-gold-400 hover:bg-gold-500/10">
              Go to sign in
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthLayout>
  )
}

export default ApplyPage
