import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ImagePlus, Images, Pencil, Trash2 } from 'lucide-react'
import Spinner from '../Spinner.jsx'
import SettingsPanelShell from './SettingsPanelShell.jsx'
import { EmptyState, buttonClass } from '../app/ui.jsx'
import { PhotoViewer } from '../app/WorkPhotos.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { addWorkPhotos, deleteWorkPhoto, imageThumb, listWorkPhotos, photoProblem, saveWorkPhotoCaption } from '../../utils/upload.js'

const CAPTION_MAX = 120
const PER_UPLOAD = 6

/** One photo in the grid: open it, give it a caption, or remove it (after a "Remove this photo?" check). */
function PhotoTile({ photo, index, onOpen, onSaved, onRemoved }) {
  const [mode, setMode] = useState('view') // 'view' | 'edit' | 'confirm'
  const [caption, setCaption] = useState(photo.caption)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onSaved(await saveWorkPhotoCaption(photo.id, caption.trim()))
      setMode('view')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      onRemoved(await deleteWorkPhoto(photo.id))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const corner = 'flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors'
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.9, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className={`overflow-hidden rounded-xl border bg-navy-950/40 ${mode === 'confirm' ? 'border-red-400/50' : 'border-[var(--app-line)]'}`}
    >
      <div className="relative">
        <button type="button" onClick={onOpen} aria-label={`Open work photo ${index + 1}`} className="group block aspect-[4/3] w-full overflow-hidden">
          <img
            src={imageThumb(photo.url, 480, 360)}
            alt=""
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>
        {mode === 'view' && (
          <div className="absolute right-1.5 top-1.5 flex gap-1">
            <button type="button" onClick={() => setMode('edit')} aria-label="Edit caption" title="Edit caption" className={`${corner} hover:bg-black/80`}>
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setMode('confirm')} aria-label="Remove photo" title="Remove photo" className={`${corner} hover:bg-red-500/90`}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
      <div className="p-2.5">
        {mode === 'edit' ? (
          <form onSubmit={save} className="space-y-1.5">
            <input
              autoFocus
              value={caption}
              onChange={(e) => setCaption(e.target.value.slice(0, CAPTION_MAX))}
              placeholder="e.g. Kitchen tiling, Guntur, 2025"
              aria-label="Caption"
              className="h-8 w-full rounded-md border border-[var(--app-line-strong)] bg-navy-900 px-2 text-[12.5px] text-ink outline-none focus:border-gold-500"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1 rounded-md bg-gold-500 px-2.5 py-1 text-[12px] font-medium text-charcoal hover:bg-gold-400 disabled:opacity-60"
              >
                {busy ? <Spinner className="h-3 w-3" /> : <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaption(photo.caption)
                  setMode('view')
                }}
                className="rounded-md px-2.5 py-1 text-[12px] text-ink/65 hover:bg-ink/[0.06]"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : mode === 'confirm' ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="w-full text-[12.5px] font-medium text-ink">Remove this photo?</p>
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-md bg-red-500/85 px-2.5 py-1 text-[12px] font-medium text-white hover:bg-red-500 disabled:opacity-60"
            >
              {busy && <Spinner className="h-3 w-3" />}
              Remove
            </button>
            <button type="button" onClick={() => setMode('view')} disabled={busy} className="rounded-md px-2.5 py-1 text-[12px] text-ink/65 hover:bg-ink/[0.06]">
              Keep
            </button>
          </div>
        ) : photo.caption ? (
          <p data-no-translate className="line-clamp-2 break-words text-[12.5px] leading-snug text-ink/80">
            {photo.caption}
          </p>
        ) : (
          <button type="button" onClick={() => setMode('edit')} className="text-[12.5px] italic text-ink/45 hover:text-gold-400">
            Add a caption
          </button>
        )}
        {error && <p className="mt-1 text-[11.5px] text-red-400">{error}</p>}
      </div>
    </motion.li>
  )
}

/**
 * Contractors and supervisors: photos of your past work. Homeowners see them
 * on your profile when choosing who to add to their project.
 */
function WorkPhotosPanel() {
  const { user } = useAuth()
  const input = useRef(null)
  const [photos, setPhotos] = useState(null)
  const [limit, setLimit] = useState(12)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [note, setNote] = useState({ tone: 'muted', text: '' })
  const [viewing, setViewing] = useState(null)

  useEffect(() => {
    listWorkPhotos()
      .then((d) => {
        setPhotos(d.photos)
        setLimit(d.limit)
      })
      .catch((err) => {
        setPhotos([])
        setNote({ tone: 'error', text: err.message })
      })
  }, [])

  const apply = (d) => {
    setPhotos(d.photos)
    setLimit(d.limit)
  }

  const room = photos ? limit - photos.length : 0

  const pick = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    const problem = files.map(photoProblem).find(Boolean)
    if (problem) return setNote({ tone: 'error', text: problem })
    if (files.length > PER_UPLOAD) return setNote({ tone: 'error', text: `Choose up to ${PER_UPLOAD} photos at a time.` })
    if (files.length > room) {
      return setNote({ tone: 'error', text: room ? `You have room for ${room} more photo${room === 1 ? '' : 's'}.` : 'Remove a photo to add another.' })
    }
    setBusy(true)
    setProgress(0)
    setNote({ tone: 'muted', text: '' })
    try {
      apply(await addWorkPhotos(files, { onProgress: setProgress }))
      setNote({ tone: 'ok', text: files.length === 1 ? 'Photo added.' : `${files.length} photos added.` })
    } catch (err) {
      setNote({ tone: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsPanelShell
      title="Work photos"
      description="Photos of work you have done. Homeowners see them on your profile when choosing who to add to their project."
    >
      <p className="rounded-lg border border-gold-500/20 bg-gold-500/[0.06] px-3 py-2 text-[12.5px] leading-relaxed text-ink/70">
        Only add photos of work you or your team really did. Sankalp shows them as yours and does not check them.
      </p>
      {/* Count and the add button sit above the photos, so they stay in view however many there are. */}
      <div className="my-4 flex flex-wrap items-center justify-between gap-3">
        <p
          aria-live="polite"
          className={`text-[12.5px] ${note.tone === 'error' ? 'text-red-400' : note.tone === 'ok' ? 'text-emerald-400' : 'text-ink/50'}`}
        >
          {note.text || (photos ? `${photos.length} of ${limit} photos · JPG, PNG or WebP, up to 8 MB each` : '')}
        </p>
        <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
        <button type="button" disabled={busy || !photos || room <= 0} onClick={() => input.current?.click()} className={buttonClass('primary')}>
          {busy ? <Spinner className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
          {busy ? `Uploading… ${progress}%` : 'Add photos'}
        </button>
      </div>
      {photos === null ? (
        <div className="flex justify-center py-10">
          <Spinner className="h-5 w-5" />
        </div>
      ) : photos.length === 0 ? (
        <EmptyState icon={Images} title="No work photos yet">
          Add a few clear photos of finished work: a room, a wall, a slab or a whole house.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <AnimatePresence>
            {photos.map((p, i) => (
              <PhotoTile key={p.id} photo={p} index={i} onOpen={() => setViewing(i)} onSaved={apply} onRemoved={apply} />
            ))}
          </AnimatePresence>
        </ul>
      )}
      <AnimatePresence>
        {viewing != null && photos?.[viewing] && (
          <PhotoViewer photos={photos} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} owner={user?.fullName} />
        )}
      </AnimatePresence>
    </SettingsPanelShell>
  )
}

export default WorkPhotosPanel
