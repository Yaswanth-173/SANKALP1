import { AnimatePresence, motion } from 'framer-motion'
import { MoonIcon, SunIcon } from './dashboard/icons.jsx'
import { usePreferences } from '../context/PreferencesContext.jsx'

/**
 * Light / dark switch. The page itself cross-fades (see setTheme); the
 * icon just swaps with a short fade, the way a system control does.
 * `variant="app"` is the square ghost button used in the app's top bar.
 */
function ThemeToggle({ className = '', variant }) {
  const { theme, setTheme } = usePreferences()
  const isDark = theme === 'dark'
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode'

  const look =
    variant === 'app'
      ? 'h-9 w-9 rounded-lg text-ink/60 hover:bg-ink/[0.06] hover:text-ink'
      : 'h-10 w-10 rounded-full border border-ink/10 bg-navy-900/60 text-ink/70 hover:text-gold-300'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={label}
      title={label}
      className={`relative flex items-center justify-center overflow-hidden transition-colors duration-150 ${look} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'moon' : 'sun'}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="flex items-center justify-center"
        >
          {isDark ? <MoonIcon className="h-[18px] w-[18px]" /> : <SunIcon className="h-[18px] w-[18px]" />}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}

export default ThemeToggle
