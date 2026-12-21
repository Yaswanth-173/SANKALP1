import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BadgeCheck, Camera, Package, Wallet } from 'lucide-react'
import Logo from '../Logo.jsx'
import { photoFor } from '../../data/contractorPhotos.js'

// Real site photos (the same ones as the contractor directory), each with
// one line about what Sankalp does at that stage of building a home.
const SLIDES = [
  {
    slug: 'civil',
    icon: Camera,
    kicker: 'Progress updates',
    title: 'Watch your home rise, floor by floor.',
    text: 'Photos and progress from your site, every day.',
  },
  {
    slug: 'masonry',
    icon: BadgeCheck,
    kicker: 'Contractor directory',
    title: 'Every trade a house needs, in one place.',
    text: 'Supervisors and contractors are approved by the Sankalp admin.',
  },
  {
    slug: 'electrical',
    icon: Wallet,
    kicker: 'Budget & expenses',
    title: 'Know where every rupee goes.',
    text: 'Budgets, payments and receipts, always up to date.',
  },
  {
    slug: 'interior-design',
    icon: Package,
    kicker: 'Materials & prices',
    title: 'From the foundation to the finishing touches.',
    text: 'Compare material prices from suppliers near your site.',
  },
]

const SLIDE_MS = 6500
const EASE = [0.16, 1, 0.3, 1]

function Credit({ photo, className = '' }) {
  return (
    <a
      href={photo.page}
      target="_blank"
      rel="noreferrer"
      data-no-translate
      className={`text-[10.5px] text-white/45 transition-colors hover:text-white/80 ${className}`}
    >
      Photo: {photo.artist} · {photo.license}
    </a>
  )
}

/**
 * The photo side of the sign-in pages: real construction photos that
 * cross-fade with a slow zoom, a caption for each, and story-style
 * progress bars. `compact` is the short header shown above the form on phones.
 */
function AuthShowcase({ compact = false }) {
  const reduce = useReducedMotion()
  const slides = SLIDES.map((s) => ({ ...s, photo: photoFor(s.slug) })).filter((s) => s.photo)
  const [index, setIndex] = useState(0)
  const count = slides.length

  useEffect(() => {
    if (count < 2) return undefined
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [index, count])

  // Fetch the next photo early so the cross-fade never shows a blank frame.
  useEffect(() => {
    if (count < 2) return
    const img = new Image()
    img.src = slides[(index + 1) % count].photo.src
  }, [index, count]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!count) return <div className="h-full w-full bg-[#0e0c0a]" />
  const slide = slides[index]
  const Icon = slide.icon

  return (
    <div className={`relative w-full overflow-hidden bg-[#0e0c0a] ${compact ? 'h-64 sm:h-72' : 'h-full'}`}>
      <AnimatePresence initial={false}>
        <motion.img
          key={slide.slug}
          src={slide.photo.src}
          alt=""
          draggable={false}
          initial={{ opacity: 0, scale: reduce ? 1 : 1.14 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 1.4, ease: 'easeInOut' },
            scale: { duration: SLIDE_MS / 1000 + 1.6, ease: 'linear' },
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>

      {/* Shade so the white text always reads, plus a warm glow from below. */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/45" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_100%,rgba(217,162,62,0.28),transparent_55%)]"
      />

      <div className={`relative flex h-full flex-col ${compact ? 'p-5 pb-9' : 'p-10 xl:p-14'}`}>
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <Link to="/" aria-label="Sankalp home" className="inline-block">
            <Logo className={compact ? 'h-10 w-auto' : 'h-14 w-auto'} />
          </Link>
        </motion.div>

        <div className="mt-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.slug}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11.5px] font-medium text-white/90 backdrop-blur-md">
                <Icon className="h-3.5 w-3.5 text-[#f0c978]" strokeWidth={2} />
                {slide.kicker}
              </span>
              <h2
                className={`mt-3 font-display font-semibold leading-[1.15] text-white ${
                  compact ? 'text-xl' : 'max-w-xl text-[2.1rem] xl:text-[2.5rem]'
                }`}
              >
                {slide.title}
              </h2>
              {!compact && <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{slide.text}</p>}
            </motion.div>
          </AnimatePresence>

          {count > 1 && (
            <div className={`flex items-center gap-1.5 ${compact ? 'mt-4' : 'mt-9 max-w-md'}`}>
              {slides.map((s, i) => (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={s.kicker}
                  aria-current={i === index}
                  className="group relative h-6 flex-1"
                >
                  <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/20 transition-colors group-hover:bg-white/35">
                    {i < index && <span className="absolute inset-0 bg-white/85" />}
                    {i === index && (
                      <motion.span
                        key={`fill-${index}`}
                        className="absolute inset-y-0 left-0 bg-[#f0c978]"
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: SLIDE_MS / 1000, ease: 'linear' }}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!compact && <Credit photo={slide.photo} className="mt-4 inline-block" />}
        </div>
      </div>

      {compact && <Credit photo={slide.photo} className="absolute right-4 top-6 max-w-[55%] truncate text-right" />}
    </div>
  )
}

export default AuthShowcase
