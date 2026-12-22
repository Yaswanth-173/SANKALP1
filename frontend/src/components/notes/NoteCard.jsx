import { useState } from 'react'
import { motion } from 'framer-motion'
import Spinner from '../Spinner.jsx'
import { NOTE_COLOR_LIST, noteColorConfig } from './noteColors.js'
import { useTranslation } from '../../i18n/index.js'

const LOCALE_MAP = { en: 'en-IN', hi: 'hi-IN-u-hc-h23', te: 'te-IN-u-hc-h23' }

function formatTimestamp(iso, language) {
  return new Date(iso).toLocaleDateString(LOCALE_MAP[language] || 'en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const TILTS = [-0.8, 0.6, -0.4, 0.9]

function NoteCard({ note, onSave, onDelete, index = 0 }) {
  const { language } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(note.content)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const cfg = noteColorConfig(note.color)

  const handleSave = async () => {
    if (!draft.trim() || draft === note.content) {
      setDraft(note.content)
      setEditing(false)
      return
    }
    setSaving(true)
    try {
      await onSave(note.id, { content: draft.trim() })
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const handleColorChange = (color) => {
    onSave(note.id, { color })
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await onDelete(note.id)
    } catch {
      setDeleting(false)
    }
  }

  return (
    <motion.article
      // Pinned to the board slightly crooked; it straightens up when you point at it or edit it.
      initial={{ opacity: 0, y: -22, rotate: TILTS[index % TILTS.length] * 4 }}
      animate={{ opacity: 1, y: 0, rotate: editing ? 0 : TILTS[index % TILTS.length] }}
      whileHover={{ rotate: 0, y: -4 }}
      exit={{ opacity: 0, scale: 0.9, rotate: 4 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, delay: Math.min(index, 8) * 0.05 }}
      className="group relative mb-4 break-inside-avoid rounded-lg border border-[var(--app-line)] bg-navy-900 shadow-[var(--app-shadow)] transition-shadow duration-300 hover:shadow-[0_22px_40px_-20px_rgba(0,0,0,0.6)]"
    >
      {/* A strip of coloured tape along the top, like a note on a site board. */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.4, delay: 0.25 + Math.min(index, 8) * 0.05 }}
        className={`absolute left-1/2 top-0 h-2.5 w-16 -translate-x-1/2 -translate-y-1/2 rounded-[2px] ${cfg.tape}`}
      />
      <div className={`rounded-lg px-4 pb-3 pt-4 ${cfg.bg}`}>
        {note.title && <h3 data-no-translate className="mb-1.5 text-[14px] font-semibold leading-snug text-ink">{note.title}</h3>}
        <div className="cursor-text" onClick={() => !editing && setEditing(true)}>
          {editing ? (
            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={handleSave}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSave()
                if (e.key === 'Escape') {
                  setDraft(note.content)
                  setEditing(false)
                }
              }}
              rows={Math.min(12, Math.max(4, draft.split('\n').length + 1))}
              aria-label="Edit note"
              className="w-full resize-none rounded-md bg-navy-900/80 p-1.5 text-[13.5px] leading-relaxed text-ink outline-none ring-1 ring-gold-500/40"
            />
          ) : (
            <p data-no-translate className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink/80">{note.content}</p>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[11.5px] text-ink/45">{saving ? 'Saving…' : formatTimestamp(note.updatedAt, language)}</span>
          <div className="flex items-center gap-1 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
            {NOTE_COLOR_LIST.map((c) => (
              <button
                key={c}
                onClick={() => handleColorChange(c)}
                aria-label={`Colour: ${noteColorConfig(c).label}`}
                aria-pressed={note.color === c}
                className={`h-3.5 w-3.5 rounded-full ${noteColorConfig(c).accent} ${
                  note.color === c ? 'ring-2 ring-ink/50 ring-offset-1 ring-offset-navy-900' : 'opacity-60 hover:opacity-100'
                }`}
              />
            ))}
            <button
              onClick={handleDelete}
              disabled={deleting}
              aria-label="Delete note"
              className="ml-1 rounded-md p-1 text-ink/40 hover:bg-red-400/10 hover:text-red-400"
            >
              {deleting ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-3.5 w-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  )
}

export default NoteCard
