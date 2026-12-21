import { useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import { photoFor } from '../../data/contractorPhotos.js'
import CategoryIcon from './CategoryIcon.jsx'

/**
 * A contractor type's photo. It fades in once loaded (no pop-in) and picks
 * the small or large file to suit the screen. Decorative: the trade's name
 * is always written next to it, so the image itself has empty alt text.
 */
export function ContractorPhoto({ slug, sizes, className = '', eager = false }) {
  const photo = photoFor(slug)
  const [loaded, setLoaded] = useState(false)
  // A photo already in the browser cache can finish before React listens.
  const ref = useCallback((img) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true)
  }, [])
  if (!photo) return null
  return (
    <img
      ref={ref}
      src={photo.srcSmall}
      srcSet={`${photo.srcSmall} 640w, ${photo.src} 1280w`}
      sizes={sizes}
      alt=""
      width={1280}
      height={800}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      data-loaded={loaded}
      className={`photo-fade ${className}`}
    />
  )
}

/** "Photo: name · licence", linking to the original on Wikimedia Commons. */
export function PhotoCredit({ slug, className = '' }) {
  const photo = photoFor(slug)
  if (!photo) return null
  return (
    <a
      href={photo.page}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      data-no-translate
      className={`text-[10.5px] leading-none text-white/60 transition-colors hover:text-white ${className}`}
    >
      Photo: {photo.artist} · {photo.license}
    </a>
  )
}

/** Big photo banner at the top of a contractor type's page. */
export function ContractorHero({ category, label }) {
  if (!photoFor(category.slug)) {
    return (
      <div className="app-card mt-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <CategoryIcon category={category} size="lg" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-ink">{category.name}</h2>
            {label && <span className="rounded-md bg-gold-500/15 px-2 py-0.5 text-[11.5px] font-medium text-gold-400">{label}</span>}
          </div>
          <p className="mt-1 text-sm text-ink/60">{category.description}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl border border-[var(--app-line)] bg-[#0e0c0a]">
      <div className="relative aspect-[4/3] sm:aspect-[21/9] lg:aspect-[3/1]">
        {/* A slow settle-in zoom, once, as the page opens. */}
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 6, ease: [0.16, 1, 0.3, 1] }}
        >
          <ContractorPhoto
            slug={category.slug}
            eager
            sizes="(min-width: 1024px) 75vw, 100vw"
            className="h-full w-full object-cover"
          />
        </motion.div>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />
        <PhotoCredit slug={category.slug} className="absolute right-3 top-3 rounded-md bg-black/35 px-2 py-1 backdrop-blur-sm" />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-5 sm:p-7"
        >
          <CategoryIcon category={category} size="lg" tone="glass" />
          <div className="min-w-0">
            {label && (
              <span className="inline-block rounded-md bg-white/15 px-2 py-0.5 text-[11.5px] font-medium text-white/90 backdrop-blur-md">
                {label}
              </span>
            )}
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-white sm:text-2xl">{category.name}</h2>
            <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-white/80 sm:text-sm">{category.description}</p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
