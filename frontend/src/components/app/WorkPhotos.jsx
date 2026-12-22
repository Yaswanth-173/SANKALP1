import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'
import { imageFit, imageThumb } from '../../utils/upload.js'
import { cx } from './ui.jsx'

/**
 * Photos of past work that a contractor or supervisor uploaded themselves.
 * Sankalp doesn't check them, and the note under every gallery says so.
 * Sentences are built as one string each, so the live translator can match them.
 */
/** A photo that can't load (e.g. deleted from storage) leaves an empty tile, not a broken-image icon. */
const hideBroken = (e) => {
  e.currentTarget.style.visibility = 'hidden'
}
const notChecked = (owner) => (owner ? `Photos added by ${owner}. Sankalp has not checked them.` : 'Sankalp has not checked these photos.')

/** Full-screen viewer: arrows or swipe-free buttons to move, Esc or a click outside to close. */
export function PhotoViewer({ photos, index, onIndex, onClose, owner }) {
  const [dir, setDir] = useState(1)
  const count = photos.length
  const photo = photos[index]

  const go = useCallback(
    (step) => {
      setDir(step)
      onIndex((index + step + count) % count)
    },
    [index, count, onIndex],
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' && count > 1) go(1)
      else if (e.key === 'ArrowLeft' && count > 1) go(-1)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [count, go, onClose])

  if (!photo) return null
  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={owner ? `Work photos by ${owner}` : 'Work photos'}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/85 px-4 py-6 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.img
            key={photo.id}
            src={imageFit(photo.url, 1600)}
            alt={photo.caption || (owner ? `Work by ${owner}` : 'Work photo')}
            custom={dir}
            variants={{
              enter: (d) => ({ opacity: 0, x: d * 80, scale: 0.97 }),
              center: { opacity: 1, x: 0, scale: 1 },
              exit: (d) => ({ opacity: 0, x: d * -80, scale: 0.97 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            draggable={false}
            // On a phone, swipe left or right to move between photos.
            drag={count > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 || info.velocity.x < -500) go(1)
              else if (info.offset.x > 60 || info.velocity.x > 500) go(-1)
            }}
            className="max-h-[74vh] max-w-full touch-pan-y rounded-xl object-contain shadow-2xl"
          />
        </AnimatePresence>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/30 backdrop-blur-sm transition-colors hover:bg-black/75 sm:left-2"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/30 backdrop-blur-sm transition-colors hover:bg-black/75 sm:right-2"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      <div className="mt-4 max-w-2xl text-center text-white" onClick={(e) => e.stopPropagation()}>
        {photo.caption && <p data-no-translate className="text-[15px] font-medium">{photo.caption}</p>}
        <p className="mt-1 text-xs text-white/60">
          {count > 1 && <span className="tnum">{index + 1} / {count} · </span>}
          {notChecked(owner)}
        </p>
      </div>
    </motion.div>,
    document.body,
  )
}

/** Opens the viewer from any list of thumbnails. */
function useViewer(photos) {
  const [open, setOpen] = useState(null)
  return {
    open: (i) => setOpen(i),
    viewer: (owner) => (
      <AnimatePresence>
        {open != null && photos[open] && (
          <PhotoViewer photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} owner={owner} />
        )}
      </AnimatePresence>
    ),
  }
}

/** A short row of thumbnails for directory cards; the last one shows how many more there are. */
export function WorkPhotoStrip({ photos = [], owner, max = 4, size = 52, className = '' }) {
  const { open, viewer } = useViewer(photos)
  if (!photos.length) return null
  const shown = photos.slice(0, max)
  const more = photos.length - shown.length
  return (
    <div className={className}>
      <p className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-ink/55">
        <Images className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
        Work photos
      </p>
      <div className="flex gap-1.5">
        {shown.map((p, i) => (
          <motion.button
            key={p.id}
            type="button"
            onClick={() => open(i)}
            whileHover={{ y: -3, scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            aria-label={`Open work photo ${i + 1}`}
            style={{ width: size, height: size }}
            className="relative shrink-0 overflow-hidden rounded-lg ring-1 ring-ink/10"
          >
            <img src={imageThumb(p.url, size * 2)} alt="" loading="lazy" draggable={false} onError={hideBroken} className="h-full w-full object-cover" />
            {i === shown.length - 1 && more > 0 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-semibold text-white">+{more}</span>
            )}
          </motion.button>
        ))}
      </div>
      {viewer(owner)}
    </div>
  )
}

/** The full set, as a grid, for a profile page. */
export function WorkPhotoGallery({ photos = [], owner, className = '' }) {
  const { open, viewer } = useViewer(photos)
  return (
    <section className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Images className="h-4 w-4 text-gold-400" aria-hidden="true" />
          Work photos
        </h3>
        {photos.length > 0 && <span className="tnum text-xs text-ink/45">{photos.length}</span>}
      </div>
      {photos.length ? (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photos.map((p, i) => (
              <motion.button
                key={p.id}
                type="button"
                onClick={() => open(i)}
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: Math.min(i, 8) * 0.05, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                aria-label={`Open work photo ${i + 1}`}
                className={cx('group relative aspect-square overflow-hidden rounded-xl ring-1 ring-ink/10')}
              >
                <img
                  src={imageThumb(p.url, 360)}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  onError={hideBroken}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                {p.caption && (
                  <span data-no-translate className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/75 to-transparent px-2 pb-1.5 pt-5 text-left text-[11px] text-white">
                    {p.caption}
                  </span>
                )}
              </motion.button>
            ))}
          </div>
          <p className="mt-2 text-[11.5px] text-ink/45">{notChecked(owner)}</p>
        </>
      ) : (
        <p className="mt-2 text-[13px] text-ink/50">{owner ? `${owner} hasn't added any work photos yet.` : 'No work photos yet.'}</p>
      )}
      {viewer(owner)}
    </section>
  )
}
