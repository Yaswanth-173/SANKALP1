import { useState } from 'react'
import { roleConfig } from './roleConfig.js'
import { useTranslation } from '../../i18n/index.js'
import { Avatar, cx } from '../app/ui.jsx'
import { SearchIcon } from '../contractors/contractorIcons.jsx'

const LOCALE_MAP = { en: 'en-IN', hi: 'hi-IN-u-hc-h23', te: 'te-IN-u-hc-h23' }

function formatWhen(iso, language) {
  if (!iso) return ''
  const locale = LOCALE_MAP[language] || 'en-IN'
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  return sameDay
    ? d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

function ContactList({ contacts, activeId, onSelect, onDelete, onAddClick }) {
  const { t, language } = useTranslation()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = q
    ? contacts.filter((c) => `${c.name} ${c.dealNote || ''} ${c.lastMessagePreview || ''}`.toLowerCase().includes(q))
    : contacts

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3.5">
        <h2 className="text-[13.5px] font-semibold text-ink">
          {t('messages.yourDeals')}
          <span className="tnum ml-1.5 font-normal text-ink/45">{contacts.length}</span>
        </h2>
        <button
          onClick={onAddClick}
          className="home-tip-chip tone-sky flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5" aria-hidden="true">
            <path strokeLinecap="round" d="M12 5v14M5 12h14" />
          </svg>
          New
        </button>
      </div>
      <div className="px-3 pb-2">
        <label className="flex h-9 items-center gap-2 rounded-lg border border-[var(--app-line)] bg-navy-950/60 px-2.5 focus-within:border-gold-500">
          <SearchIcon className="h-4 w-4 shrink-0 text-ink/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink/40"
          />
        </label>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {contacts.length === 0 && <p className="px-2 py-4 text-[13px] leading-relaxed text-ink/50">{t('messages.noDeals')}</p>}
        {contacts.length > 0 && shown.length === 0 && <p className="px-2 py-4 text-[13px] text-ink/50">No conversations match "{query}".</p>}
        {shown.map((c, i) => {
          const cfg = roleConfig(c.role)
          const active = c.id === activeId
          return (
            <div
              key={c.id}
              onClick={() => onSelect(c.id)}
              role="button"
              tabIndex={0}
              aria-current={active ? 'true' : undefined}
              style={{ '--row-d': `${Math.min(i, 8) * 50}ms` }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelect(c.id)
              }}
              className={cx(
                'home-ledger-row group relative flex w-full cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gold-500',
                active ? 'chat-active bg-ink/[0.07]' : 'hover:bg-ink/[0.04]',
              )}
            >
              <Avatar name={c.name} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13.5px] font-medium text-ink">{c.name}</span>
                  <span className="shrink-0 text-[11px] text-ink/45">{formatWhen(c.lastMessageAt, language)}</span>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink/50">
                  <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                  {t(cfg.labelKey)}
                </p>
                {c.lastMessagePreview && <p className="mt-1 truncate text-[12.5px] text-ink/55">{c.lastMessagePreview}</p>}
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(c.id)
                }}
                aria-label={`Remove ${c.name}`}
                title="Remove conversation"
                className="absolute right-1.5 top-8 rounded-md p-1 text-ink/0 hover:bg-red-400/10 hover:!text-red-400 focus-visible:text-ink/50 group-hover:text-ink/40"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                  <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default ContactList
