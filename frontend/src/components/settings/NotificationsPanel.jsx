import { useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { usePreferences } from '../../context/PreferencesContext.jsx'
import { useTranslation } from '../../i18n/index.js'
import SettingsPanelShell, { SettingRow, Switch } from './SettingsPanelShell.jsx'

function NotificationsPanel() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isCustomer = user?.role === 'customer'
  const { emailNotifications, update } = usePreferences()
  const [saved, setSaved] = useState(false)

  const handleToggle = async (next) => {
    await update({ emailNotifications: next })
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }

  return (
    <SettingsPanelShell
      title={t('settings.notifications.title')}
      description="Decide what Sankalp sends you."
      footer={
        <p className="text-[12.5px] text-ink/50" aria-live="polite">
          {saved ? t('settings.notificationsPanel.saved') : 'Changes save automatically.'}
        </p>
      }
    >
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/40">Email</p>
      <div className="divide-y divide-[var(--app-line)]">
        <SettingRow title="Email updates" description="Emails when you're added to a project, an order arrives or is cancelled, or an application needs review.">
          <Switch checked={emailNotifications} onChange={handleToggle} label="Email updates" />
        </SettingRow>
        <SettingRow
          title="Security codes"
          description="Codes for signing in and resetting your password are always emailed, so you can't get locked out."
        >
          <span className="rounded-md bg-ink/[0.06] px-2 py-1 text-xs font-medium text-ink/60">Always on</span>
        </SettingRow>
      </div>

      <p className="mb-2 mt-6 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/40">In the app</p>
      <div className="divide-y divide-[var(--app-line)]">
        <SettingRow
          title="Activity"
          description="When someone adds you to a project, posts an update, assigns or completes a task, records an expense or changes an order, it appears under the bell in the top bar."
        >
          <span className="rounded-md bg-ink/[0.06] px-2 py-1 text-xs font-medium text-ink/60">Always on</span>
        </SettingRow>
        {isCustomer && (
          <SettingRow
            title="Coming up this week"
            description="Site visits, deliveries and milestones from your calendar for the next 7 days appear under the bell in the top bar."
          >
            <span className="rounded-md bg-ink/[0.06] px-2 py-1 text-xs font-medium text-ink/60">Always on</span>
          </SettingRow>
        )}
      </div>
    </SettingsPanelShell>
  )
}

export default NotificationsPanel
