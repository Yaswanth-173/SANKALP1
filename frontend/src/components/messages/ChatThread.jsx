import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Spinner from '../Spinner.jsx'
import { roleConfig } from './roleConfig.js'
import { useTranslation } from '../../i18n/index.js'
import { Avatar } from '../app/ui.jsx'
import AnimatedIcon from '../dashboard/AnimatedIcon.jsx'

const LOCALE_MAP = { en: 'en-IN', hi: 'hi-IN-u-hc-h23', te: 'te-IN-u-hc-h23' }

function formatTime(iso, language) {
  return new Date(iso).toLocaleTimeString(LOCALE_MAP[language] || 'en-IN', { hour: 'numeric', minute: '2-digit' })
}

function ChatThread({ contact, messages, loading, onSend }) {
  const { t, language } = useTranslation()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  if (!contact) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center text-ink/55">
        <span className="ai-host app-empty-icon flex h-16 w-16 items-center justify-center rounded-full">
          <AnimatedIcon name="messages" loop className="h-7 w-7" />
        </span>
        <p className="mt-4 text-sm">{t('messages.selectDeal')}</p>
      </div>
    )
  }

  const cfg = roleConfig(contact.role)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!draft.trim() || sending) return
    setSending(true)
    try {
      await onSend(draft.trim())
      setDraft('')
    } finally {
      setSending(false)
    }
  }

  // Group messages under a date line (Today, Yesterday, 18 Dec).
  const dayLabel = (iso) => {
    const d = new Date(iso)
    const today = new Date()
    const yesterday = new Date(Date.now() - 86400000)
    if (d.toDateString() === today.toDateString()) return 'Today'
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
    return d.toLocaleDateString(LOCALE_MAP[language] || 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-[var(--app-line)] px-4 py-3 sm:px-5">
        <Avatar name={contact.name} size={38} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-ink">{contact.name}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-ink/50">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dot}`} />
            {t(cfg.labelKey)}
            {contact.dealNote ? ` · ${contact.dealNote}` : ''}
          </p>
        </div>
        {contact.phone && (
          <a
            href={`tel:${contact.phone}`}
            className="flex h-9 items-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[13px] font-medium text-ink/80 transition-colors hover:bg-ink/[0.05]"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4" aria-hidden="true">
              <path strokeLinejoin="round" d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
            </svg>
            <span className="hidden sm:inline">Call</span>
            <span className="tnum hidden text-ink/50 md:inline">{contact.phone}</span>
          </a>
        )}
      </div>

      <div className="flex-1 overflow-y-auto bg-navy-950/40 px-4 py-4 sm:px-6">
        <p className="mx-auto mb-4 max-w-md rounded-lg border border-[var(--app-line)] bg-navy-900 px-3 py-2 text-center text-[12px] leading-relaxed text-ink/55">
          {t('messages.willReply', { name: contact.name })}
        </p>
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Spinner className="h-5 w-5 text-ink/40" />
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-ink/45">{t('messages.noMessages')}</p>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((m, i) => {
              const label = dayLabel(m.createdAt)
              const showDay = i === 0 || dayLabel(messages[i - 1].createdAt) !== label
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  style={{ transformOrigin: 'bottom right' }}
                >
                  {showDay && (
                    <div className="my-3 flex items-center gap-3" role="separator">
                      <span className="h-px flex-1 bg-[var(--app-line)]" />
                      <span className="text-[11px] font-medium text-ink/45">{label}</span>
                      <span className="h-px flex-1 bg-[var(--app-line)]" />
                    </div>
                  )}
                  <div className="mb-1.5 flex justify-end">
                    <div className="chat-me max-w-[78%] rounded-xl rounded-br-[4px] bg-gold-500 px-3.5 py-2 text-[13.5px] leading-relaxed text-charcoal shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
                      <p data-no-translate className="whitespace-pre-wrap">{m.content}</p>
                      <p className="mt-0.5 text-right text-[10.5px] text-charcoal/60">{formatTime(m.createdAt, language)}</p>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-[var(--app-line)] px-3 py-3 sm:px-4">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) handleSubmit(e)
          }}
          rows={1}
          aria-label={t('messages.messagePlaceholder', { name: contact.name })}
          placeholder={t('messages.messagePlaceholder', { name: contact.name })}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-3 py-2 text-[13.5px] leading-snug text-ink outline-none [field-sizing:content] placeholder:text-ink/40 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-gold-500 px-3.5 text-[13px] font-semibold text-charcoal transition-colors hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          {sending ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 12 20 4l-6 16-2.5-6.5L4 12Z" />
            </svg>
          )}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  )
}

export default ChatThread
