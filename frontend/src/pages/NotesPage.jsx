import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import NoteCard from '../components/notes/NoteCard.jsx'
import NoteComposer from '../components/notes/NoteComposer.jsx'
import { apiFetch } from '../utils/api.js'
import { useTranslation } from '../i18n/index.js'
import Spinner from '../components/Spinner.jsx'
import { EmptyState } from '../components/app/ui.jsx'
import { NotesIcon } from '../components/dashboard/icons.jsx'

function NotesPage() {
  const { t } = useTranslation()
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const data = await apiFetch('/api/notes')
        setNotes(data.notes)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const handleCreate = async (payload) => {
    const data = await apiFetch('/api/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setNotes((prev) => [data.note, ...prev])
  }

  const handleSave = async (id, patch) => {
    const data = await apiFetch(`/api/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
    setNotes((prev) => prev.map((n) => (n.id === id ? data.note : n)))
  }

  const handleDelete = async (id) => {
    await apiFetch(`/api/notes/${id}`, { method: 'DELETE' })
    setNotes((prev) => prev.filter((n) => n.id !== id))
  }

  return (
    <DashboardShell>
      <DashboardHeader
        title={t('notes.title')}
        subtitle={t('notes.subtitle')}
        actions={notes.length > 0 && <span className="text-[13px] text-ink/50">{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span>}
      />

      <NoteComposer onCreate={handleCreate} />

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-6 w-6 text-ink/40" />
        </div>
      ) : notes.length === 0 ? (
        <div className="app-card max-w-xl">
          <EmptyState icon={NotesIcon} title="No notes yet">
            Questions for the engineer, tile choices, measurements: keep them here so nothing gets lost.
          </EmptyState>
        </div>
      ) : (
        // Masonry columns, so short and long notes pack together like a pin-board.
        <div className="columns-1 gap-4 pt-1.5 sm:columns-2 lg:columns-3 2xl:columns-4">
          <AnimatePresence>
            {notes.map((note, i) => (
              <NoteCard key={note.id} note={note} index={i} onSave={handleSave} onDelete={handleDelete} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </DashboardShell>
  )
}

export default NotesPage
