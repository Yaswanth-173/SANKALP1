import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from '../../i18n/index.js'
import SettingsPanelShell from './SettingsPanelShell.jsx'
import { ChevronDownIcon } from '../dashboard/icons.jsx'
import { cx } from '../app/ui.jsx'

// Answers describe how Sankalp actually works today.
const FAQ = [
  {
    q: 'How do I add a supervisor or contractor to my project?',
    a: 'Ask them for their Sankalp ID (it starts with SV- for supervisors or CT- for contractors). Open Professionals, search for the ID and choose "Add to a project".',
  },
  {
    q: 'How do professionals join Sankalp?',
    a: 'Supervisors, contractors and material suppliers apply on the "For professionals" page. The Sankalp admin checks each application before approving it and issuing a Sankalp ID.',
  },
  {
    q: 'Who can see my budget and expenses?',
    a: 'You, and supervisors you have added to the project. Contractors see their tasks and site updates, but not your budget or expenses.',
  },
  {
    q: 'Are material prices up to date?',
    a: 'Prices and stock are entered by each supplier and can change. Always confirm the price with the shop before you pay.',
  },
  {
    q: 'I forgot my password. What do I do?',
    a: 'Sign out, then choose "Forgot password" on the sign-in page. We email a 6-digit code that lets you set a new password.',
  },
  {
    q: 'Can I use Sankalp in Telugu or Hindi?',
    a: 'Yes. Pick a language under Settings, Language. Some newer screens are in English only for now.',
  },
]

function HelpPanel() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(0)

  return (
    <SettingsPanelShell
      title={t('settings.help.title')}
      description="Answers to common questions about using Sankalp."
      footer={
        <>
          <p className="text-[12.5px] text-ink/50">Sankalp · {t('settings.helpPanel.location')}</p>
          <div className="flex items-center gap-4 text-[13px] font-medium">
            <Link to="/privacy" className="text-gold-400 hover:underline">
              Privacy policy
            </Link>
            <Link to="/status" className="text-gold-400 hover:underline">
              System status
            </Link>
          </div>
        </>
      }
    >
      <div className="-my-1 divide-y divide-[var(--app-line)]">
        {FAQ.map((item, i) => {
          const isOpen = open === i
          return (
            <div key={item.q}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-[13.5px] font-medium text-ink hover:text-ink"
                >
                  {item.q}
                  <ChevronDownIcon className={cx('h-4 w-4 shrink-0 text-ink/40 transition-transform duration-200', isOpen && 'rotate-180')} />
                </button>
              </h3>
              <div className={cx('grid transition-[grid-template-rows] duration-200 ease-out', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                <p className="overflow-hidden pr-8 text-[13px] leading-relaxed text-ink/60">
                  <span className="block pb-4">{item.a}</span>
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </SettingsPanelShell>
  )
}

export default HelpPanel
