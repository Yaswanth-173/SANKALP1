import { useSearchParams } from 'react-router'
import { motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import ProfilePanel from '../components/settings/ProfilePanel.jsx'
import NotificationsPanel from '../components/settings/NotificationsPanel.jsx'
import PasswordPanel from '../components/settings/PasswordPanel.jsx'
import AppearancePanel from '../components/settings/AppearancePanel.jsx'
import LanguagePanel from '../components/settings/LanguagePanel.jsx'
import HelpPanel from '../components/settings/HelpPanel.jsx'
import WorkPhotosPanel from '../components/settings/WorkPhotosPanel.jsx'
import { Images } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { UserIcon, BellIcon, LockIcon, MoonIcon, GlobeIcon, HelpIcon } from '../components/dashboard/icons.jsx'
import { cx } from '../components/app/ui.jsx'
import { useTranslation } from '../i18n/index.js'

const PANELS = {
  profile: ProfilePanel,
  notifications: NotificationsPanel,
  password: PasswordPanel,
  appearance: AppearancePanel,
  language: LanguagePanel,
  help: HelpPanel,
  photos: WorkPhotosPanel,
}

/** Approved contractors and supervisors can show photos of their work. */
const showsWorkPhotos = (user) => ['contractor', 'supervisor'].includes(user?.role) && Boolean(user?.partnerId)

/**
 * Account settings: a list of sections on the left (a scrolling row of tabs
 * on phones) and the chosen section on the right. The section lives in the
 * URL (?section=password) so it can be linked to and survives a refresh.
 */
function SettingsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const wanted = params.get('section')
  const allowed = PANELS[wanted] && (wanted !== 'photos' || showsWorkPhotos(user))
  const section = allowed ? wanted : 'profile'
  const ActivePanel = PANELS[section]

  const groups = [
    {
      heading: 'Account',
      rows: [
        { key: 'profile', icon: UserIcon, title: t('settings.profile.title') },
        ...(showsWorkPhotos(user) ? [{ key: 'photos', icon: Images, title: 'Work photos' }] : []),
        { key: 'password', icon: LockIcon, title: t('settings.password.title') },
        { key: 'notifications', icon: BellIcon, title: t('settings.notifications.title') },
      ],
    },
    {
      heading: 'Preferences',
      rows: [
        { key: 'appearance', icon: MoonIcon, title: t('settings.appearance.title') },
        { key: 'language', icon: GlobeIcon, title: t('settings.language.title') },
      ],
    },
    { heading: 'Support', rows: [{ key: 'help', icon: HelpIcon, title: t('settings.help.title') }] },
  ]

  const select = (key) => setParams(key === 'profile' ? {} : { section: key }, { replace: true })

  return (
    <DashboardShell>
      <DashboardHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Settings sections" className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:overflow-visible lg:px-0">
          <div className="flex gap-1 lg:sticky lg:top-20 lg:flex-col lg:gap-5">
            {groups.map((g) => (
              <div key={g.heading} className="flex gap-1 lg:flex-col lg:gap-px">
                <p className="mb-1 hidden px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink/40 lg:block">{g.heading}</p>
                {g.rows.map(({ key, icon: Icon, title }) => {
                  const active = key === section
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => select(key)}
                      aria-current={active ? 'page' : undefined}
                      className={cx(
                        'relative flex h-9 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md px-3 text-[13.5px] transition-colors lg:h-8 lg:px-2.5',
                        active ? 'font-medium text-ink' : 'text-ink/60 hover:bg-ink/[0.04] hover:text-ink',
                      )}
                    >
                      {/* The highlight slides from the old section to the new one. */}
                      {active && (
                        <motion.span
                          layoutId="settings-active"
                          aria-hidden="true"
                          className="settings-active absolute inset-0 rounded-md bg-ink/[0.07]"
                          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                        />
                      )}
                      <Icon className={cx('relative h-4 w-4 transition-transform duration-300', active ? 'scale-110 text-gold-400' : 'text-ink/40')} />
                      <span className="relative">{title}</span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </nav>

        <div className="min-w-0 max-w-3xl">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <ActivePanel />
          </motion.div>
        </div>
      </div>
    </DashboardShell>
  )
}

export default SettingsPage
