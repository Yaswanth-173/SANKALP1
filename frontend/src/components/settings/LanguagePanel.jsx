import { usePreferences } from '../../context/PreferencesContext.jsx'
import { useTranslation } from '../../i18n/index.js'
import SettingsPanelShell from './SettingsPanelShell.jsx'
import { cx } from '../app/ui.jsx'

const LANGUAGES = [
  { value: 'en', native: 'English', sample: 'Your site, on schedule.' },
  { value: 'te', native: 'తెలుగు', sample: 'మీ ఇంటి నిర్మాణం, ఒకే చోట.' },
  { value: 'hi', native: 'हिन्दी', sample: 'आपके घर का निर्माण, एक ही जगह।' },
]

// Each language's name as written in the language the app is shown in.
const NAMES_IN = {
  en: { en: 'English', te: 'Telugu', hi: 'Hindi' },
  te: { en: 'ఇంగ్లీష్', te: 'తెలుగు', hi: 'హిందీ' },
  hi: { en: 'अंग्रेज़ी', te: 'तेलुगु', hi: 'हिन्दी' },
}

function LanguagePanel() {
  const { t } = useTranslation()
  const { language, update } = usePreferences()

  return (
    <SettingsPanelShell
      title={t('settings.language.title')}
      description="The language for menus, buttons and messages."
      footer={<p className="text-[12.5px] text-ink/50">Notes, messages and names that people type stay as they were written.</p>}
    >
      <div role="radiogroup" aria-label="Language" className="overflow-hidden rounded-xl border border-[var(--app-line-strong)]">
        {LANGUAGES.map((opt, i) => {
          const active = language === opt.value
          const localName = (NAMES_IN[language] || NAMES_IN.en)[opt.value]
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
                {/* Names and samples are shown in their own script, never translated. */}
                <span data-no-translate className="block text-[14px] font-medium text-ink">
                  {opt.native}
                  {opt.native !== localName && <span className="ml-2 text-[12.5px] font-normal text-ink/45">{localName}</span>}
                </span>
                <span data-no-translate className="mt-0.5 block truncate text-[12.5px] text-ink/50">{opt.sample}</span>
              </span>
            </button>
          )
        })}
      </div>
    </SettingsPanelShell>
  )
}

export default LanguagePanel
