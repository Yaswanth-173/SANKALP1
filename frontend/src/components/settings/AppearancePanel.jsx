import { usePreferences } from '../../context/PreferencesContext.jsx'
import { useTranslation } from '../../i18n/index.js'
import SettingsPanelShell from './SettingsPanelShell.jsx'
import { cx } from '../app/ui.jsx'

// Fixed colours for the two previews, so each shows its own theme
// whichever one is active (they mirror the app palette in index.css).
const SWATCH = {
  dark: { page: '#131211', card: '#1b1a18', side: '#1b1a18', line: 'rgba(240,235,226,0.10)', ink: '#f0ebe2', soft: 'rgba(240,235,226,0.18)', brass: '#d9a23e', moss: '#5f9e69' },
  light: { page: '#f3f0e9', card: '#fffefb', side: '#fffefb', line: 'rgba(30,27,22,0.10)', ink: '#1e1b16', soft: 'rgba(30,27,22,0.14)', brass: '#d49b33', moss: '#4f8f5b' },
}

/** A miniature of the dashboard drawn in the given theme's colours. */
function ThemePreview({ mode }) {
  const c = SWATCH[mode]
  return (
    <svg viewBox="0 0 240 150" className="block h-auto w-full" aria-hidden="true">
      <rect width="240" height="150" fill={c.page} />
      {/* sidebar */}
      <rect width="58" height="150" fill={c.side} />
      <line x1="58" y1="0" x2="58" y2="150" stroke={c.line} />
      <rect x="8" y="9" width="30" height="7" rx="2" fill={c.brass} opacity="0.9" />
      {[30, 42, 54, 70, 82, 94].map((y, i) => (
        <g key={y}>
          {i === 0 && <rect x="5" y={y - 3} width="48" height="10" rx="2.5" fill={c.soft} opacity="0.5" />}
          <rect x="10" y={y} width="5" height="4" rx="1" fill={i === 0 ? c.brass : c.soft} />
          <rect x="19" y={y} width={i % 2 ? 22 : 28} height="4" rx="1" fill={c.soft} />
        </g>
      ))}
      {/* top bar */}
      <line x1="58" y1="18" x2="240" y2="18" stroke={c.line} />
      <rect x="68" y="7" width="40" height="4" rx="1" fill={c.soft} />
      {/* title */}
      <rect x="68" y="27" width="70" height="7" rx="1.5" fill={c.ink} opacity="0.85" />
      <rect x="68" y="38" width="96" height="3.5" rx="1" fill={c.soft} />
      {/* project card with stage strip */}
      <rect x="68" y="49" width="162" height="42" rx="4" fill={c.card} stroke={c.line} />
      <rect x="76" y="56" width="58" height="4.5" rx="1" fill={c.ink} opacity="0.8" />
      <text x="204" y="66" fontSize="11" fontWeight="600" fill={c.ink} fontFamily="Inter, sans-serif">52%</text>
      <rect x="76" y="77" width="34" height="5" rx="1" fill={c.moss} />
      <rect x="112" y="77" width="34" height="5" rx="1" fill={c.moss} />
      <rect x="148" y="77" width="34" height="5" rx="1" fill={c.brass} opacity="0.35" />
      <rect x="148" y="77" width="14" height="5" rx="1" fill={c.brass} />
      <rect x="184" y="77" width="38" height="5" rx="1" fill={c.soft} opacity="0.6" />
      {/* stat cards */}
      {[68, 123, 178].map((x, i) => (
        <g key={x}>
          <rect x={x} y="98" width="52" height="44" rx="4" fill={c.card} stroke={c.line} />
          <rect x={x + 7} y="105" width="22" height="3.5" rx="1" fill={c.soft} />
          <rect x={x + 7} y="114" width={i === 1 ? 14 : 30} height="7" rx="1.5" fill={c.ink} opacity="0.8" />
          <rect x={x + 7} y="129" width="38" height="3" rx="1.5" fill={c.soft} opacity="0.6" />
          <rect x={x + 7} y="129" width={[22, 12, 30][i]} height="3" rx="1.5" fill={c.brass} />
        </g>
      ))}
    </svg>
  )
}

function AppearancePanel() {
  const { t } = useTranslation()
  const { theme, setTheme } = usePreferences()

  const options = [
    { value: 'light', label: t('settings.appearancePanel.light'), desc: 'Limestone and brass. Clear in daylight on site.' },
    { value: 'dark', label: t('settings.appearancePanel.dark'), desc: 'Charcoal and brass. Easier on the eyes at night.' },
  ]

  return (
    <SettingsPanelShell
      title={t('settings.appearance.title')}
      description="Choose how Sankalp looks. Your choice is saved to your account and follows you to other devices."
    >
      <div role="radiogroup" aria-label="Theme" className="grid gap-4 sm:grid-cols-2">
        {options.map((opt) => {
          const active = theme === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(opt.value)}
              className={cx(
                'group overflow-hidden rounded-xl border text-left transition-[border-color,box-shadow] duration-150',
                active
                  ? 'border-gold-500 ring-2 ring-gold-500/25'
                  : 'border-[var(--app-line-strong)] hover:border-ink/30',
              )}
            >
              <div className="border-b border-[var(--app-line)]">
                <ThemePreview mode={opt.value} />
              </div>
              <div className="flex items-start gap-3 bg-navy-900 px-4 py-3">
                <span
                  aria-hidden="true"
                  className={cx(
                    'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                    active ? 'border-gold-500 bg-gold-500' : 'border-ink/30',
                  )}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
                <span>
                  <span className="block text-[13.5px] font-medium text-ink">{opt.label}</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink/55">{opt.desc}</span>
                </span>
              </div>
            </button>
          )
        })}
      </div>
      <p className="mt-4 text-[12.5px] text-ink/50">
        Tip: the sun and moon button in the top bar switches themes from any page.
      </p>
    </SettingsPanelShell>
  )
}

export default AppearancePanel
