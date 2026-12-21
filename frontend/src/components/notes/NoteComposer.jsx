import { useRef, useState } from 'react'
import Spinner from '../Spinner.jsx'
import { NOTE_COLOR_LIST, noteColorConfig } from './noteColors.js'
import { useTranslation } from '../../i18n/index.js'

/**
 * "Take a note" bar above the board: a single line until you click it,
 * then a title, the note itself, a colour and Save.
 */
function NoteComposer({ onCreate }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [color, setColor] = useState('gold')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const formRef = useRef(null)

  const close = () => {
    setOpen(false)
    setTitle('')
    setContent('')
    setColor('gold')
    setError('')
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    if (!content.trim() || status === 'submitting') return
    setStatus('submitting')
    setError('')
    try {
      await onCreate({ content: content.trim(), color, ...(title.trim() ? { title: title.trim() } : {}) })
      close()
    } catch (err) {
      setError(err.message || 'Could not save the note.')
    } finally {
      setStatus('idle')
    }
  }

  // Clicking away from an empty composer folds it back up.
  const handleBlur = (e) => {
    if (!formRef.current?.contains(e.relatedTarget) && !content.trim() && !title.trim()) close()
  }

  const cfg = noteColorConfig(color)

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onBlur={handleBlur}
      className={`mb-6 max-w-xl overflow-hidden rounded-xl border bg-navy-900 shadow-[var(--app-shadow)] transition-colors ${
        open ? 'border-[var(--app-line-strong)]' : 'border-[var(--app-line)] hover:border-[var(--app-line-strong)]'
      }`}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-12 w-full items-center gap-3 px-4 text-left text-[14px] text-ink/45"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4 text-ink/40" aria-hidden="true">
            <path strokeLinecap="round" d="M12 5v14M5 12h14" />
          </svg>
          {t('notes.placeholder')}
        </button>
      ) : (
        <div className={cfg.bg}>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional)"
            maxLength={160}
            aria-label="Note title"
            className="w-full bg-transparent px-4 pt-3.5 text-[14.5px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-ink/40"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') close()
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit()
            }}
            placeholder={t('notes.placeholder')}
            aria-label="Note"
            rows={4}
            className="block w-full resize-none bg-transparent px-4 pt-2 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-ink/40"
          />
          {error && <p className="px-4 text-xs text-red-400">{error}</p>}
          <div className="flex items-center justify-between gap-3 border-t border-[var(--app-line)] px-3 py-2">
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Note colour">
              {NOTE_COLOR_LIST.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  onClick={() => setColor(c)}
                  aria-label={noteColorConfig(c).label}
                  className={`h-4 w-4 rounded-full ${noteColorConfig(c).accent} ${
                    color === c ? 'ring-2 ring-ink/50 ring-offset-2 ring-offset-navy-900' : 'opacity-60 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={close} className="h-8 rounded-lg px-3 text-[13px] font-medium text-ink/60 hover:bg-ink/[0.06] hover:text-ink">
                {t('notes.cancel')}
              </button>
              <button
                type="submit"
                disabled={!content.trim() || status === 'submitting'}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-gold-500 px-3.5 text-[13px] font-semibold text-charcoal hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === 'submitting' && <Spinner className="h-3 w-3" />}
                {t('notes.save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}

export default NoteComposer
