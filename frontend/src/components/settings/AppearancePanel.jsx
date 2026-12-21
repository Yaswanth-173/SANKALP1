import { useState } from 'react'
import { motion } from 'framer-motion'
import { MoonIcon, SunIcon } from '../dashboard/icons.jsx'
import { usePreferences } from '../../context/PreferencesContext.jsx'
import { useTranslation } from '../../i18n/index.js'
import SettingsPanelShell from './SettingsPanelShell.jsx'
import { cursorFxSupported, getCursorFx, setCursorFx } from '../fx/cursorSetting.js'

function AppearancePanel({ onBack }) {
  const { t } = useTranslation()
  const { theme, setTheme } = usePreferences()
  const [cursorOn, setCursorOn] = useState(getCursorFx)
  const cursorSupported = cursorFxSupported()

  const options = [
    { value: 'dark', icon: MoonIcon, label: t('settings.appearancePanel.dark'), desc: t('settings.appearancePanel.darkDesc') },
    { value: 'light', icon: SunIcon, label: t('settings.appearancePanel.light'), desc: t('settings.appearancePanel.lightDesc') },
  ]

  return (
    <SettingsPanelShell title={t('settings.appearance.title')} onBack={onBack}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const Icon = opt.icon
          const active = theme === opt.value
          return (
            <motion.button
              key={opt.value}
              onClick={(e) => setTheme(opt.value, { x: e.clientX, y: e.clientY })}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors duration-200 ${
                active ? 'border-gold-500/50 bg-gold-500/10' : 'border-ink/10 bg-navy-900/40 hover:border-ink/20'
              }`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${active ? 'bg-gold-500/20 text-gold-300' : 'bg-ink/5 text-ink/50'}`}>
                <Icon className="h-4.5 w-4.5" />
              </span>
              <span className="text-sm font-medium text-ink">{opt.label}</span>
              <span className="text-xs text-ink/45">{opt.desc}</span>
            </motion.button>
          )
        })}
      </div>

      {/* Cursor effects: saved on this device only */}
      <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-ink/10 bg-navy-900/40 p-4">
        <div>
          <p className="text-sm font-medium text-ink">Cursor effects</p>
          <p className="mt-0.5 text-xs text-ink/45">
            {cursorSupported
              ? 'Gold crosshair cursor, sparks when you click and glowing cards. Saved on this device.'
              : 'Only available with a mouse, and switched off when your device asks for reduced motion.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={cursorOn && cursorSupported}
          aria-label="Cursor effects"
          disabled={!cursorSupported}
          onClick={() => {
            const next = !cursorOn
            setCursorOn(next)
            setCursorFx(next)
          }}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 disabled:opacity-40 ${
            cursorOn && cursorSupported ? 'bg-gold-500' : 'bg-ink/15'
          }`}
        >
          <span
            className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${
              cursorOn && cursorSupported ? 'translate-x-5' : ''
            }`}
          />
        </button>
      </div>
    </SettingsPanelShell>
  )
}

export default AppearancePanel
