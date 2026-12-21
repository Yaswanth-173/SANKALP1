import { usePreferences } from '../../context/PreferencesContext.jsx'
import { useTranslation } from '../../i18n/index.js'
import SettingsPanelShell from './SettingsPanelShell.jsx'
import { cx } from '../app/ui.jsx'

const LANGUAGES = [
  { value: 'en', native: 'English', english: 'English', sample: 'Your site, on schedule.' },
  { value: 'te', native: 'తెలుగు', english: 'Telugu', sample: 'మీ ఇంటి నిర్మాణం, ఒకే చోట.' },
  { value: 'hi', native: 'हिन्दी', english: 'Hindi', sample: 'आपके घर का निर्माण, एक ही जगह।' },
]

function LanguagePanel() {
  const { t } = useTranslation()
  const { language, update } = usePreferences()

  return (
    <SettingsPanelShell
      title={t('settings.language.title')}
      description="The language for menus, buttons and messages."
      footer={<p className="text-[12.5px] text-ink/50">Some newer screens are in English only for now.</p>}
    >
      <div role="radiogroup" aria-label="Language" className="overflow-hidden rounded-xl border border-[var(--app-line-strong)]">
        {LANGUAGES.map((opt, i) => {
          const active = language === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => update({ language: opt.value })}
              className={cx(
                'flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors',
                i && 'border-t border-[var(--app-line)]',
                active ? 'bg-gold-500/[0.08]' : 'hover:bg-ink/[0.03]',
              )}
            >
              <span
                aria-hidden="true"
                className={cx(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  active ? 'border-gold-500 bg-gold-500' : 'border-ink/30',
                )}
              >
                {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-ink">
                  {opt.native}
                  {opt.native !== opt.english && <span className="ml-2 text-[12.5px] font-normal text-ink/45">{opt.english}</span>}
                </span>
                <span className="mt-0.5 block truncate text-[12.5px] text-ink/50">{opt.sample}</span>
              </span>
            </button>
          )
        })}
      </div>
    </SettingsPanelShell>
  )
}

export default LanguagePanel
