import { motion } from 'framer-motion'

/**
 * Frame for one settings section: heading and one-line description, then
 * the content. `footer` renders a bottom bar (e.g. the Save button) the way
 * account settings pages usually do. `onBack` is accepted from older
 * callers and ignored (the section list is always visible now).
 */
function SettingsPanelShell({ title, description, footer, children, onBack: _onBack }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label={title}
    >
      <div className="app-card overflow-hidden">
        <div className="border-b border-[var(--app-line)] px-5 py-4 sm:px-6">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-ink/55">{description}</p>}
        </div>
        <div className="px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-line)] bg-navy-950/40 px-5 py-3 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </motion.section>
  )
}

/** A labelled row with a control on the right (switches, small buttons). */
export function SettingRow({ title, description, children }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-[13.5px] font-medium text-ink">{title}</p>
        {description && <p className="mt-0.5 text-[13px] leading-relaxed text-ink/55">{description}</p>}
      </div>
      <div className="shrink-0 pt-0.5">{children}</div>
    </div>
  )
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-[22px] w-[38px] rounded-full transition-colors duration-200 disabled:opacity-50 ${
        checked ? 'bg-gold-500' : 'bg-ink/20'
      }`}
    >
      <span
        className={`absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-200 ${
          checked ? 'translate-x-4' : ''
        }`}
      />
    </button>
  )
}

export default SettingsPanelShell
