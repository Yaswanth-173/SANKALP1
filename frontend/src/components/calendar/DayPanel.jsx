import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Spinner from '../Spinner.jsx'
import { EVENT_TYPES, eventTypeConfig } from './eventTypes.js'
import { useTranslation } from '../../i18n/index.js'

const LOCALE_MAP = { en: 'en-IN', hi: 'hi-IN-u-hc-h23', te: 'te-IN-u-hc-h23' }

function formatDateLabel(dateKey, language) {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(LOCALE_MAP[language] || 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function DayPanel({ dateKey, events, onCreate, onDelete }) {
  const { t, language } = useTranslation()
  const [title, setTitle] = useState('')
  const [type, setType] = useState('other')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim() || status === 'submitting') return
    setStatus('submitting')
    setError('')
    try {
      await onCreate({ title: title.trim(), type, notes: notes.trim(), date: dateKey })
      setTitle('')
      setNotes('')
      setType('other')
    } catch (err) {
      setError(err.message)
    } finally {
      setStatus('idle')
    }
  }

  const handleDelete = async (id) => {
    setDeletingId(id)
    try {
      await onDelete(id)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="app-card flex h-full flex-col p-5">
      <h3 className="text-[15px] font-semibold text-ink">{formatDateLabel(dateKey, language)}</h3>

      <div className="mt-4 flex-1 space-y-2 overflow-y-auto">
        <AnimatePresence initial={false}>
          {events.length === 0 && (
            <p className="text-sm text-ink/40">{t('calendar.noEvents')}</p>
          )}
          {events.map((ev) => {
            const cfg = eventTypeConfig(ev.type)
            return (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="flex items-start justify-between gap-2 rounded-lg border border-[var(--app-line)] bg-navy-950/50 py-2 pl-2.5 pr-2"
              >
                <span className={`mt-0.5 w-[3px] self-stretch shrink-0 rounded-full ${cfg.color}`} />
                <div className="min-w-0 flex-1">
                  <span className="text-[11.5px] font-medium text-ink/50">{t(cfg.labelKey)}</span>
                  <p className="mt-0.5 text-[13.5px] font-medium leading-snug text-ink">{ev.title}</p>
                  {ev.notes && <p className="mt-0.5 text-xs text-ink/50">{ev.notes}</p>}
                </div>
                <button
                  onClick={() => handleDelete(ev.id)}
                  disabled={deletingId === ev.id}
                  aria-label="Delete event"
                  className="shrink-0 rounded-md p-1 text-ink/30 hover:bg-red-400/10 hover:text-red-400"
                >
                  {deletingId === ev.id ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                      <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  )}
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-2.5 border-t border-[var(--app-line)] pt-4">
        {error && <p className="text-xs text-red-400">{error}</p>}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('calendar.addEvent')}
          className="h-9 w-full rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-3 text-[13.5px] text-ink outline-none placeholder:text-ink/40 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
        />
        <div className="flex flex-wrap gap-1.5">
          {EVENT_TYPES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setType(opt.value)}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors duration-150 ${
                type === opt.value ? 'border-[var(--app-line-strong)] bg-ink/[0.06] font-medium text-ink' : 'border-transparent text-ink/50 hover:text-ink/80'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${opt.color}`} />
              {t(opt.labelKey)}
            </button>
          ))}
        </div>
        <button
          type="submit"
          disabled={!title.trim() || status === 'submitting'}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-gold-500 text-sm font-semibold text-charcoal transition-colors duration-200 hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status === 'submitting' && <Spinner className="h-3.5 w-3.5" />}
          {t('calendar.addEventBtn')}
        </button>
      </form>
    </div>
  )
}

export default DayPanel
