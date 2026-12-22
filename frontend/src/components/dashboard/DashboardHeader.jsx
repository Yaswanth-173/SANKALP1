import { useLocation } from 'react-router'
import { useAuth } from '../../context/AuthContext.jsx'
import { useTranslation } from '../../i18n/index.js'
import HomePageHeader from '../home/HomePageHeader.jsx'
import { homePageFor } from '../home/homePages.js'

/**
 * Page title row. The menu button, breadcrumb, theme switch and
 * notifications live in the shell's top bar (DashboardShell); this is just
 * the heading, a one-line description and optional actions on the right.
 * Homeowners get the animated version with the page's own icon, colour and
 * "how this page works" tips (components/home/homePages.js).
 * `onMenuClick` is still accepted from older callers and ignored.
 */
function DashboardHeader({ title, subtitle, actions, onMenuClick: _onMenuClick }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { pathname } = useLocation()

  const heading = title ?? t('dashboard.title')
  const description =
    subtitle ??
    (user?.fullName ? t('dashboard.subtitleWithName', { name: user.fullName.split(' ')[0] }) : t('dashboard.subtitle'))

  const homePage = user?.role === 'customer' ? homePageFor(pathname) : null
  if (homePage) {
    return <HomePageHeader page={homePage} title={heading} subtitle={description} actions={actions} tipsKey={homePage.match.source} />
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-5 pt-6 sm:pt-8">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.015em] text-ink sm:text-[26px]">{heading}</h1>
        <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-ink/55">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export default DashboardHeader
