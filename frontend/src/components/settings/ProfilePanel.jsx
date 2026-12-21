import { useState } from 'react'
import FormField from '../FormField.jsx'
import Spinner from '../Spinner.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { apiFetch } from '../../utils/api.js'
import { validateProfile } from '../../utils/validators.js'
import { useTranslation } from '../../i18n/index.js'
import { STATE_CITIES } from '../../data/indianCities.js'
import SettingsPanelShell from './SettingsPanelShell.jsx'
import { Avatar, Badge, buttonClass } from '../app/ui.jsx'
import { PARTNER_LABEL } from '../../utils/partners.js'
import { appLocale } from '../../i18n/locale.js'

function ProfilePanel() {
  const { t } = useTranslation()
  const { user, setSession } = useAuth()
  const [form, setForm] = useState({ fullName: user?.fullName || '', phone: user?.phone || '', location: user?.location || '' })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev))
  }

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (status === 'submitting') return

    const validationErrors = validateProfile(form)
    setErrors(validationErrors)
    setTouched({ fullName: true, phone: true })
    setMessage('')
    if (Object.keys(validationErrors).length > 0) return

    setStatus('submitting')
    try {
      const data = await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(form),
      })
      setSession(data.user)
      setMessage(t('settings.profilePanel.updated'))
      setStatus('success')
    } catch (err) {
      if (err.errors) setErrors(err.errors)
      setMessage(err.message)
      setStatus('error')
    }
  }

  const roleLabel = user?.partnerId ? `${PARTNER_LABEL[user.role]} · ${user.partnerId}` : user?.role === 'admin' ? 'Administrator' : 'Homeowner'
  const memberSince = user?.createdAt ? new Date(user.createdAt).toLocaleDateString(appLocale(), { month: 'long', year: 'numeric' }) : null

  return (
    <form onSubmit={handleSubmit} noValidate>
      <SettingsPanelShell
        title={t('settings.profile.title')}
        description="Your name and contact details, as your team and suppliers see them."
        footer={
          <>
            <p
              aria-live="polite"
              className={`text-[12.5px] ${status === 'success' ? 'text-emerald-400' : status === 'error' ? 'text-red-400' : 'text-ink/50'}`}
            >
              {message || 'Email address changes are not available yet.'}
            </p>
            <button type="submit" disabled={status === 'submitting'} className={buttonClass('primary')}>
              {status === 'submitting' && <Spinner className="h-4 w-4" />}
              {t('settings.profilePanel.save')}
            </button>
          </>
        }
      >
        <div className="mb-6 flex items-center gap-4">
          <Avatar name={user?.fullName || ''} size={52} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-ink">{user?.fullName}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-ink/55">
              <span>{roleLabel}</span>
              {memberSince && <span className="text-ink/35">·</span>}
              {memberSince && <span>Member since {memberSince}</span>}
            </p>
          </div>
        </div>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <FormField
            variant="app"
            id="fullName"
            label={t('settings.profilePanel.fullName')}
            value={form.fullName}
            onChange={handleChange}
            onBlur={handleBlur}
            error={touched.fullName ? errors.fullName : ''}
            autoComplete="name"
          />
          <FormField
            variant="app"
            id="phone"
            label={t('settings.profilePanel.phone')}
            type="tel"
            value={form.phone}
            onChange={handleChange}
            onBlur={handleBlur}
            error={touched.phone ? errors.phone : ''}
            autoComplete="tel"
          />
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-center gap-2">
              <label htmlFor="email" className="text-[13px] font-medium text-ink/80">{t('settings.profilePanel.email')}</label>
              {user?.emailVerified && <Badge tone="moss">Verified</Badge>}
            </div>
            <input
              id="email"
              value={user?.email || ''}
              readOnly
              className="h-10 w-full cursor-default rounded-lg border border-[var(--app-line)] bg-navy-950/50 px-3 text-sm text-ink/60 outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="location" className="mb-1.5 block text-[13px] font-medium text-ink/80">
              Your city
            </label>
            <select
              id="location"
              name="location"
              value={form.location}
              onChange={handleChange}
              className="h-10 w-full rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-3 text-sm text-ink outline-none transition-colors focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 sm:max-w-sm"
            >
              <option value="">Not set</option>
              {Object.entries(STATE_CITIES).map(([state, cities]) => (
                <optgroup key={state} label={state}>
                  {cities.map((city) => (
                    <option key={`${state}-${city}`} value={city}>{city}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-ink/50">Used to show material shops near you.</p>
          </div>
        </div>
      </SettingsPanelShell>
    </form>
  )
}

export default ProfilePanel
