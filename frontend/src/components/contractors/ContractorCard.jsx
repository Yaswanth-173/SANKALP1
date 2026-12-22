import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router'
import { CartIcon, CheckCircleIcon } from './contractorIcons.jsx'
import CategoryIcon from './CategoryIcon.jsx'
import { ContractorPhoto } from './ContractorPhoto.jsx'
import { photoFor } from '../../data/contractorPhotos.js'
import Spinner from '../Spinner.jsx'

const EASE = [0.16, 1, 0.3, 1]

/** registered: how many approved contractors do this kind of work (0 hides the badge). */
function ContractorCard({ category, index = 0, featured = false, inCart = false, registered = 0, onAddToCart, onRemoveFromCart }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const hasPhoto = Boolean(photoFor(category.slug))
  // The full-house package lists its steps; other trades list their services.
  const highlights = (category.services || category.checklist || []).slice(0, 3)
  const open = () => navigate(`/dashboard/contractors/${category.slug}`)

  const handleToggleCart = async (e) => {
    e.stopPropagation()
    if (busy) return
    setBusy(true)
    try {
      if (inCart) {
        await onRemoveFromCart(category)
      } else {
        await onAddToCart(category)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.04, 0.4), ease: EASE }}
      whileHover={{ y: -4 }}
      onClick={open}
      className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border transition-[border-color,box-shadow] duration-300 hover:shadow-[0_22px_44px_-22px_rgba(0,0,0,0.55)] ${
        featured ? 'border-gold-500/50 bg-navy-900 hover:border-gold-500/80' : 'border-ink/10 bg-navy-900 hover:border-gold-500/40'
      }`}
    >
      {hasPhoto ? (
        <div className={`relative overflow-hidden bg-[#0e0c0a] ${featured ? 'aspect-[16/9] xl:aspect-[2/1]' : 'aspect-[16/10]'}`}>
          <ContractorPhoto
            slug={category.slug}
            sizes={featured ? '(min-width: 640px) 50vw, 100vw' : '(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'}
            eager={index < 4}
            className="h-full w-full object-cover group-hover:scale-[1.07]"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
          <div className="absolute bottom-3 left-3 transition-transform duration-500 group-hover:-translate-y-0.5">
            <CategoryIcon category={category} size={featured ? 'md' : 'sm'} tone="glass" />
          </div>
          {featured && (
            <span className="absolute right-3 top-3 rounded-md bg-gold-500 px-2 py-0.5 text-[11.5px] font-semibold text-charcoal shadow">
              One contractor, whole house
            </span>
          )}
        </div>
      ) : (
        <div className="px-5 pt-5">
          <CategoryIcon category={category} size={featured ? 'lg' : 'md'} />
        </div>
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className={`font-semibold tracking-tight text-ink ${featured ? 'text-[17px]' : 'text-[15px]'}`}>{category.name}</h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink/55">{category.description}</p>
        {registered > 0 && (
          <p className="mt-2 flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium text-emerald-400">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
            {`${registered} registered`}
          </p>
        )}

        {highlights.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {highlights.map((h) => (
              <li key={h} className="rounded-md border border-[var(--app-line)] bg-ink/[0.03] px-2 py-0.5 text-[11.5px] text-ink/60">
                {h}
              </li>
            ))}
          </ul>
        )}

        <div className="flex-1" />
        <div className="mt-4 flex items-center gap-2 border-t border-[var(--app-line)] pt-3.5">
          <button
            onClick={(e) => {
              e.stopPropagation()
              open()
            }}
            className="h-8 rounded-lg px-2.5 text-[13px] font-medium text-ink/65 transition-colors hover:bg-ink/[0.05] hover:text-ink"
          >
            Details
          </button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleToggleCart}
            aria-label={inCart ? `Remove ${category.name} from cart` : `Add ${category.name} to cart`}
            disabled={busy}
            className={`group/cart ml-auto flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 ${
              inCart
                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-400'
                : 'border border-[var(--app-line-strong)] bg-navy-900 text-ink hover:border-gold-500 hover:bg-gold-500/10'
            } disabled:cursor-wait disabled:opacity-80`}
          >
            {busy ? (
              <Spinner className="h-3.5 w-3.5" />
            ) : inCart ? (
              <>
                <CheckCircleIcon className="h-3.5 w-3.5 group-hover/cart:hidden" />
                <span className="group-hover/cart:hidden">In cart</span>
                <span className="hidden group-hover/cart:inline">Remove</span>
              </>
            ) : (
              <>
                <CartIcon className="h-3.5 w-3.5" /> Add to cart
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}

export default ContractorCard
